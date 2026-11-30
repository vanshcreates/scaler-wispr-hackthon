# VaniKhata (वाणीखाता) — Voice-Driven Kirana Ledger & Inventory Manager

> **Hands-free Hinglish voice ledger for Indian Kirana shops.** Speak naturally via **Wispr Flow** (or the built-in browser mic), and VaniKhata automatically updates your **Udhaar Khaata**, deducts **Live Inventory**, flags **Low-Stock Wholesaler Orders**, and generates **1-click WhatsApp + UPI receipts**.

---

## Is This Feasible for 2nd-Year B.Tech Students in a 24–36 Hour Online Hackathon?

**Yes — 100% feasible and an ideal hackathon project.** Here is why:
1. **Wispr Flow needs zero SDK integration**: Wispr Flow types dictated Hinglish directly into any focused input field on your laptop, and VaniKhata auto-focuses the voice box and runs on pause/Enter.
2. **Zero external DB/WhatsApp approval blockers**: SQLite runs locally in one file (`vanikhata.db`), and WhatsApp receipts + payment reminders use instant `https://wa.me/...` deep links (no Meta Business verification needed).
3. **Resilient Hybrid AI**: Works with **Gemini / OpenAI** when an API key is in `.env`, **and** includes a built-in **Hinglish Local NLP fallback** so your live demo never fails even if Wi-Fi drops or API rate limits hit.
4. **Clean 3-Member Split**: Frontend (Voice UX), AI Extraction (JSON API), and Database/Business Logic cleanly separate into independent files.

---

## Quickstart (Runs in 10 Seconds, Zero Dependency Hell)

### Option A: Instant HTML Webpage (No Server Needed / GitHub Pages Ready)
1. Double-click **`index.html`** (or `frontend/index.html`) to open it directly in Chrome or Edge — **everything works 100% inside the browser** using `localStorage` + client-side Hinglish AI/NLP!
2. Optional: Click **⚙️ Shop & UPI** in the top bar and paste a Gemini API key if you want live Gemini Flash extraction directly from the webpage.
3. Ready for **GitHub Pages**: push to GitHub and enable **Settings → Pages → Deploy from `main` root** (`/`).

### Option B: Optional Local Python + SQLite Server
Requires **Python 3.10+** (uses Python standard library `sqlite3` + `http.server` out of the box):

```bash
git clone <your-repo-url>
cd vanikhata
python run.py
```

Open **`http://127.0.0.1:8000`** in Chrome or Edge.

### 2. Optional: Enable Gemini or OpenAI LLM Extraction
Copy `.env.example` to `.env` and add your key:
```bash
cp .env.example .env
# Add GEMINI_API_KEY=... or OPENAI_API_KEY=...
python run.py
```
If `.env` has no API key, VaniKhata automatically uses `hinglish-local-nlp` so every voice command still works offline!

### 3. Run Automated Tests
```bash
python -m unittest discover -s tests -v
```

---

## Implemented Features

### Core Voice & Dashboard Flows
- **Wispr Flow Ready Input**: Auto-focused voice command bar with `Wispr Auto` (auto-runs after dictation pause) + `Enter` submit.
- **Backup Browser Mic**: Built-in Web Speech API (`SpeechRecognition`) button + 5 clickable **Demo Presets** for pitch safety.
- **Udhaar Khaata (Left Panel)**: Customer list with total pending credit, **1-click WhatsApp Reminder** (with UPI ID), and **Mark Paid** button + voice command support.
- **Live Inventory (Right Panel)**: 15 realistic Indian Kirana items that auto-deduct on voice sales and highlight **Low Stock** items in red.
- **5-Second Undo Toast**: Every ledger/stock mutation pops up a 5-second countdown toast with 1-tap `UNDO` that atomically reverts both customer balance and product stock in SQLite.

### Two Judge-Impressing Features
1. **"Khaata Recovery" Voice Trigger**: Say `"Kis-kis ka udhaar baaki hai?"` → VaniKhata **speaks out loud** the top 3 debtors via browser TTS and generates 1-tap WhatsApp payment reminder links with your UPI ID.
2. **Low-Stock WhatsApp Distributor Order**: When milk, atta, or any item hits/drops below its threshold after a sale, a red alert banner appears with a 1-click **"Order from Wholesaler on WhatsApp"** button pre-filled with the restock list.

---

## Project Structure & 3-Member Team Ownership

```
vanikhata/
├── run.py                      # Single-command server launcher
├── requirements.txt            # Zero mandatory external deps
├── .env.example                # Optional Gemini/OpenAI & shop defaults
├── backend/
│   ├── config.py               # Environment & shop settings loader
│   ├── server.py               # REST API + static server
│   ├── ai_extractor.py         # [Member 2] LLM prompt + Hinglish NLP fallback
│   ├── db.py                   # [Member 3] SQLite schema, ledger logic, 5s Undo
│   ├── matcher.py              # [Member 3] Fuzzy Hinglish product & customer matcher
│   └── seed.py                 # [Member 3] 15 Kirana items + 6 customers
├── frontend/
│   ├── index.html              # [Member 1] Single-screen Shopkeeper Dashboard
│   ├── styles.css              # [Member 1] Mic pulse, 5s undo bar, responsive grid
│   └── app.js                  # [Member 1] Wispr UX, Web Speech API, TTS, WhatsApp links
├── tests/
│   └── test_vanikhata.py       # End-to-end automated test suite
└── docs/
    ├── TEAM_SPLIT.md           # 24–36 Hour 3-Member Hackathon Plan & Git workflow
    └── PITCH_SCRIPT.md         # 2-Minute Judge Demo & Backup Recording Script
```

---

## API Contract

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/dashboard` | `GET` | Full customers, 15 products, KPIs, low-stock wholesaler order, recent transactions |
| `/api/extract` | `POST` | Member 2 pure Hinglish → strict JSON extraction (`{"text": "..."}`) |
| `/api/voice` | `POST` | Full voice pipeline: extract JSON → update SQLite → return receipt, low-stock & undo ID |
| `/api/undo` | `POST` | Revert a transaction (`{"transaction_id": 1}`) |
| `/api/customers/{id}/mark-paid` | `POST` | Settle a customer's full udhaar balance (with 5s Undo) |
| `/api/settings` | `POST` | Update shop name, UPI ID, wholesaler name & WhatsApp number |
| `/api/reset` | `POST` | Reset database back to clean demo seed state |

---

## Pushing to GitHub

```bash
git init
git add .
git commit -m "feat: initial working VaniKhata voice-driven Kirana ledger"
git branch -M main
git remote add origin https://github.com/<your-username>/vanikhata.git
git push -u origin main
```
