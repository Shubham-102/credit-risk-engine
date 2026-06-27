# Credit Risk Scoring Engine

A full-stack ML platform for credit risk assessment individual loan default prediction and corporate credit rating built with LightGBM, SHAP explainability, FastAPI, and React.

![Python](https://img.shields.io/badge/Python-3.11-3776ab?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?style=flat-square&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61dafb?style=flat-square&logo=react&logoColor=black)
![LightGBM](https://img.shields.io/badge/LightGBM-GPU-02569b?style=flat-square)
![SHAP](https://img.shields.io/badge/SHAP-Explainability-ff6b6b?style=flat-square)
![CI](https://github.com/Shubham-102/credit-risk-engine/actions/workflows/ci.yml/badge.svg)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ed?style=flat-square&logo=docker&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)

---

## Overview

This project implements an end-to-end credit risk platform covering two distinct scoring domains:

**Consumer Credit** — predicts loan default probability for individual borrowers using 1.3M+ real Lending Club loans. Uses an **out-of-time validation split** (train on older vintages, test on newer — no temporal leakage), SMOTE class balancing, 39 engineered features, and per-prediction SHAP explanations for auditable decisions.

**Corporate Credit** *(synthetic demonstration)* — an end-to-end rating pipeline (Altman Z-Score + RandomForest, AAA→D) built on **synthetically generated** financials. It showcases the modeling and serving workflow; the metrics reflect the pipeline, not validated predictive skill (see the note in [ML Pipeline](#ml-pipeline)).

Both models are exposed via a FastAPI REST backend with a clean, light-themed React dashboard for live scoring, portfolio analysis, and macro stress testing.

---

## Results

| Model | Metric | Score | Baseline |
|---|---|---|---|
| LightGBM (Consumer) | **AUC-ROC (out-of-time)** | **0.686** | 0.660 (Logistic Regression) |
| LightGBM (Consumer) | Validation | train ≤ 2016-11 · test > 2016-11 | no temporal leakage |
| RandomForest (Corporate) | *Synthetic-data demo* | 67.2% exact / 94.9% ±1 notch | illustrative pipeline only |

> **On the numbers, honestly:** the consumer AUC is reported **out-of-time** — a naïve
> random split scores ~0.74, but that is optimistic for credit data because default
> behaviour drifts with the macro cycle. 0.686 is the defensible estimate. The corporate
> model is trained on synthetic data (features derived from the label), so its accuracy
> measures the pipeline, **not** real predictive power.

---

## Architecture

```
credit-risk-engine/
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI entry point
│   │   ├── api/
│   │   │   ├── individual.py        # POST /score/individual
│   │   │   ├── corporate.py         # POST /corporate/rate
│   │   │   ├── portfolio.py         # POST /portfolio/stress-test
│   │   │   └── health.py            # GET /health
│   │   ├── models/
│   │   │   └── schemas.py           # Pydantic request/response schemas
│   │   └── services/
│   │       └── model_service.py     # Model loading + inference logic
│   ├── notebooks/
│   │   ├── 01_eda_lending_club.ipynb
│   │   ├── 02_feature_engineering.ipynb
│   │   ├── 03_model_training.ipynb
│   │   └── 04_corporate_credit.ipynb
│   ├── models/                      # Serialized .pkl artifacts
│   ├── data/
│   │   ├── raw/                     # Raw CSVs (gitignored)
│   │   └── processed/               # Engineered features + splits
│   └── requirements.txt
└── frontend/
    └── src/
        ├── App.jsx
        ├── components/
        │   ├── Sidebar.jsx
        │   └── UI.jsx
        └── pages/
            ├── IndividualScoring.jsx
            ├── CorporateRating.jsx
            ├── PortfolioDashboard.jsx
            └── ModelMetrics.jsx
```

---

## ML Pipeline

### Phase 1 — EDA
- Processed **1.37M terminal-status loans** from Lending Club (2007–2018Q4)
- Defined binary target: `Charged Off` / `Default` / `Late` → 1, `Fully Paid` → 0
- Identified 21.23% default rate and class imbalance requiring SMOTE
- Profiled top predictors: `int_rate`, `grade`, `term`, `fico_range`, `dti`

### Phase 2 — Feature Engineering
- Cleaned raw text fields: `int_rate` ("13.56%" → 13.56), `term` (" 36 months" → 36), `emp_length` ("10+ years" → 10)
- Converted `earliest_cr_line` to `credit_age_years`
- Engineered: `loan_to_income`, `fico_mid`, `installment_to_income`, `derog_marks`
- One-hot encoded: `home_ownership`, `verification_status`, `purpose` (39 total features)
- **Out-of-time split** by `issue_d` (train ≤ 2016-11, test on later vintages)
- StandardScaler fitted on train; SMOTE applied to the training partition only → 400,572 balanced rows (no leakage)

### Phase 3 — Consumer Model Training (out-of-time AUC)
- **Baseline:** Logistic Regression AUC 0.660
- **XGBoost** (500 trees): AUC 0.689
- **LightGBM** (500 trees): AUC **0.686** — deployed (comparable to XGB, faster SHAP)
- *Honest note:* a random split scores ~0.74, but out-of-time is the defensible estimate for credit data
- SHAP TreeExplainer generates per-prediction feature attribution
- Reproducible via `scripts/train_consumer_model.py`

### Phase 4 — Corporate Credit Model *(synthetic demonstration)*
> **Important — synthetic data.** The features here are generated *from* the rating
> label plus noise, so the reported accuracy reflects how the pipeline recovers that
> noise, **not** real predictive power. This module exists to demonstrate the
> Altman Z-Score + RandomForest + SHAP **workflow**; swap in real financials
> (e.g. Compustat / SEC filings) for a validated model.

- Generated 5,000 synthetic companies with Compustat-style financial ratios
- Computed Altman Z-Score: `Z = 1.2×X1 + 1.4×X2 + 3.3×X3 + 0.6×X4 + 1.0×X5`
- Trained RandomForest (300 estimators) for 8-class AAA→D classification
- Pipeline metrics on synthetic test set: 67.2% exact, 94.9% within-1-notch (illustrative only)

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/score/individual` | Score a loan → default prob + credit score + SHAP |
| `POST` | `/score/individual/batch` | Batch score up to 500 loans |
| `POST` | `/corporate/rate` | Rate a company AAA→D + Altman Z-Score |
| `GET` | `/corporate/ratings` | Rating scale and investment grade definitions |
| `POST` | `/portfolio/summary` | Portfolio aggregate risk metrics |
| `POST` | `/portfolio/stress-test` | Macro shock simulator (rate hike + unemployment) |
| `GET` | `/health` | API health + loaded model metadata |

Full interactive documentation available at `http://localhost:8000/docs`

### Example Request

```bash
curl -X POST http://localhost:8000/score/individual \
  -H "Content-Type: application/json" \
  -d '{
    "loan_amnt": 15000,
    "funded_amnt": 15000,
    "int_rate": 12.5,
    "installment": 340.0,
    "term": 36,
    "annual_inc": 65000,
    "dti": 18.5,
    "fico_mid": 695,
    "home_ownership": "RENT",
    "verification_status": "Verified",
    "purpose": "debt_consolidation"
  }'
```

### Example Response

```json
{
  "default_probability": 0.1823,
  "prediction": 0,
  "prediction_label": "Fully Paid",
  "credit_score": 750,
  "risk_band": "Excellent",
  "top_factors": [
    {"feature": "int_rate",      "shap_value": 0.3312, "direction": "increases_risk"},
    {"feature": "fico_mid",      "shap_value": -0.2841, "direction": "decreases_risk"},
    {"feature": "grade_ordinal", "shap_value": 0.1923, "direction": "increases_risk"}
  ],
  "model": "LightGBM",
  "model_auc": 0.686
}
```

---

## Setup & Installation

### Option A — Docker (one command)

```bash
git clone https://github.com/Shubham-102/credit-risk-engine.git
cd credit-risk-engine
docker compose up --build
```
- Dashboard → http://localhost:5173
- API + Swagger docs → http://localhost:8000/docs

The backend image regenerates the synthetic corporate model at build time, so no
dataset download is required.

---

### Option B — Local dev

#### Prerequisites
- Python 3.10+
- Node.js 18+

> The pre-trained **consumer** (LightGBM) model ships with the repo, so the app runs
> on a fresh clone with no dataset download. The **corporate** model is trained on
> synthetic data and regenerated locally in ~10 seconds (see step 3).

### 1. Clone the repository
```bash
git clone https://github.com/Shubham-102/credit-risk-engine.git
cd credit-risk-engine
```

### 2. Backend setup
```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# Mac/Linux
source venv/bin/activate

pip install -r requirements.txt
```

### 3. Generate the corporate model
```bash
# Synthetic data — no download required, deterministic (seed=42)
python scripts/generate_corporate_model.py
```

### 4. Start the API
```bash
uvicorn app.main:app --reload
# API running at http://localhost:8000
# Swagger docs at http://localhost:8000/docs
```

### 5. Start the dashboard
```bash
cd frontend
npm install
npm run dev
# Dashboard running at http://localhost:5173
```

---

### (Optional) Reproduce the consumer model from scratch

The committed LightGBM artifacts were produced from the full Lending Club dataset
with an out-of-time split. To regenerate them end-to-end:

```bash
# Install the Kaggle CLI, place kaggle.json in ~/.kaggle/, then:
cd backend/data/raw
kaggle datasets download -d wordsforthewise/lending-club --unzip

# Retrain the consumer model with the out-of-time split (reproduces AUC ~0.686):
cd ../..
python scripts/train_consumer_model.py
```

The exploratory notebooks (`notebooks/01–04`) document the original EDA, feature
engineering, model comparison, and corporate pipeline.

---

## Configuration

Both apps are configured via environment variables (templates in `*.env.example`):

| Variable | App | Default | Purpose |
|---|---|---|---|
| `VITE_API_URL` | frontend | `http://localhost:8000` | API base URL (baked in at build) |
| `CORS_ORIGINS` | backend | `http://localhost:5173,...` | comma-separated allowed origins |
| `MODELS_DIR` / `PROCESSED_DIR` | backend | repo paths | artifact locations (override in containers) |

---

## Testing

```bash
cd backend
pip install -r requirements-dev.txt
python scripts/generate_corporate_model.py   # if not already generated
pytest -q
```

The suite covers API health, scoring correctness/bounds, request validation
(422s), batch limits, portfolio aggregation, and the stress-test monotonicity
invariant. Every push runs the backend tests and a frontend build via
**GitHub Actions** (`.github/workflows/ci.yml`).

---

## Model Governance

The corporate training script logs a full governance pass:

- **Macro-F1** across all 8 rating classes (handles class imbalance)
- **Expected Calibration Error (ECE)** + a saved reliability curve
  (`data/processed/corporate_calibration.png`)
- **MLflow** experiment tracking (params, metrics, artifacts) when `mlflow` is installed

---

## Deployment

- **Hugging Face Spaces** — the whole app (API + dashboard, one URL) deploys as a
  single free Docker Space. FastAPI serves the built React app from the same origin
  on port 7860. See [`deploy/huggingface/DEPLOY.md`](deploy/huggingface/DEPLOY.md)
  (one-command PowerShell script included).
- **Docker Compose** — `docker compose up --build` runs the full stack locally.
- **Render** — `render.yaml` is a one-click blueprint for the API (Docker) + dashboard (static).
- Any container host works: the backend is a standard Uvicorn image; the frontend
  builds to static files served by Nginx, or is served directly by FastAPI for
  single-image deploys.

---

## Dashboard Features

- **Loan Scoring** — Live form scoring with risk gauge, 300–850 credit score, and SHAP waterfall attribution
- **Corporate Rating** — Altman Z-Score + ML rating with AAA→D probability distribution per class
- **Portfolio Risk** — Aggregate metrics + macro stress test simulator (rate shock + unemployment shock)
- **Model Metrics** — Live API health, both model stats, feature importance, and pipeline overview

---

## Tech Stack

**ML / AI**
- LightGBM, XGBoost (GPU-accelerated via CUDA)
- Scikit-learn, imbalanced-learn (SMOTE)
- SHAP (TreeExplainer — per-prediction explanations)
- Altman Z-Score (1968 public company formula)

**Backend**
- FastAPI, Uvicorn, Pydantic v2
- Joblib (model serialization)
- MLflow (experiment tracking), pytest (test suite)

**Frontend**
- React 19, Vite
- Inter + IBM Plex Mono (typography)
- Custom light finance theme

**Infra**
- Docker + docker-compose, Nginx (static serving)
- GitHub Actions CI, Render blueprint

**Data**
- Lending Club (2007–2018Q4, 2M+ loans)
- Synthetic corporate financials (Compustat-style distributions)

---

## Resume Highlights

- Trained a LightGBM default classifier on **1.3M Lending Club loans** with an **out-of-time validation split**, achieving **AUC 0.686** vs a 0.660 logistic-regression baseline — an honest temporal evaluation that avoids the ~0.74 inflation of a random split
- Deployed **SHAP TreeExplainer** for per-prediction feature attribution across 39 engineered features, making each lending decision auditable
- Prototyped a corporate rating pipeline (Altman Z-Score + 8-class RandomForest, AAA→D) on synthetic financials to demonstrate the modeling/serving workflow end-to-end
- Built a macro **scenario simulator** (rate + unemployment shocks) to show portfolio-level sensitivity of default probabilities
- Shipped a **full-stack, containerized platform**: feature engineering → SMOTE → model training → FastAPI → React dashboard, with Docker, pytest, GitHub Actions CI, and a live deploy

---

## License

MIT License — free to use, modify, and distribute.

---

