"""
generate_data.py
Generates a dirty CSV with 1000 mock financial transactions.
Run: python generate_data.py
Output: transactions_raw.csv
"""

import csv
import random
from datetime import datetime, timedelta

random.seed(42)

# Messy description templates per true category
DESCRIPTIONS = {
    "Food & Beverage": [
        "STARBUCKS #{n}", "starbucks 0{n}", "SBUX STORE {n}", "Starbucks Coffee {city}",
        "MCDONALDs #{n}", "mcdonald's {city}", "MCD {n}", "McDonalds Drive-Thru",
        "DUNKIN #{n}", "dunkin donuts {n}", "DUNKN #{n}",
        "DOMINOS PIZZA {n}", "dominos #{n}", "DOM PIZ {city}",
        "CHIPOTLE {n}", "chipotle mexican grill #{n}", "CHPTL {n}",
        "SUBWAY #{n}", "subway {city} #{n}",
        "PANERA BREAD #{n}", "panera #{n}",
        "PIZZA HUT #{n}", "pizza hut delivery {n}",
        "BURGER KING #{n}", "BK #{n}",
        "TACO BELL #{n}", "taco bell {city}",
    ],
    "Groceries": [
        "WALMART SUPERCENTER #{n}", "walmart #{n}", "WAL-MART {n}",
        "WHOLE FOODS #{n}", "whole foods mkt {city}", "WFM {n}",
        "TRADER JOES #{n}", "trader joe's {city}",
        "KROGER #{n}", "kroger #{n} {city}",
        "SAFEWAY #{n}", "safeway store {n}",
        "COSTCO WHSE #{n}", "costco #{n}",
        "TARGET #{n}", "target store {n} {city}",
        "ALDI #{n}", "aldi foods {n}",
        "PUBLIX #{n}", "publix super mkt #{n}",
    ],
    "Transport": [
        "UBER *TRIP {n}", "uber trip {n}", "UBER* {n}",
        "LYFT *RIDE {n}", "lyft #{n}",
        "SHELL #{n}", "shell oil {n}", "SHELL SERVICE STN",
        "BP #{n}", "bp gas {n}", "BP PRODUCTS {n}",
        "CHEVRON #{n}", "chevron #{n} {city}",
        "EXXON #{n}", "exxonmobil #{n}",
        "METRO TRANSIT {n}", "city bus pass {n}",
        "PARKWHIZ #{n}", "parking {city} {n}",
        "SUNPASS #{n}", "toll payment {n}",
    ],
    "Entertainment": [
        "NETFLIX.COM {n}", "netflix #{n}",
        "SPOTIFY {n}", "spotify premium {n}",
        "HULU #{n}", "hulu llc {n}",
        "AMAZON PRIME {n}", "amazon prime video {n}",
        "AMC THEATRES #{n}", "amc #{n} {city}",
        "STEAM GAMES {n}", "steam purchase {n}",
        "APPLE.COM/BILL {n}", "itunes {n}",
        "PLAYSTATION #{n}", "psn #{n}",
        "XBOX #{n}", "microsoft xbox {n}",
        "TICKETMASTER {n}", "tktmstr #{n}",
    ],
    "Healthcare": [
        "CVS/PHARMACY #{n}", "cvs #{n}", "CVS STORE {n}",
        "WALGREENS #{n}", "walgreens #{n} {city}",
        "RITE AID #{n}", "riteaid #{n}",
        "LABCORP #{n}", "labcorp {n}",
        "QUEST DIAGNOSTICS {n}",
        "DR {name} MD #{n}", "physician pmt {n}",
        "KAISER #{n}", "insurance pmt {n}",
        "DENTAL CARE {n}", "dentist office {n}",
        "URGENT CARE {n}", "med center {n}",
    ],
    "Shopping": [
        "AMAZON.COM*{n}", "amzn mktp {n}", "AMAZON #{n}",
        "EBAY *{n}", "ebay purchase {n}",
        "BEST BUY #{n}", "bestbuy #{n} {city}",
        "APPLE STORE #{n}", "apple store {city}",
        "H&M #{n}", "h and m {n}",
        "ZARA #{n}", "zara {city} {n}",
        "NIKE #{n}", "nike.com {n}",
        "NORDSTROM #{n}", "nordstrom {city}",
        "MACY'S #{n}", "macys #{n}",
        "HOME DEPOT #{n}", "homedepot #{n}",
    ],
    "Utilities & Bills": [
        "AT&T *BILL {n}", "att wireless {n}", "AT&T MOBILE",
        "VERIZON #{n}", "vzwrlss {n}",
        "COMCAST #{n}", "xfinity {n}",
        "ELECTRIC BILL {n}", "pge #{n}", "duke energy {n}",
        "WATER UTIL {n}", "city water {n}",
        "GEICO #{n}", "state farm #{n}", "allstate {n}",
        "PROGRESSIVE INS #{n}",
        "RENT PMT {n}", "landlord pmt {n}",
        "MORTGAGE {n}", "quicken loans {n}",
    ],
    "Travel": [
        "MARRIOTT #{n}", "marriott hotels {n}",
        "HILTON #{n}", "hilton hotels {n}",
        "AIRBNB *{n}", "airbnb {n}",
        "DELTA AIR #{n}", "delta airlines {n}",
        "UNITED #{n}", "united airlines {n}",
        "AMERICAN AIR #{n}",
        "EXPEDIA #{n}", "expedia.com {n}",
        "KAYAK {n}",
        "HERTZ #{n}", "enterprise #{n}", "avis {n}",
        "BOOKING.COM {n}",
    ],
}

CITIES = ["NYC", "LAX", "CHI", "HOU", "PHX", "PHL", "SAN", "DAL", "SFO", "SEA"]
NAMES = ["SMITH", "JONES", "PATEL", "CHEN", "BROWN", "GARCIA", "WILSON"]

# Normal amount ranges per category
AMOUNT_RANGES = {
    "Food & Beverage": (3, 45),
    "Groceries":       (15, 200),
    "Transport":       (5, 80),
    "Entertainment":   (5, 50),
    "Healthcare":      (10, 300),
    "Shopping":        (10, 500),
    "Utilities & Bills":(30, 250),
    "Travel":          (50, 800),
}

ANOMALY_CHANCE = 0.04   # 4% of rows are anomalies
START_DATE = datetime(2024, 1, 1)
END_DATE   = datetime(2024, 12, 31)

def random_date():
    delta = END_DATE - START_DATE
    return START_DATE + timedelta(days=random.randint(0, delta.days))

def make_description(template):
    return (template
            .replace("{n}",    str(random.randint(1000, 9999)))
            .replace("{city}", random.choice(CITIES))
            .replace("{name}", random.choice(NAMES)))

rows = []
for _ in range(1000):
    category = random.choice(list(DESCRIPTIONS.keys()))
    template = random.choice(DESCRIPTIONS[category])
    description = make_description(template)
    lo, hi = AMOUNT_RANGES[category]

    is_anomaly = random.random() < ANOMALY_CHANCE
    if is_anomaly:
        # Spike: 5–20× the normal max
        amount = round(random.uniform(hi * 5, hi * 20), 2)
        anomaly_flag = "Yes"
    else:
        amount = round(random.uniform(lo, hi), 2)
        anomaly_flag = "No"

    rows.append({
        "Date":        random_date().strftime("%Y-%m-%d"),
        "Description": description,
        "Amount":      amount,
        "Category":    "",          # intentionally blank — LLM fills this
        "IsAnomaly":   anomaly_flag,
    })

# Sort by date
rows.sort(key=lambda r: r["Date"])

with open("transactions_raw.csv", "w", newline="") as f:
    writer = csv.DictWriter(f, fieldnames=["Date","Description","Amount","Category","IsAnomaly"])
    writer.writeheader()
    writer.writerows(rows)

print(f"✅  Generated {len(rows)} transactions → transactions_raw.csv")