import joblib
import numpy as np
import pandas as pd
from pathlib import Path

MODELS_DIR    = Path(__file__).resolve().parents[2] / "models"
PROCESSED_DIR = Path(__file__).resolve().parents[2] / "data" / "processed"

class ModelService:
    def __init__(self):
        # Individual (consumer) model artifacts
        self.consumer_model    = None
        self.consumer_scaler   = None
        self.feature_names     = None
        self.col_info          = None
        self.shap_explainer    = None
        self.model_meta        = None

        # Corporate model artifacts
        self.corporate_model    = None
        self.corporate_scaler   = None
        self.corporate_features = None
        self.corporate_explainer= None
        self.corporate_meta     = None

        self.RATINGS = ['AAA','AA','A','BBB','BB','B','CCC','D']

    def load_all(self):
        print("Loading consumer model artifacts...")
        self.consumer_model  = joblib.load(MODELS_DIR / "best_model.pkl")
        self.consumer_scaler = joblib.load(PROCESSED_DIR / "scaler.pkl")
        self.feature_names   = joblib.load(PROCESSED_DIR / "feature_names.pkl")
        self.col_info        = joblib.load(PROCESSED_DIR / "col_info.pkl")
        self.shap_explainer  = joblib.load(MODELS_DIR / "shap_explainer.pkl")
        self.model_meta      = joblib.load(MODELS_DIR / "model_meta.pkl")

        print("Loading corporate model artifacts...")
        self.corporate_model    = joblib.load(MODELS_DIR / "corporate_model.pkl")
        self.corporate_scaler   = joblib.load(MODELS_DIR / "corporate_scaler.pkl")
        self.corporate_features = joblib.load(MODELS_DIR / "corporate_features.pkl")
        self.corporate_explainer= joblib.load(MODELS_DIR / "corporate_explainer.pkl")
        self.corporate_meta     = joblib.load(MODELS_DIR / "corporate_meta.pkl")

        print("All models loaded successfully.")

    # ── Consumer scoring ──────────────────────────────────────────────────
    def score_individual(self, input_dict: dict) -> dict:
        df = pd.DataFrame([input_dict])

        # Align to training feature set
        df = df.reindex(columns=self.feature_names, fill_value=0)

        # Scale numeric
        numeric_cols = self.col_info['numeric_features']
        present_numeric = [c for c in numeric_cols if c in df.columns]
        df[present_numeric] = self.consumer_scaler.transform(df[present_numeric])

        prob        = float(self.consumer_model.predict_proba(df)[0][1])
        prediction  = int(prob >= self.model_meta['threshold'])
        score       = self._prob_to_score(prob)
        risk_band   = self._score_to_band(score)

        # SHAP for this prediction
        shap_vals = self.shap_explainer.shap_values(df)
        if isinstance(shap_vals, list):
            sv = shap_vals[1][0]
        else:
            sv = shap_vals[0]

        top_shap = self._top_shap_features(sv, self.feature_names, n=10)

        return {
            "default_probability": round(prob, 4),
            "prediction":          prediction,
            "prediction_label":    "Default" if prediction == 1 else "Fully Paid",
            "credit_score":        score,
            "risk_band":           risk_band,
            "top_factors":         top_shap,
            "model":               self.model_meta["best_model_name"],
            "model_auc":           self.model_meta["best_auc"],
        }

    # ── Corporate scoring ─────────────────────────────────────────────────
    def score_corporate(self, input_dict: dict) -> dict:
        z = (
            1.2 * input_dict.get('working_capital_ratio', 0) +
            1.4 * input_dict.get('retained_earnings_ratio', 0) +
            3.3 * input_dict.get('ebit_ratio', 0) +
            0.6 * input_dict.get('equity_to_debt', 0) +
            1.0 * input_dict.get('asset_turnover', 0)
        )

        row = {f: input_dict.get(f, 0) for f in self.corporate_features}
        row['altman_z'] = z
        df = pd.DataFrame([row])

        numeric_corp = [
            'working_capital_ratio','retained_earnings_ratio','ebit_ratio',
            'equity_to_debt','asset_turnover','altman_z','debt_to_equity',
            'current_ratio','interest_coverage','net_profit_margin',
            'roa','roe','revenue_growth','cash_ratio','gross_margin',
            'log_total_assets','years_in_business'
        ]
        present = [c for c in numeric_corp if c in df.columns]
        df[present] = self.corporate_scaler.transform(df[present])

        rating_code   = int(self.corporate_model.predict(df)[0])
        proba         = self.corporate_model.predict_proba(df)[0]
        rating        = self.RATINGS[rating_code]
        distress_prob = float(proba[6] + proba[7])
        investment_grade = rating_code <= 3   # AAA AA A BBB

        # SHAP
        shap_vals  = self.corporate_explainer.shap_values(df)
        sv_array   = np.array(shap_vals)
        if sv_array.ndim == 3:
            sv = sv_array[0, :, rating_code]
        else:
            sv = sv_array[0]
        top_shap = self._top_shap_features(sv, self.corporate_features, n=8)

        return {
            "rating":           rating,
            "rating_code":      rating_code,
            "altman_z":         round(float(z), 3),
            "altman_zone":      self._altman_zone(z),
            "distress_prob":    round(distress_prob, 4),
            "investment_grade": investment_grade,
            "confidence":       round(float(proba[rating_code]), 3),
            "rating_proba":     {self.RATINGS[i]: round(float(p), 3)
                                 for i, p in enumerate(proba)},
            "top_factors":      top_shap,
        }

    # ── Portfolio summary ─────────────────────────────────────────────────
    def portfolio_summary(self, loans: list) -> dict:
        results     = [self.score_individual(l) for l in loans]
        probs       = [r['default_probability'] for r in results]
        scores      = [r['credit_score'] for r in results]
        bands       = [r['risk_band'] for r in results]

        band_counts = {}
        for b in bands:
            band_counts[b] = band_counts.get(b, 0) + 1

        return {
            "total_loans":         len(loans),
            "avg_default_prob":    round(float(np.mean(probs)), 4),
            "avg_credit_score":    round(float(np.mean(scores))),
            "high_risk_count":     sum(1 for p in probs if p >= 0.5),
            "expected_defaults":   round(float(np.sum(probs)), 1),
            "risk_band_breakdown": band_counts,
            "individual_results":  results,
        }

    # ── Helpers ───────────────────────────────────────────────────────────
    def _prob_to_score(self, prob: float) -> int:
        """Map default probability to 300–850 credit score (inverse)."""
        return int(850 - (prob * 550))

    def _score_to_band(self, score: int) -> str:
        if score >= 750: return "Excellent"
        if score >= 700: return "Good"
        if score >= 650: return "Fair"
        if score >= 600: return "Poor"
        return "Very Poor"

    def _altman_zone(self, z: float) -> str:
        if z > 2.99:   return "Safe"
        if z > 1.81:   return "Grey"
        return "Distress"

    def _top_shap_features(self, shap_vals, feature_names, n=10) -> list:
        sv = np.array(shap_vals).flatten()
        n  = min(n, len(sv))
        idx = np.argsort(np.abs(sv))[::-1][:n]
        return [
            {
                "feature":   feature_names[i],
                "shap_value": round(float(sv[i]), 4),
                "direction":  "increases_risk" if sv[i] > 0 else "decreases_risk",
            }
            for i in idx
        ]
