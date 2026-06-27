"""
Train the consumer (loan-default) model with an OUT-OF-TIME validation split.

Credit-risk models must be validated out-of-time — trained on older loan vintages
and tested on newer ones — because default behaviour shifts with the macro cycle.
A random split leaks future information across time and inflates AUC. This script
splits by `issue_d` (loan issue date) instead.

It reproduces the exact 39-feature schema the API expects, so the served model
stays drop-in compatible. Requires the raw Lending Club file at
`data/raw/accepted_2007_to_2018Q4.csv` (Kaggle: wordsforthewise/lending-club).

Run from backend/:
    python scripts/train_consumer_model.py
"""
import time
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import shap
import lightgbm as lgb
import xgboost as xgb
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.preprocessing import StandardScaler
from imblearn.over_sampling import SMOTE

BACKEND_DIR = Path(__file__).resolve().parents[1]
RAW_CSV = BACKEND_DIR / "data" / "raw" / "accepted_2007_to_2018Q4.csv"
MODELS_DIR = BACKEND_DIR / "models"
PROCESSED_DIR = BACKEND_DIR / "data" / "processed"
MODELS_DIR.mkdir(parents=True, exist_ok=True)

# The 39 features the API/schema expect — output is reindexed to this exactly.
FEATURE_NAMES = joblib.load(PROCESSED_DIR / "feature_names.pkl")
COL_INFO = joblib.load(PROCESSED_DIR / "col_info.pkl")
NUMERIC = COL_INFO["numeric_features"]

DEFAULT_STATUSES = [
    "Charged Off", "Default",
    "Does not meet the credit policy. Status:Charged Off",
    "Late (31-120 days)",
]
PAID_STATUSES = [
    "Fully Paid", "Does not meet the credit policy. Status:Fully Paid",
]

RAW_COLS = [
    "loan_amnt", "funded_amnt", "term", "int_rate", "installment", "grade",
    "purpose", "annual_inc", "dti", "emp_length", "home_ownership",
    "verification_status", "fico_range_low", "fico_range_high", "open_acc",
    "pub_rec", "revol_bal", "revol_util", "total_acc", "mort_acc",
    "delinq_2yrs", "earliest_cr_line", "inq_last_6mths", "loan_status", "issue_d",
]


def load_raw() -> pd.DataFrame:
    print(f"Loading {RAW_CSV.name} (chunked, terminal-status loans only)...")
    keep = set(DEFAULT_STATUSES + PAID_STATUSES)
    parts = []
    for chunk in pd.read_csv(RAW_CSV, usecols=RAW_COLS, chunksize=250_000, low_memory=False):
        parts.append(chunk[chunk["loan_status"].isin(keep)])
    df = pd.concat(parts, ignore_index=True)
    df["target"] = df["loan_status"].isin(DEFAULT_STATUSES).astype(int)
    df["issue_d"] = pd.to_datetime(df["issue_d"], format="%b-%Y", errors="coerce")
    df = df.dropna(subset=["issue_d"])
    print(f"  {len(df):,} terminal-status loans  |  default rate {df['target'].mean():.2%}")
    return df


def engineer(df: pd.DataFrame) -> pd.DataFrame:
    df["int_rate"] = pd.to_numeric(df["int_rate"].astype(str).str.replace("%", ""), errors="coerce")
    df["term"] = df["term"].astype(str).str.extract(r"(\d+)").astype(float)
    df["revol_util"] = pd.to_numeric(df["revol_util"].astype(str).str.replace("%", ""), errors="coerce").clip(upper=100)

    def emp(v):
        if pd.isnull(v): return np.nan
        v = str(v)
        if "10+" in v: return 10.0
        if "< 1" in v: return 0.0
        d = "".join(filter(str.isdigit, v))
        return float(d) if d else np.nan
    df["emp_length"] = df["emp_length"].apply(emp)

    ref = pd.Timestamp("2018-12-31")
    ecl = pd.to_datetime(df["earliest_cr_line"], format="%b-%Y", errors="coerce")
    df["credit_age_years"] = ((ref - ecl).dt.days / 365.25).round(1)

    df["fico_mid"] = ((df["fico_range_low"] + df["fico_range_high"]) / 2).round(1)
    df["loan_to_income"] = (df["loan_amnt"] / df["annual_inc"].clip(lower=1)).round(4)
    df["installment_to_income"] = (df["installment"] / (df["annual_inc"] / 12).clip(lower=1)).round(4)
    df["derog_marks"] = df["pub_rec"].fillna(0) + df["delinq_2yrs"].fillna(0)
    df["grade_ordinal"] = df["grade"].map({"A": 1, "B": 2, "C": 3, "D": 4, "E": 5, "F": 6, "G": 7})
    return df


def main():
    t0 = time.time()
    df = engineer(load_raw())

    cat = ["home_ownership", "verification_status", "purpose"]
    cols = NUMERIC + cat + ["target", "issue_d"]
    df = df[cols].copy()

    # Impute: numeric median, categorical mode
    for c in NUMERIC:
        df[c] = df[c].fillna(df[c].median())
    for c in cat:
        df[c] = df[c].fillna(df[c].mode()[0])

    # One-hot, then reindex to the canonical 39 features (drop-in API compatibility)
    enc = pd.get_dummies(df, columns=cat, drop_first=True, dtype=int)
    X_all = enc.reindex(columns=FEATURE_NAMES, fill_value=0)
    y_all = df["target"].values
    issue = df["issue_d"].values

    # ── OUT-OF-TIME split: last ~20% of loans by issue date = test ─────────────
    cutoff = pd.Series(issue).quantile(0.8)
    is_test = issue >= cutoff
    Xtr, Xte = X_all[~is_test].copy(), X_all[is_test].copy()
    ytr, yte = y_all[~is_test], y_all[is_test]
    print(f"\nOut-of-time split @ {pd.Timestamp(cutoff).date()}")
    print(f"  train (older): {len(Xtr):,}  test (newer): {len(Xte):,}")

    # Cap train for tractable runtime (keeps a large, representative sample)
    if len(Xtr) > 250_000:
        idx = np.random.RandomState(42).choice(len(Xtr), 250_000, replace=False)
        Xtr, ytr = Xtr.iloc[idx], ytr[idx]

    # Scale numeric (fit on train only), then SMOTE the training set only
    scaler = StandardScaler()
    Xtr[NUMERIC] = scaler.fit_transform(Xtr[NUMERIC])
    Xte[NUMERIC] = scaler.transform(Xte[NUMERIC])
    Xtr_b, ytr_b = SMOTE(random_state=42).fit_resample(Xtr, ytr)
    print(f"  train after SMOTE: {len(Xtr_b):,}")

    # ── Models ────────────────────────────────────────────────────────────────
    print("\nTraining models (out-of-time AUC)...")
    lr = LogisticRegression(max_iter=1000, random_state=42, n_jobs=-1).fit(Xtr_b, ytr_b)
    lr_auc = roc_auc_score(yte, lr.predict_proba(Xte)[:, 1])
    print(f"  Logistic Regression: {lr_auc:.4f}")

    xgb_model = xgb.XGBClassifier(
        n_estimators=500, max_depth=6, learning_rate=0.05, subsample=0.8,
        colsample_bytree=0.8, min_child_weight=5, gamma=0.1, reg_alpha=0.1,
        reg_lambda=1.0, random_state=42, eval_metric="auc", n_jobs=-1,
    ).fit(Xtr_b, ytr_b)
    xgb_auc = roc_auc_score(yte, xgb_model.predict_proba(Xte)[:, 1])
    print(f"  XGBoost:             {xgb_auc:.4f}")

    lgbm = lgb.LGBMClassifier(
        n_estimators=500, max_depth=6, learning_rate=0.05, num_leaves=63,
        subsample=0.8, colsample_bytree=0.8, min_child_samples=20,
        reg_alpha=0.1, reg_lambda=1.0, random_state=42, n_jobs=-1, verbose=-1,
    ).fit(Xtr_b, ytr_b)
    lgbm_auc = roc_auc_score(yte, lgbm.predict_proba(Xte)[:, 1])
    print(f"  LightGBM:            {lgbm_auc:.4f}")

    print("Building SHAP TreeExplainer...")
    explainer = shap.TreeExplainer(lgbm)

    meta = {
        "best_model_name": "LightGBM",
        "xgb_auc": round(float(xgb_auc), 4),
        "lgbm_auc": round(float(lgbm_auc), 4),
        "lr_auc": round(float(lr_auc), 4),
        "best_auc": round(float(lgbm_auc), 4),
        "baseline_auc": round(float(lr_auc), 4),
        "improvement_vs_baseline": round(float(lgbm_auc - lr_auc), 4),
        "test_set_size": int(len(Xte)),
        "train_set_size": int(len(Xtr_b)),
        "n_features": len(FEATURE_NAMES),
        "threshold": 0.5,
        "gpu_used": False,
        "validation": "out-of-time",
        "train_period": f"<= {pd.Timestamp(cutoff).date()}",
        "test_period": f"> {pd.Timestamp(cutoff).date()}",
    }

    joblib.dump(lgbm, MODELS_DIR / "best_model.pkl")
    joblib.dump(explainer, MODELS_DIR / "shap_explainer.pkl")
    joblib.dump(meta, MODELS_DIR / "model_meta.pkl")
    joblib.dump(scaler, PROCESSED_DIR / "scaler.pkl")
    joblib.dump(FEATURE_NAMES, PROCESSED_DIR / "feature_names.pkl")
    joblib.dump(COL_INFO, PROCESSED_DIR / "col_info.pkl")

    print(f"\nDone in {time.time()-t0:.0f}s. Out-of-time LightGBM AUC = {lgbm_auc:.4f}")
    print("Saved consumer artifacts to backend/models and backend/data/processed.")


if __name__ == "__main__":
    main()
