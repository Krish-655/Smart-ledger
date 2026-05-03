# Smart Transaction & Sentiment Ledger

A full-stack project that processes raw financial transaction data, performs categorization and anomaly detection, and exposes insights through an API and dashboard interface.

<img width="1057" height="742" alt="Screenshot 2026-05-03 at 10 20 01 AM" src="https://github.com/user-attachments/assets/f803b57e-39ce-405a-b0ee-a9d019fa10da" />


## Overview

This project focuses on building a clean, production-style pipeline for handling messy transaction data. It includes:

* Data cleaning and normalization
* Transaction categorization (rule-based and extendable to LLMs)
* Anomaly detection using simple, explainable logic
* Backend APIs for querying and analytics
* A frontend dashboard for visualization and interaction

---

## Project Structure

```
smart-ledger/
│
├── backend/
│   ├── app/
│   ├── data/
│   ├── clean_data.py
│   ├── main.py
│   └── requirements.txt
│
├── frontend/
│
└── docker-compose.yml
```

---

## Tech Stack

**Backend**

* Python
* FastAPI
* Pandas

**Frontend**

* React

**Planned**

* LLM integration for categorization and query handling
* Docker for containerization
* AWS deployment using Terraform or CDK

---

## Core Functionality

### Data Pipeline

* Loads raw CSV transaction data
* Cleans and standardizes fields (date, description, amount)
* Normalizes inconsistent categories

### Categorization

* Rule-based classification using transaction descriptions
* Designed to be extended with LLM-based classification

### Anomaly Detection

* Flags transactions based on:

  * Category-specific thresholds
  * Unusual descriptions
  * Outliers in spending

### API Layer

Provides endpoints for:

* Summary statistics
* Transaction data
* Query-based insights

---

## Setup

### Backend

```
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

pip install -r requirements.txt
```

Run the server:

```
uvicorn main:app --reload
```

Run the data pipeline:

```
python clean_data.py
```

---

### Frontend

```
cd frontend
npm install
npm start
```

---

## Notes

* Start with rule-based categorization and anomaly detection before adding LLMs
* Keep anomaly detection explainable
* Treat the cleaned dataset as the source of truth for the API



---
