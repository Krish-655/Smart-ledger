"""
clean_categorize.py  –  OpenAI version
pip3 install openai
export OPENAI_API_KEY=sk-...
python3 clean_categorize.py
"""

import csv
import json
import time
import argparse
import os
from openai import OpenAI

BATCH_SIZE  = 20
MODEL       = "gpt-4o-mini"          # cheap + fast, perfect for this task
INPUT_FILE  = "transactions_raw.csv"
OUTPUT_FILE = "transactions_clean.csv"

SYSTEM_PROMPT = """You are a financial data analyst. You will receive a JSON array of bank transactions.
For each transaction return a JSON array (same order) where each item has:
  - "category": one of Food & Beverage | Groceries | Transport | Entertainment | Healthcare | Shopping | Utilities & Bills | Travel | Other
  - "clean_description": a human-readable merchant name (e.g. "Starbucks", "Amazon", "Uber")
  - "is_anomaly": true if the Amount is unusually high for that merchant type, false otherwise
  - "anomaly_reason": a short explanation if is_anomaly is true, else ""

Respond ONLY with valid JSON — no markdown, no commentary."""

def load_csv(path):
    with open(path, newline="") as f:
        return list(csv.DictReader(f))

def save_csv(rows, path):
    if not rows:
        return
    with open(path, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)

def call_openai(client, batch):
    payload = [
        {"Description": r["Description"], "Amount": float(r["Amount"])}
        for r in batch
    ]
    response = client.chat.completions.create(
        model=MODEL,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user",   "content": json.dumps(payload)},
        ],
        temperature=0,
    )
    raw = response.choices[0].message.content.strip()
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
    return json.loads(raw)

def enrich_batch(batch, enrichments):
    enriched = []
    for row, info in zip(batch, enrichments):
        new_row = dict(row)
        new_row["Category"]         = info.get("category", "Other")
        new_row["CleanDescription"] = info.get("clean_description", row["Description"])
        new_row["IsAnomaly"]        = "Yes" if info.get("is_anomaly") else "No"
        new_row["AnomalyReason"]    = info.get("anomaly_reason", "")
        enriched.append(new_row)
    return enriched

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input",  default=INPUT_FILE)
    parser.add_argument("--output", default=OUTPUT_FILE)
    args = parser.parse_args()

    api_key = os.environ.get("OPENAI_API_KEY")
    if not api_key:
        raise EnvironmentError("Set the OPENAI_API_KEY environment variable.")

    client = OpenAI(api_key=api_key)
    rows   = load_csv(args.input)
    total  = len(rows)
    print(f"Loaded {total} rows from {args.input}")

    output_rows = []
    for i in range(0, total, BATCH_SIZE):
        batch = rows[i : i + BATCH_SIZE]
        print(f"  Processing rows {i+1}–{min(i+BATCH_SIZE, total)} / {total}…", end=" ", flush=True)
        try:
            enrichments = call_openai(client, batch)
            output_rows.extend(enrich_batch(batch, enrichments))
            print("✓")
        except Exception as exc:
            print(f"⚠ Error: {exc}. Saving raw rows for this batch.")
            for row in batch:
                row["Category"]         = row.get("Category") or "Other"
                row["CleanDescription"] = row["Description"]
                row["IsAnomaly"]        = row.get("IsAnomaly", "No")
                row["AnomalyReason"]    = ""
            output_rows.extend(batch)
        time.sleep(0.2)

    save_csv(output_rows, args.output)
    anomaly_count = sum(1 for r in output_rows if r["IsAnomaly"] == "Yes")
    print(f"\n✅  Done — {total} rows → {args.output}  ({anomaly_count} anomalies detected)")

if __name__ == "__main__":
    main()