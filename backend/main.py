"""
main.py  –  FastAPI backend (Groq version)
"""

from fastapi import FastAPI, Query, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from groq import Groq
import csv
import json
import os
from pathlib import Path
from collections import defaultdict
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="Smart Ledger API", version="1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_FILE = Path(os.environ.get("DATA_FILE", "transactions_clean.csv"))

_cache = []

def load_data():
    global _cache
    if _cache:
        return _cache
    if not DATA_FILE.exists():
        raise HTTPException(503, detail=f"{DATA_FILE} not found. Run generate_data.py + clean_categorize.py first.")
    with open(DATA_FILE, newline="") as f:
        rows = list(csv.DictReader(f))
    for r in rows:
        r["Amount"]    = float(r["Amount"])
        r["IsAnomaly"] = r.get("IsAnomaly", "No").strip().lower() in ("yes", "true", "1")
    _cache = rows
    return rows


@app.get("/api/summary")
def summary():
    rows = load_data()
    total_spent = sum(r["Amount"] for r in rows)
    by_category = defaultdict(float)
    for r in rows:
        by_category[r.get("Category", "Other")] += r["Amount"]
    top_category = max(by_category, key=by_category.get, default="N/A")
    anomaly_count = sum(1 for r in rows if r["IsAnomaly"])
    return {
        "total_spent":         round(total_spent, 2),
        "transaction_count":   len(rows),
        "top_category":        top_category,
        "top_category_amount": round(by_category[top_category], 2),
        "anomaly_count":       anomaly_count,
        "average_txn":         round(total_spent / max(len(rows), 1), 2),
    }


@app.get("/api/categories")
def categories():
    rows = load_data()
    by_cat = defaultdict(float)
    for r in rows:
        by_cat[r.get("Category", "Other")] += r["Amount"]
    return [
        {"category": k, "total": round(v, 2)}
        for k, v in sorted(by_cat.items(), key=lambda x: -x[1])
    ]


@app.get("/api/monthly")
def monthly():
    rows = load_data()
    by_month = defaultdict(float)
    for r in rows:
        try:
            month = r["Date"][:7]
        except Exception:
            continue
        by_month[month] += r["Amount"]
    return [
        {"month": k, "total": round(v, 2)}
        for k, v in sorted(by_month.items())
    ]


@app.get("/api/transactions")
def transactions(
    page:      int  = Query(1,   ge=1),
    page_size: int  = Query(50,  ge=1, le=200),
    category:  str  = Query(None),
    anomaly:   bool = Query(None),
    search:    str  = Query(None),
):
    rows = load_data()
    if category:
        rows = [r for r in rows if r.get("Category", "").lower() == category.lower()]
    if anomaly is not None:
        rows = [r for r in rows if r["IsAnomaly"] == anomaly]
    if search:
        s = search.lower()
        rows = [r for r in rows if s in r.get("CleanDescription", "").lower()
                               or s in r.get("Description", "").lower()]
    total = len(rows)
    start = (page - 1) * page_size
    return {
        "total":        total,
        "page":         page,
        "page_size":    page_size,
        "transactions": rows[start : start + page_size],
    }


@app.get("/api/anomalies")
def anomalies():
    rows = load_data()
    return [r for r in rows if r["IsAnomaly"]]


class ChatRequest(BaseModel):
    question: str
    history:  list[dict] = []


CHAT_SYSTEM = """You are a helpful financial assistant. The user is asking questions about their
personal transaction history. Answer concisely in 1-3 sentences.
Always format dollar amounts with $ and two decimal places.

DATA SUMMARY:
{summary}

CATEGORY BREAKDOWN:
{categories}

MONTHLY TREND:
{monthly}

ANOMALIES (first 20):
{anomalies}
"""


@app.post("/api/chat")
def chat(req: ChatRequest = Body(...)):
    api_key = os.environ.get("GROQ_API_KEY")
    if not api_key:
        raise HTTPException(500, "GROQ_API_KEY not configured.")

    client = Groq(api_key=api_key)

    s   = summary()
    cat = categories()
    mon = monthly()
    anm = anomalies()[:20]

    system = CHAT_SYSTEM.format(
        summary    = json.dumps(s,   indent=2),
        categories = json.dumps(cat, indent=2),
        monthly    = json.dumps(mon, indent=2),
        anomalies  = json.dumps(anm, indent=2),
    )

    messages = [{"role": "system", "content": system}]
    for h in req.history:
        messages.append(h)
    messages.append({"role": "user", "content": req.question})

    response = client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=messages,
        max_tokens=512,
        temperature=0.3,
    )
    return {"answer": response.choices[0].message.content}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)