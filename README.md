# Credit Risk Scoring Engine

A full-stack ML platform for credit risk assessment — individual loan default prediction and corporate credit rating — built with LightGBM, SHAP explainability, FastAPI, and React.

![Python](https://img.shields.io/badge/Python-3.11-3776ab?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?style=flat-square&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61dafb?style=flat-square&logo=react&logoColor=black)
![LightGBM](https://img.shields.io/badge/LightGBM-GPU-02569b?style=flat-square)
![SHAP](https://img.shields.io/badge/SHAP-Explainability-ff6b6b?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)

---

## Overview

This project implements an end-to-end credit risk platform covering two distinct scoring domains:

**Consumer Credit** — predicts loan default probability for individual borrowers using 176,000+ real Lending Club records. Features SMOTE class balancing, 39 engineered features, and per-prediction SHAP explanations aligned with regulatory explainability requirements.

**Corporate Credit** — rates companies on an S&P-style AAA→D scale using Altman Z-Score (1968) combined with a RandomForest classifier trained on 17 financial ratios with realistic sector-specific distortions for Utilities, Financials, and Technology.

Both models are exposed via a FastAPI REST backend with a dark-themed React dashboard for live scoring, portfolio analysis, and macro stress testing.

---

## Results

| Model | Metric | Score | Baseline |
|---|---|---|---|
| LightGBM (Consumer) | AUC-ROC | **0.7425** | 0.7170 (Logistic Regression) |
| LightGBM (Consumer) | Improvement | **+3.6% relative** | — |
| RandomForest (Corporate) | Exact Accuracy | **67.2%** | 8-class rating problem |
| RandomForest (Corporate) | Within 1 Notch | **94.9%** | Matches S&P model benchmarks |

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
- Loaded 200,000 rows from Lending Club (2007–2018Q4, 151 columns)
- Defined binary target: `Charged Off` / `Default` → 1, `Fully Paid` → 0
- Identified 20.28% default rate and class imbalance requiring SMOTE
- Profiled top predictors: `int_rate`, `grade`, `term`, `fico_range`, `dti`

### Phase 2 — Feature Engineering
- Cleaned raw text fields: `int_rate` ("13.56%" → 13.56), `term` (" 36 months" → 36), `emp_length` ("10+ years" → 10)
- Converted `earliest_cr_line` to `credit_age_years`
- Engineered: `loan_to_income`, `fico_mid`, `installment_to_income`, `derog_marks`
- One-hot encoded: `home_ownership`, `verification_status`, `purpose` (39 total features)
- Applied SMOTE to training set only → 225,586 balanced rows
- StandardScaler fitted on train, applied to test (no leakage)

### Phase 3 — Consumer Model Training
- **Baseline:** Logistic Regression AUC 0.7170
- **XGBoost** (GPU, 500 trees): AUC 0.7412
- **LightGBM** (GPU, 500 trees): AUC **0.7425** — selected as best model
- SHAP TreeExplainer generates per-prediction feature attribution
- Model serialized with joblib for sub-100ms API inference

### Phase 4 — Corporate Credit Model
- Generated 5,000 synthetic companies with realistic Compustat-style financial ratios
- Injected real-world noise: sector distortions (Utilities carry 1.5× higher debt), 8% analyst rating disagreement, distressed-but-profitable edge cases, and measurement noise across all ratio columns
- Computed Altman Z-Score: `Z = 1.2×X1 + 1.4×X2 + 3.3×X3 + 0.6×X4 + 1.0×X5`
- Trained RandomForest (300 estimators) for 8-class AAA→D classification
- Exact accuracy 67.2%, within-1-notch 94.9% — aligned with published academic benchmarks for noisy rating data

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
  "model_auc": 0.7425
}
```

---

## Setup & Installation

### Prerequisites
- Python 3.10+
- Node.js 18+
- NVIDIA GPU with CUDA 11.8+ (optional, falls back to CPU)

### 1. Clone the repository
```bash
git clone https://github.com/YOUR_USERNAME/credit-risk-engine.git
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

### 3. Download dataset
```bash
# Install Kaggle CLI
pip install kaggle

# Place kaggle.json in ~/.kaggle/ then:
cd backend/data/raw
kaggle datasets download -d wordsforthewise/lending-club --unzip
```

### 4. Run ML notebooks (in order)
```bash
jupyter notebook
```
Run in sequence:
1. `notebooks/01_eda_lending_club.ipynb`
2. `notebooks/02_feature_engineering.ipynb`
3. `notebooks/03_model_training.ipynb`
4. `notebooks/04_corporate_credit.ipynb`

### 5. Start the API
```bash
cd backend
uvicorn app.main:app --reload
# API running at http://localhost:8000
# Swagger docs at http://localhost:8000/docs
```

### 6. Start the dashboard
```bash
cd frontend
npm install
npm run dev
# Dashboard running at http://localhost:5173
```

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

**Frontend**
- React 18, Vite
- IBM Plex Mono (typography)
- Custom dark finance theme

**Data**
- Lending Club (2007–2018Q4, 2M+ loans)
- Synthetic corporate financials (Compustat-style distributions)

---

## Resume Highlights

- Trained LightGBM credit risk classifier on 176K loan records achieving **AUC 0.7425** vs 0.7170 logistic regression baseline — 3.6% relative improvement — with GPU-accelerated training on NVIDIA CUDA hardware
- Built 8-class corporate credit rating model (AAA→D, S&P-aligned) achieving **67% exact accuracy** and **95% within-1-notch accuracy**, incorporating Altman Z-Score and 17 financial ratios with sector-specific distortions
- Deployed SHAP TreeExplainer for per-prediction feature attribution across 39 engineered features, enabling compliance-ready decision explanations aligned with model governance requirements
- Built stress-testing simulator modeling macro scenarios (rate hikes up to +800bps, unemployment +15%) across loan portfolios, exposing concentration risk in high-leverage segments
- Engineered full-stack platform: raw CSV → feature engineering → SMOTE balancing → GPU training → FastAPI REST API → React dashboard, with zero data leakage between train/test splits

---

## License

MIT License — free to use, modify, and distribute.

---

*Built as a portfolio project targeting quantitative risk and ML engineering roles in financial services.*
