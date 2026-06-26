"""
Regenerate the corporate credit-rating model artifacts from scratch.

The corporate model is trained on synthetic Compustat-style financials, so it can
be reproduced with no external data download. This script is a standalone port of
`notebooks/04_corporate_credit.ipynb` (same seeds → identical metrics).

Run from the backend/ directory:

    python scripts/generate_corporate_model.py

Outputs (to backend/models/):
    corporate_model.pkl       RandomForest 8-class rating classifier
    corporate_scaler.pkl      StandardScaler fitted on training numerics
    corporate_features.pkl    ordered feature list used by the model
    corporate_explainer.pkl   SHAP TreeExplainer for per-prediction attribution
    corporate_meta.pkl        accuracy + threshold metadata served by the API
"""

import time
from pathlib import Path

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import shap
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

BACKEND_DIR = Path(__file__).resolve().parents[1]
MODELS_DIR = BACKEND_DIR / "models"
PROCESSED_DIR = BACKEND_DIR / "data" / "processed"
MODELS_DIR.mkdir(parents=True, exist_ok=True)
PROCESSED_DIR.mkdir(parents=True, exist_ok=True)

RATINGS = ["AAA", "AA", "A", "BBB", "BB", "B", "CCC", "D"]
RATING_WEIGHTS = [0.03, 0.07, 0.12, 0.20, 0.22, 0.18, 0.10, 0.08]


def build_synthetic_dataset(n: int = 5000) -> pd.DataFrame:
    """Generate synthetic companies with realistic, noisy financial ratios."""
    np.random.seed(42)
    ratings = np.random.choice(RATINGS, size=n, p=RATING_WEIGHTS)
    quality = np.array([RATINGS.index(r) for r in ratings])

    def noisy(base, noise=0.3):
        return base + np.random.normal(0, np.abs(base) * noise + 0.01, n)

    df = pd.DataFrame({
        "rating":                  ratings,
        "working_capital_ratio":   noisy(0.35 - quality * 0.05),
        "retained_earnings_ratio": noisy(0.30 - quality * 0.06),
        "ebit_ratio":              noisy(0.15 - quality * 0.025),
        "equity_to_debt":          noisy(3.5 - quality * 0.45),
        "asset_turnover":          noisy(1.1 - quality * 0.08),
        "debt_to_equity":          noisy(0.5 + quality * 0.35),
        "current_ratio":           noisy(2.5 - quality * 0.25),
        "interest_coverage":       noisy(12.0 - quality * 1.6),
        "net_profit_margin":       noisy(0.18 - quality * 0.03),
        "roa":                     noisy(0.10 - quality * 0.015),
        "roe":                     noisy(0.18 - quality * 0.025),
        "revenue_growth":          noisy(0.12 - quality * 0.015),
        "cash_ratio":              noisy(0.25 - quality * 0.03),
        "gross_margin":            noisy(0.42 - quality * 0.04),
        "log_total_assets":        noisy(8.5 - quality * 0.2),
        "years_in_business":       np.clip(np.random.randint(2, 80, n) - quality * 2, 1, None),
        "sector": np.random.choice(
            ["Technology", "Healthcare", "Financials", "Industrials",
             "Energy", "ConsumerDiscretionary", "Utilities"],
            size=n,
        ),
    })

    df["current_ratio"]     = df["current_ratio"].clip(lower=0.1)
    df["interest_coverage"] = df["interest_coverage"].clip(lower=-5)
    df["debt_to_equity"]    = df["debt_to_equity"].clip(lower=0)

    # Sector-specific distortions
    util = df["sector"] == "Utilities"
    df.loc[util, "debt_to_equity"]    += 1.5
    df.loc[util, "interest_coverage"] -= 3.0
    df.loc[util, "current_ratio"]     -= 0.4

    fin = df["sector"] == "Financials"
    df.loc[fin, "debt_to_equity"]        += 2.0
    df.loc[fin, "working_capital_ratio"] -= 0.1

    tech = df["sector"] == "Technology"
    df.loc[tech, "revenue_growth"]    += 0.08
    df.loc[tech, "net_profit_margin"] -= 0.04

    # 8% analyst rating disagreement
    reversal_idx = np.random.choice(n, size=int(n * 0.08), replace=False)
    df.loc[reversal_idx, "rating"] = np.random.choice(
        RATINGS, size=len(reversal_idx), p=RATING_WEIGHTS
    )

    # Distressed-but-profitable edge cases
    dist_mask = (df["rating"].isin(["CCC", "D"])) & (np.random.rand(n) < 0.15)
    df.loc[dist_mask, "net_profit_margin"] += 0.08
    df.loc[dist_mask, "gross_margin"]      += 0.12

    # Measurement noise across ratio columns
    for col in ["working_capital_ratio", "retained_earnings_ratio", "ebit_ratio",
                "equity_to_debt", "asset_turnover", "debt_to_equity",
                "current_ratio", "net_profit_margin", "roa", "roe"]:
        df[col] += np.random.normal(0, 0.04, n)

    small = df["log_total_assets"] < 7.0
    df.loc[small, "revenue_growth"]    += np.random.normal(0, 0.15, small.sum())
    df.loc[small, "interest_coverage"] += np.random.normal(0, 2.0, small.sum())

    # Altman Z-Score as an engineered feature
    df["altman_z"] = (
        1.2 * df["working_capital_ratio"]
        + 1.4 * df["retained_earnings_ratio"]
        + 3.3 * df["ebit_ratio"]
        + 0.6 * df["equity_to_debt"]
        + 1.0 * df["asset_turnover"]
    ).round(4)

    return df


def calibration_report(y_true, y_proba, n_bins: int = 10):
    """Expected Calibration Error + a reliability curve for the predicted class.

    Returns (ece, bin_conf, bin_acc) where the curves are over confidence deciles.
    """
    confidence = y_proba.max(axis=1)
    pred = y_proba.argmax(axis=1)
    correct = (pred == np.asarray(y_true)).astype(float)

    bins = np.linspace(0.0, 1.0, n_bins + 1)
    ece, bin_conf, bin_acc = 0.0, [], []
    for lo, hi in zip(bins[:-1], bins[1:]):
        mask = (confidence > lo) & (confidence <= hi)
        if mask.sum() == 0:
            continue
        conf_m = confidence[mask].mean()
        acc_m = correct[mask].mean()
        bin_conf.append(conf_m)
        bin_acc.append(acc_m)
        ece += (mask.sum() / len(confidence)) * abs(acc_m - conf_m)
    return ece, bin_conf, bin_acc


def main():
    print("Generating synthetic corporate dataset...")
    df_corp = build_synthetic_dataset()

    df_model = pd.get_dummies(df_corp, columns=["sector"], drop_first=True, dtype=int)

    feature_cols = [
        "working_capital_ratio", "retained_earnings_ratio", "ebit_ratio",
        "equity_to_debt", "asset_turnover", "altman_z",
        "debt_to_equity", "current_ratio", "interest_coverage",
        "net_profit_margin", "roa", "roe", "revenue_growth",
        "cash_ratio", "gross_margin", "log_total_assets", "years_in_business",
    ] + [c for c in df_model.columns if c.startswith("sector_")]

    numeric_corp = [
        "working_capital_ratio", "retained_earnings_ratio", "ebit_ratio",
        "equity_to_debt", "asset_turnover", "altman_z", "debt_to_equity",
        "current_ratio", "interest_coverage", "net_profit_margin",
        "roa", "roe", "revenue_growth", "cash_ratio", "gross_margin",
        "log_total_assets", "years_in_business",
    ]

    X = df_model[feature_cols]
    y = pd.Series([RATINGS.index(r) for r in df_corp["rating"]], name="rating_code")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    scaler = StandardScaler()
    X_train = X_train.copy()
    X_test = X_test.copy()
    X_train[numeric_corp] = scaler.fit_transform(X_train[numeric_corp])
    X_test[numeric_corp] = scaler.transform(X_test[numeric_corp])

    print("Training RandomForest (300 estimators)...")
    t0 = time.time()
    model = RandomForestClassifier(
        n_estimators=300,
        max_depth=12,
        min_samples_leaf=5,
        max_features="sqrt",
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    y_proba = model.predict_proba(X_test)
    exact_acc = accuracy_score(y_test, y_pred)
    within1_acc = float(np.mean(np.abs(y_test.values - y_pred) <= 1))
    macro_f1 = f1_score(y_test, y_pred, average="macro")
    print(f"  trained in {time.time() - t0:.1f}s")
    print(f"  exact accuracy:   {exact_acc:.2%}")
    print(f"  within-1-notch:   {within1_acc:.2%}")
    print(f"  macro F1:         {macro_f1:.3f}")

    # ── Model governance: calibration ─────────────────────────────────────────
    ece, bin_conf, bin_acc = calibration_report(y_test.values, y_proba)
    print(f"  calibration ECE:  {ece:.3f}")

    plt.figure(figsize=(6, 6))
    plt.plot([0, 1], [0, 1], "--", color="#94a3b8", label="Perfectly calibrated")
    plt.plot(bin_conf, bin_acc, "o-", color="#4f46e5", label=f"Model (ECE={ece:.3f})")
    plt.xlabel("Predicted confidence")
    plt.ylabel("Observed accuracy")
    plt.title("Corporate Rating — Reliability Curve")
    plt.legend()
    plt.tight_layout()
    plt.savefig(PROCESSED_DIR / "corporate_calibration.png", dpi=150, bbox_inches="tight")
    plt.close()

    print("Building SHAP TreeExplainer...")
    explainer = shap.TreeExplainer(model)

    meta = {
        "model_type": "RandomForestClassifier",
        "n_classes": 8,
        "rating_labels": RATINGS,
        "exact_accuracy": round(exact_acc, 4),
        "within1_accuracy": round(within1_acc, 4),
        "macro_f1": round(float(macro_f1), 4),
        "calibration_ece": round(float(ece), 4),
        "n_features": len(feature_cols),
        "training_samples": len(X_train),
        "altman_safe_threshold": 2.99,
        "altman_distress_threshold": 1.81,
        "investment_grade_cutoff": "BBB",
    }

    # ── Optional MLflow experiment tracking ───────────────────────────────────
    try:
        import mlflow

        mlflow.set_experiment("corporate-credit-rating")
        with mlflow.start_run():
            mlflow.log_params({
                "n_estimators": 300, "max_depth": 12,
                "min_samples_leaf": 5, "max_features": "sqrt",
                "n_features": len(feature_cols), "training_samples": len(X_train),
            })
            mlflow.log_metrics({
                "exact_accuracy": exact_acc, "within1_accuracy": within1_acc,
                "macro_f1": macro_f1, "calibration_ece": ece,
            })
            mlflow.log_artifact(str(PROCESSED_DIR / "corporate_calibration.png"))
        print("  logged run to MLflow ('corporate-credit-rating')")
    except ImportError:
        print("  (mlflow not installed — skipping experiment tracking)")

    joblib.dump(model, MODELS_DIR / "corporate_model.pkl")
    joblib.dump(scaler, MODELS_DIR / "corporate_scaler.pkl")
    joblib.dump(feature_cols, MODELS_DIR / "corporate_features.pkl")
    joblib.dump(explainer, MODELS_DIR / "corporate_explainer.pkl")
    joblib.dump(meta, MODELS_DIR / "corporate_meta.pkl")

    print(f"\nSaved 5 corporate artifacts to {MODELS_DIR}")


if __name__ == "__main__":
    main()
