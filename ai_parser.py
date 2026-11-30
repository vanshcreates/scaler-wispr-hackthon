import os
import json
from groq import Groq

STT_MODEL = os.getenv("GROQ_STT_MODEL", "whisper-large-v3-turbo")
LLM_MODEL = os.getenv("GROQ_LLM_MODEL", "llama-3.3-70b-versatile")


def get_groq_client() -> Groq:
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raise RuntimeError("GROQ_API_KEY is missing. Add it to your .env file.")
    return Groq(api_key=api_key)


def transcribe_audio(file_bytes: bytes, filename: str = "command.webm") -> str:
    client = get_groq_client()
    transcription = client.audio.transcriptions.create(
        file=(filename, file_bytes),
        model=STT_MODEL,
        prompt="Kirana shop Hinglish ledger command: Sharma ji, Verma ji, aata, doodh, cheeni, dal, udhaar, jama, stock.",
        response_format="text",
    )
    return str(transcription).strip()


def parse_command_to_json(transcript: str, customers: list[dict], products: list[dict]) -> dict:
    client = get_groq_client()

    customer_ctx = [
        {"id": c["id"], "name": c["name"], "aliases": c["aliases"]} for c in customers
    ]
    product_ctx = [
        {"id": p["id"], "name": p["name"], "aliases": p["aliases"], "unit": p["unit"], "price": p["price"]}
        for p in products
    ]

    system_prompt = f"""You are VaniKhata AI, a Hinglish voice ledger parser for an Indian Kirana shop.
Convert the shopkeeper's spoken command into strict JSON matching this schema:
{{
  "action": "ADD_UDHAAR" | "CASH_SALE" | "SETTLE_UDHAAR" | "RESTOCK" | "UNKNOWN",
  "customer_id": integer or null,
  "customer_name": string or null,
  "items": [
    {{"product_id": integer, "name": string, "qty": number, "unit": string}}
  ],
  "settlement_amount": number or null,
  "confidence": number
}}

Rules:
1. Match spoken customer references (e.g., "Sharma ji") to the closest entry in CUSTOMERS below.
2. Match spoken Hindi/Hinglish items (e.g., "do kilo aata", "ek packet doodh", "aadha kilo cheeni") to PRODUCTS below. Convert Hindi number words ("ek"=1, "do"=2, "teen"=3, "aadha"=0.5, "pao"=0.25) to numbers.
3. If the shopkeeper mentions "udhaar", "khaate mein likh lo", or gives goods on credit to a named customer, action is "ADD_UDHAAR".
4. If the shopkeeper says "cash mein becha" or sells items without credit, action is "CASH_SALE".
5. If a customer pays back money ("jama kar diye", "de diye", "udhaar chukta"), action is "SETTLE_UDHAAR" with settlement_amount set.
6. If the shopkeeper adds new inventory ("stock mein daal do", "naya maal aaya"), action is "RESTOCK".
7. Return ONLY valid JSON. No markdown, no extra text.

CUSTOMERS:
{json.dumps(customer_ctx, ensure_ascii=False)}

PRODUCTS:
{json.dumps(product_ctx, ensure_ascii=False)}
"""

    completion = client.chat.completions.create(
        model=LLM_MODEL,
        temperature=0.0,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": transcript},
        ],
    )
    raw = completion.choices[0].message.content
    return json.loads(raw)
