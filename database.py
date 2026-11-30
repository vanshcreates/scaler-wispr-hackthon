import sqlite3
import json
from datetime import datetime
from pathlib import Path

DB_PATH = Path(__file__).parent / "vanikhata.db"


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_connection()
    cur = conn.cursor()

    cur.execute("""
        CREATE TABLE IF NOT EXISTS customers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            aliases TEXT NOT NULL,
            phone TEXT NOT NULL,
            balance REAL NOT NULL DEFAULT 0.0
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            aliases TEXT NOT NULL,
            unit TEXT NOT NULL,
            price REAL NOT NULL,
            stock REAL NOT NULL,
            low_stock_threshold REAL NOT NULL DEFAULT 5.0
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            action TEXT NOT NULL,
            customer_id INTEGER,
            customer_name TEXT,
            items_json TEXT,
            amount REAL NOT NULL,
            raw_transcript TEXT,
            whatsapp_link TEXT,
            reverted INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        )
    """)

    # Seed realistic Kirana store data if empty
    cur.execute("SELECT COUNT(*) FROM customers")
    if cur.fetchone()[0] == 0:
        seed_customers = [
            ("Rajesh Sharma", "sharma ji, sharma, rajesh", "919876543210", 450.0),
            ("Amit Verma", "verma ji, verma, amit", "919876543211", 180.0),
            ("Sunita Gupta", "gupta ji, sunita, bhabhi ji", "919876543212", 0.0),
            ("Gurpreet Singh", "singh saab, gurpreet, paaji", "919876543213", 320.0),
            ("Ramesh Yadav", "yadav ji, ramesh", "919876543214", 95.0),
        ]
        cur.executemany(
            "INSERT INTO customers (name, aliases, phone, balance) VALUES (?, ?, ?, ?)",
            seed_customers,
        )

    cur.execute("SELECT COUNT(*) FROM products")
    if cur.fetchone()[0] == 0:
        seed_products = [
            ("Aashirvaad Atta", "aata, atta, flour, gehu", "kg", 45.0, 25.0, 5.0),
            ("Amul Taaza Milk", "doodh, milk, thaili", "packet", 28.0, 12.0, 5.0),
            ("Tata Salt", "namak, salt, tata namak", "packet", 28.0, 18.0, 4.0),
            ("Maggi Noodles", "maggi, noodles", "packet", 14.0, 30.0, 6.0),
            ("Fortune Mustard Oil", "tel, sarso tel, mustard oil, oil", "litre", 155.0, 8.0, 3.0),
            ("India Gate Basmati Rice", "chawal, rice, basmati", "kg", 90.0, 15.0, 4.0),
            ("Toor Dal", "dal, arhar dal, toor", "kg", 140.0, 10.0, 3.0),
            ("Sugar (Cheeni)", "cheeni, sugar, shakkar", "kg", 44.0, 20.0, 5.0),
            ("Parle-G Biscuit", "biscuit, parle g, parle", "packet", 10.0, 40.0, 8.0),
            ("Red Label Tea", "chai patti, chai, tea", "packet", 120.0, 7.0, 3.0),
        ]
        cur.executemany(
            "INSERT INTO products (name, aliases, unit, price, stock, low_stock_threshold) VALUES (?, ?, ?, ?, ?, ?)",
            seed_products,
        )

    conn.commit()
    conn.close()


def fetch_state():
    conn = get_connection()
    customers = [dict(r) for r in conn.execute("SELECT * FROM customers ORDER BY balance DESC, name ASC").fetchall()]
    products = [dict(r) for r in conn.execute("SELECT * FROM products ORDER BY name ASC").fetchall()]
    txs = [
        dict(r)
        for r in conn.execute("SELECT * FROM transactions WHERE reverted = 0 ORDER BY id DESC LIMIT 15").fetchall()
    ]
    for tx in txs:
        tx["items"] = json.loads(tx["items_json"]) if tx["items_json"] else []
    conn.close()
    return {"customers": customers, "products": products, "transactions": txs}
