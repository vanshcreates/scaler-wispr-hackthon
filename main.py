import json
from datetime import datetime
from urllib.parse import quote
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel

load_dotenv()

from database import init_db, get_connection, fetch_state
from ai_parser import transcribe_audio, parse_command_to_json

app = FastAPI(title="VaniKhata API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class TextCommandRequest(BaseModel):
    transcript: str


@app.on_event("startup")
def startup_event():
    init_db()


def build_whatsapp_link(phone: str, message: str) -> str:
    clean_phone = "".join(ch for ch in phone if ch.isdigit())
    return f"https://wa.me/{clean_phone}?text={quote(message)}"


def execute_parsed_command(transcript: str, parsed: dict) -> dict:
    action = parsed.get("action", "UNKNOWN")
    if action == "UNKNOWN":
        raise HTTPException(status_code=400, detail=f"Could not understand command: '{transcript}'")

    conn = get_connection()
    cur = conn.cursor()

    customer = None
    if parsed.get("customer_id"):
        row = cur.execute("SELECT * FROM customers WHERE id = ?", (parsed["customer_id"],)).fetchone()
        if row:
            customer = dict(row)
    elif parsed.get("customer_name"):
        like_term = f"%{parsed['customer_name'].lower()}%"
        row = cur.execute(
            "SELECT * FROM customers WHERE LOWER(name) LIKE ? OR LOWER(aliases) LIKE ?",
            (like_term, like_term),
        ).fetchone()
        if row:
            customer = dict(row)

    line_items = []
    grand_total = 0.0

    for item in parsed.get("items", []):
        prod_row = None
        if item.get("product_id"):
            prod_row = cur.execute("SELECT * FROM products WHERE id = ?", (item["product_id"],)).fetchone()
        if not prod_row and item.get("name"):
            like_p = f"%{item['name'].lower()}%"
            prod_row = cur.execute(
                "SELECT * FROM products WHERE LOWER(name) LIKE ? OR LOWER(aliases) LIKE ?",
                (like_p, like_p),
            ).fetchone()
        if prod_row:
            p = dict(prod_row)
            qty = float(item.get("qty", 1))
            subtotal = round(qty * p["price"], 2)
            grand_total += subtotal
            line_items.append({
                "product_id": p["id"],
                "name": p["name"],
                "qty": qty,
                "unit": p["unit"],
                "unit_price": p["price"],
                "subtotal": subtotal,
            })

    whatsapp_link = None
    spoken_reply = ""
    tx_amount = round(grand_total, 2)

    if action == "ADD_UDHAAR":
        if not customer:
            conn.close()
            raise HTTPException(status_code=400, detail="Customer not found for Udhaar entry.")
        if not line_items:
            conn.close()
            raise HTTPException(status_code=400, detail="No valid shop items recognized.")

        new_balance = round(customer["balance"] + tx_amount, 2)
        cur.execute("UPDATE customers SET balance = ? WHERE id = ?", (new_balance, customer["id"]))

        for li in line_items:
            cur.execute("UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?", (li["qty"], li["product_id"]))

        items_summary = ", ".join([f"{li['qty']:g} {li['unit']} {li['name']} (₹{li['subtotal']:g})" for li in line_items])
        wa_msg = (
            f"Namaste {customer['name']} ji,\n"
            f"VaniKhata Udhaar Receipt:\n"
            f"Items: {items_summary}\n"
            f"Today's Credit: ₹{tx_amount:g}\n"
            f"Total Pending Udhaar: ₹{new_balance:g}\n"
            f"Dhanyavaad!"
        )
        whatsapp_link = build_whatsapp_link(customer["phone"], wa_msg)
        spoken_reply = f"{customer['name']} ke khaate mein {int(tx_amount)} rupaye udhaar jud gaye."

    elif action == "CASH_SALE":
        if not line_items:
            conn.close()
            raise HTTPException(status_code=400, detail="No valid shop items recognized.")
        for li in line_items:
            cur.execute("UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?", (li["qty"], li["product_id"]))
        spoken_reply = f"{int(tx_amount)} rupaye ki cash bikri darj ho gayi."

    elif action == "SETTLE_UDHAAR":
        if not customer:
            conn.close()
            raise HTTPException(status_code=400, detail="Customer not found for payment settlement.")
        tx_amount = round(float(parsed.get("settlement_amount") or 0), 2)
        if tx_amount <= 0:
            conn.close()
            raise HTTPException(status_code=400, detail="Invalid payment amount.")

        new_balance = round(max(0.0, customer["balance"] - tx_amount), 2)
        cur.execute("UPDATE customers SET balance = ? WHERE id = ?", (new_balance, customer["id"]))

        wa_msg = (
            f"Namaste {customer['name']} ji,\n"
            f"Payment Received: ₹{tx_amount:g}\n"
            f"Remaining Udhaar Balance: ₹{new_balance:g}\n"
            f"Dhanyavaad!"
        )
        whatsapp_link = build_whatsapp_link(customer["phone"], wa_msg)
        spoken_reply = f"{customer['name']} ke {int(tx_amount)} rupaye jama ho gaye. Baaki udhaar {int(new_balance)} rupaye."

    elif action == "RESTOCK":
        if not line_items:
            conn.close()
            raise HTTPException(status_code=400, detail="No valid products found to restock.")
        for li in line_items:
            cur.execute("UPDATE products SET stock = stock + ? WHERE id = ?", (li["qty"], li["product_id"]))
        spoken_reply = "Stock update ho gaya hai."

    now_iso = datetime.now().strftime("%I:%M %p")
    cur.execute(
        """INSERT INTO transactions
           (action, customer_id, customer_name, items_json, amount, raw_transcript, whatsapp_link, reverted, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)""",
        (
            action,
            customer["id"] if customer else None,
            customer["name"] if customer else "Walk-in Customer",
            json.dumps(line_items),
            tx_amount,
            transcript,
            whatsapp_link,
            now_iso,
        ),
    )
    tx_id = cur.lastrowid
    conn.commit()
    conn.close()

    return {
        "transaction_id": tx_id,
        "transcript": transcript,
        "parsed": parsed,
        "spoken_reply": spoken_reply,
        "whatsapp_link": whatsapp_link,
        "state": fetch_state(),
    }


@app.get("/api/state")
def get_state():
    return fetch_state()


@app.post("/api/text-command")
def process_text_command(req: TextCommandRequest):
    state = fetch_state()
    parsed = parse_command_to_json(req.transcript, state["customers"], state["products"])
    return execute_parsed_command(req.transcript, parsed)


@app.post("/api/voice-command")
async def process_voice_command(audio: UploadFile = File(...)):
    audio_bytes = await audio.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Empty audio upload.")
    transcript = transcribe_audio(audio_bytes, filename=audio.filename or "command.webm")
    state = fetch_state()
    parsed = parse_command_to_json(transcript, state["customers"], state["products"])
    return execute_parsed_command(transcript, parsed)


@app.post("/api/undo/{tx_id}")
def undo_transaction(tx_id: int):
    conn = get_connection()
    cur = conn.cursor()
    row = cur.execute("SELECT * FROM transactions WHERE id = ? AND reverted = 0", (tx_id,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Transaction not found or already undone.")

    tx = dict(row)
    items = json.loads(tx["items_json"]) if tx["items_json"] else []

    if tx["action"] == "ADD_UDHAAR":
        if tx["customer_id"]:
            cur.execute("UPDATE customers SET balance = MAX(0, balance - ?) WHERE id = ?", (tx["amount"], tx["customer_id"]))
        for li in items:
            cur.execute("UPDATE products SET stock = stock + ? WHERE id = ?", (li["qty"], li["product_id"]))
    elif tx["action"] == "CASH_SALE":
        for li in items:
            cur.execute("UPDATE products SET stock = stock + ? WHERE id = ?", (li["qty"], li["product_id"]))
    elif tx["action"] == "SETTLE_UDHAAR":
        if tx["customer_id"]:
            cur.execute("UPDATE customers SET balance = balance + ? WHERE id = ?", (tx["amount"], tx["customer_id"]))
    elif tx["action"] == "RESTOCK":
        for li in items:
            cur.execute("UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?", (li["qty"], li["product_id"]))

    cur.execute("UPDATE transactions SET reverted = 1 WHERE id = ?", (tx_id,))
    conn.commit()
    conn.close()
    return {"message": "Transaction reverted", "state": fetch_state()}


# Serve frontend statically so the whole app runs on one port
FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"
if FRONTEND_DIR.exists():
    app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static")

    @app.get("/")
    def serve_index():
        return FileResponse(FRONTEND_DIR / "index.html")
