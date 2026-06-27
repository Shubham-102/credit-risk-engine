import { useState, useEffect } from "react"
import { PageHeader, Card, SectionLabel, StatCard } from "../components/UI"

const API = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:8000" : "")

export default function ModelMetrics() {
  const [health, setHealth] = useState(null)

  useEffect(() => {
    fetch(`${API}/health`).then(r => r.json()).then(setHealth).catch(() => {})
  }, [])

  const CONSUMER_METRICS = [
    { label: "MODEL",            value: "LightGBM",    sub: "out-of-time" },
    { label: "AUC-ROC",         value: "0.686",       sub: "out-of-time test" },
    { label: "BASELINE (LR)",   value: "0.660",       sub: "logistic regression" },
    { label: "IMPROVEMENT",     value: "+3.9%",       sub: "relative gain" },
    { label: "TRAINING ROWS",   value: "400,572",     sub: "after SMOTE" },
    { label: "TEST ROWS",       value: "280,245",     sub: "newer vintages" },
    { label: "FEATURES",        value: "39",          sub: "engineered" },
    { label: "DEFAULT RATE",    value: "21.23%",      sub: "full population" },
  ]

  const CORPORATE_METRICS = [
    { label: "MODEL",           value: "RandomForest", sub: "300 estimators" },
    { label: "EXACT ACCURACY",  value: "67.20%",      sub: "synthetic demo" },
    { label: "WITHIN 1 NOTCH",  value: "94.90%",      sub: "synthetic demo" },
    { label: "RATING CLASSES",  value: "8",           sub: "AAA → D" },
    { label: "TRAINING ROWS",   value: "4,000",       sub: "synthetic data" },
    { label: "FEATURES",        value: "23",          sub: "incl. Altman Z" },
    { label: "MACRO F1",        value: "0.63",        sub: "8-class" },
    { label: "IG CUTOFF",       value: "BBB",         sub: "S&P scale" },
  ]

  const PIPELINE = [
    { phase: "01", name: "EDA",                  detail: "1.37M loans · target engineering" },
    { phase: "02", name: "Feature Engineering",  detail: "39 features · out-of-time split · SMOTE · no leakage" },
    { phase: "03", name: "Consumer ML Model",    detail: "LR baseline → XGBoost → LightGBM · SHAP" },
    { phase: "04", name: "Corporate Rating",     detail: "Altman Z-Score · RandomForest · synthetic demo" },
    { phase: "05", name: "FastAPI Backend",      detail: "4 endpoints · SHAP per request · stress testing" },
    { phase: "06", name: "React Dashboard",      detail: "Light finance theme · live scoring · portfolio UI" },
  ]

  const FEATURES_HIGHLIGHT = [
    { name: "int_rate",              importance: 95, note: "Interest rate — top predictor" },
    { name: "grade_ordinal",         importance: 91, note: "Loan grade A→G" },
    { name: "term",                  importance: 78, note: "36 vs 60 months" },
    { name: "fico_mid",              importance: 60, note: "FICO score midpoint" },
    { name: "dti",                   importance: 48, note: "Debt-to-income ratio" },
    { name: "loan_to_income",        importance: 42, note: "Engineered feature" },
    { name: "installment_to_income", importance: 38, note: "Engineered feature" },
    { name: "revol_util",            importance: 35, note: "Revolving utilization %" },
  ]

  return (
    <div>
      <PageHeader title="Model Performance Metrics" subtitle="LIGHTGBM · RANDOMFOREST · SHAP · SMOTE · OUT-OF-TIME" />

      {health && (
        <Card style={{ marginBottom: "1.5rem", display: "flex", gap: "2rem", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--success)" }} />
            <span style={{ fontSize: "11px", color: "var(--success)" }}>API LIVE</span>
          </div>
          <div style={{ fontSize: "10px", color: "var(--muted)" }}>
            Consumer: {health.models.consumer.name} · AUC {health.models.consumer.auc}
          </div>
          <div style={{ fontSize: "10px", color: "var(--muted)" }}>
            Corporate: {health.models.corporate.name} · Accuracy {(health.models.corporate.exact_accuracy * 100).toFixed(1)}%
          </div>
          <div style={{ fontSize: "10px", color: "var(--faint)", marginLeft: "auto" }}>{health.timestamp?.slice(0, 19)} UTC</div>
        </Card>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginBottom: "1.5rem" }}>
        <Card>
          <SectionLabel>CONSUMER MODEL — LIGHTGBM</SectionLabel>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
            {CONSUMER_METRICS.map(m => <StatCard key={m.label} label={m.label} value={m.value} sub={m.sub} />)}
          </div>
        </Card>
        <Card>
          <SectionLabel>CORPORATE MODEL — RANDOMFOREST (SYNTHETIC DEMO)</SectionLabel>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
            {CORPORATE_METRICS.map(m => <StatCard key={m.label} label={m.label} value={m.value} sub={m.sub} />)}
          </div>
        </Card>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
        <Card>
          <SectionLabel>TOP FEATURES BY IMPORTANCE (CONSUMER MODEL)</SectionLabel>
          {FEATURES_HIGHLIGHT.map((f, i) => (
            <div key={i} style={{ marginBottom: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                <span style={{ fontSize: "11px", color: "var(--text-2)", fontFamily: "'IBM Plex Mono', monospace" }}>{f.name}</span>
                <span style={{ fontSize: "10px", color: "var(--muted)" }}>{f.note}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <div style={{ flex: 1, height: "4px", background: "var(--border)", borderRadius: "2px" }}>
                  <div style={{ width: `${f.importance}%`, height: "100%", background: "var(--primary)", borderRadius: "2px", transition: "width 0.4s ease" }} />
                </div>
                <span style={{ fontSize: "10px", color: "var(--primary)", minWidth: "30px" }}>{f.importance}</span>
              </div>
            </div>
          ))}
        </Card>

        <Card>
          <SectionLabel>ML PIPELINE — 6 PHASES</SectionLabel>
          {PIPELINE.map((p, i) => (
            <div key={i} style={{ display: "flex", gap: "12px", padding: "10px 0", borderBottom: i < PIPELINE.length - 1 ? "1px solid var(--border)" : "none" }}>
              <div style={{ fontSize: "10px", color: "var(--primary-strong)", fontWeight: 700, minWidth: "24px", paddingTop: "1px" }}>{p.phase}</div>
              <div>
                <div style={{ fontSize: "12px", color: "var(--text)", fontWeight: 600, marginBottom: "2px" }}>{p.name}</div>
                <div style={{ fontSize: "10px", color: "var(--muted)" }}>{p.detail}</div>
              </div>
              <div style={{ marginLeft: "auto" }}>
                <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--success)", marginTop: "4px" }} />
              </div>
            </div>
          ))}

          <div style={{ marginTop: "1rem", padding: "10px", background: "var(--surface-2)", border: "1px solid var(--border-accent)", borderRadius: "4px" }}>
            <div style={{ fontSize: "10px", color: "var(--primary)", marginBottom: "6px", letterSpacing: "0.1em" }}>TECH STACK</div>
            <div style={{ fontSize: "10px", color: "var(--muted)", lineHeight: 2 }}>
              Python 3.11 · FastAPI · LightGBM · XGBoost · SHAP<br/>
              scikit-learn · imbalanced-learn · pandas · numpy<br/>
              React · Vite · Inter · IBM Plex Mono<br/>
              Altman Z-Score · out-of-time validation · MLflow
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
