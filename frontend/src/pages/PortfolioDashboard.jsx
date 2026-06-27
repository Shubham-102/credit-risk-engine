import { useState } from "react"
import { PageHeader, Card, SectionLabel, Button, StatCard, ErrorBox } from "../components/UI"

const API = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:8000" : "")

const SAMPLE_PORTFOLIO = [
  { loan_amnt:10000, funded_amnt:10000, int_rate:8.5,  installment:220, term:36, annual_inc:80000, dti:12, fico_mid:740, emp_length:8, open_acc:8,  revol_bal:5000, revol_util:25, total_acc:18, delinq_2yrs:0, inq_last_6mths:0, pub_rec:0, mort_acc:2, credit_age_years:15, grade_ordinal:2, home_ownership:"MORTGAGE", verification_status:"Verified",        purpose:"debt_consolidation" },
  { loan_amnt:25000, funded_amnt:25000, int_rate:16.2, installment:620, term:60, annual_inc:52000, dti:28, fico_mid:645, emp_length:3, open_acc:14, revol_bal:18000, revol_util:72, total_acc:22, delinq_2yrs:2, inq_last_6mths:3, pub_rec:1, mort_acc:0, credit_age_years:6,  grade_ordinal:5, home_ownership:"RENT",     verification_status:"Not Verified",    purpose:"credit_card" },
  { loan_amnt:8000,  funded_amnt:8000,  int_rate:11.0, installment:180, term:36, annual_inc:95000, dti:8,  fico_mid:775, emp_length:12,open_acc:6,  revol_bal:3000, revol_util:15, total_acc:25, delinq_2yrs:0, inq_last_6mths:1, pub_rec:0, mort_acc:3, credit_age_years:20, grade_ordinal:2, home_ownership:"OWN",      verification_status:"Source Verified", purpose:"home_improvement" },
  { loan_amnt:35000, funded_amnt:35000, int_rate:22.5, installment:980, term:60, annual_inc:38000, dti:35, fico_mid:605, emp_length:1, open_acc:18, revol_bal:22000, revol_util:88, total_acc:15, delinq_2yrs:3, inq_last_6mths:5, pub_rec:2, mort_acc:0, credit_age_years:3,  grade_ordinal:7, home_ownership:"RENT",     verification_status:"Not Verified",    purpose:"small_business" },
  { loan_amnt:15000, funded_amnt:15000, int_rate:13.5, installment:350, term:36, annual_inc:70000, dti:20, fico_mid:700, emp_length:6, open_acc:10, revol_bal:9000, revol_util:45, total_acc:20, delinq_2yrs:0, inq_last_6mths:2, pub_rec:0, mort_acc:1, credit_age_years:10, grade_ordinal:3, home_ownership:"RENT",     verification_status:"Verified",        purpose:"debt_consolidation" },
]

export default function PortfolioDashboard() {
  const [baseline, setBaseline]   = useState(null)
  const [stressed, setStressed]   = useState(null)
  const [loading, setLoading]     = useState(false)
  const [stressLoading, setStressLoading] = useState(false)
  const [error, setError]         = useState(null)
  const [rateShock, setRateShock] = useState(3)
  const [unempShock, setUnempShock] = useState(5)

  const runBaseline = async () => {
    setLoading(true); setError(null); setStressed(null)
    try {
      const res = await fetch(`${API}/portfolio/summary`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loans: SAMPLE_PORTFOLIO })
      })
      if (!res.ok) throw new Error(`API error ${res.status}`)
      setBaseline(await res.json())
    } catch(e) { setError(e.message) }
    finally { setLoading(false) }
  }

  const runStressTest = async () => {
    setStressLoading(true); setError(null)
    try {
      const res = await fetch(
        `${API}/portfolio/stress-test?rate_shock=${rateShock}&unemployment_shock=${unempShock}`,
        { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ loans: SAMPLE_PORTFOLIO }) }
      )
      if (!res.ok) throw new Error(`API error ${res.status}`)
      setStressed(await res.json())
    } catch(e) { setError(e.message) }
    finally { setStressLoading(false) }
  }

  const BAND_COLORS = { Excellent: "var(--success)", Good: "var(--primary)", Fair: "var(--warning)", Poor: "var(--orange)", "Very Poor": "var(--danger)" }

  return (
    <div>
      <PageHeader title="Portfolio Risk Analytics" subtitle="SCENARIO ANALYSIS · MACRO SHOCK SIMULATOR" />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginBottom: "1.5rem" }}>

        {/* ── Baseline ── */}
        <Card>
          <SectionLabel>SAMPLE PORTFOLIO — {SAMPLE_PORTFOLIO.length} LOANS</SectionLabel>
          <div style={{ fontSize: "10px", color: "var(--muted)", marginBottom: "1rem", lineHeight: 1.8 }}>
            Mix of high/medium/low risk borrowers across different grades, purposes, and income levels.
          </div>

          {baseline && (
            <div style={{ marginBottom: "1rem" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem", marginBottom: "1rem" }}>
                <StatCard label="AVG DEFAULT PROB"   value={`${(baseline.avg_default_prob * 100).toFixed(1)}%`} color={baseline.avg_default_prob > 0.3 ? "var(--danger)" : "var(--success)"} />
                <StatCard label="EXPECTED DEFAULTS"  value={baseline.expected_defaults} color="var(--warning)" />
                <StatCard label="HIGH RISK LOANS"    value={baseline.high_risk_count} color="var(--danger)" />
                <StatCard label="AVG CREDIT SCORE"   value={Math.round(baseline.avg_credit_score)} color="var(--primary)" />
              </div>

              <SectionLabel>RISK BAND BREAKDOWN</SectionLabel>
              {Object.entries(baseline.risk_band_breakdown).map(([band, count]) => (
                <div key={band} style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                  <span style={{ fontSize: "10px", color: BAND_COLORS[band] || "var(--text-2)", minWidth: "80px" }}>{band}</span>
                  <div style={{ flex: 1, height: "4px", background: "var(--border)", borderRadius: "2px" }}>
                    <div style={{ width: `${(count / baseline.total_loans) * 100}%`, height: "100%", background: BAND_COLORS[band] || "var(--text-2)", borderRadius: "2px" }} />
                  </div>
                  <span style={{ fontSize: "10px", color: "var(--muted)" }}>{count}/{baseline.total_loans}</span>
                </div>
              ))}

              <SectionLabel style={{ marginTop: "1rem" }}>INDIVIDUAL LOAN SCORES</SectionLabel>
              {baseline.individual_results.map((r, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "6px 0", borderBottom: "1px solid var(--border)" }}>
                  <span style={{ fontSize: "10px", color: "var(--muted)", minWidth: "50px" }}>LOAN {i+1}</span>
                  <div style={{ flex: 1, height: "4px", background: "var(--border)", borderRadius: "2px" }}>
                    <div style={{ width: `${r.default_probability * 100}%`, height: "100%", background: r.default_probability > 0.5 ? "var(--danger)" : r.default_probability > 0.3 ? "var(--warning)" : "var(--success)", borderRadius: "2px" }} />
                  </div>
                  <span style={{ fontSize: "10px", minWidth: "40px", textAlign: "right", color: r.default_probability > 0.5 ? "var(--danger)" : "var(--success)" }}>
                    {(r.default_probability * 100).toFixed(0)}%
                  </span>
                  <span style={{ fontSize: "10px", color: "var(--muted)", minWidth: "55px" }}>{r.risk_band}</span>
                </div>
              ))}
            </div>
          )}

          <Button onClick={runBaseline} loading={loading} style={{ width: "100%" }}>
            ANALYZE PORTFOLIO →
          </Button>
          {error && <ErrorBox message={error} />}
        </Card>

        {/* ── Stress test ── */}
        <Card>
          <SectionLabel>MACRO STRESS TEST SIMULATOR</SectionLabel>
          <div style={{ fontSize: "10px", color: "var(--muted)", marginBottom: "1.5rem", lineHeight: 1.8 }}>
            A simple simulator: apply rate / unemployment shocks to the portfolio and re-score to see how default probabilities shift.
          </div>

          <div style={{ marginBottom: "1.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
              <span style={{ fontSize: "10px", color: "var(--muted)" }}>INTEREST RATE SHOCK</span>
              <span style={{ fontSize: "11px", color: "var(--primary)", fontWeight: 700 }}>+{rateShock * 100}bps</span>
            </div>
            <input type="range" min={0} max={8} step={0.5} value={rateShock}
              onChange={e => setRateShock(+e.target.value)}
              style={{ width: "100%", accentColor: "var(--primary)", marginBottom: "4px" }} />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "9px", color: "var(--faint)" }}>
              <span>0bps</span><span>+400bps</span><span>+800bps</span>
            </div>
          </div>

          <div style={{ marginBottom: "1.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
              <span style={{ fontSize: "10px", color: "var(--muted)" }}>UNEMPLOYMENT SHOCK</span>
              <span style={{ fontSize: "11px", color: "var(--warning)", fontWeight: 700 }}>+{unempShock}%</span>
            </div>
            <input type="range" min={0} max={15} step={0.5} value={unempShock}
              onChange={e => setUnempShock(+e.target.value)}
              style={{ width: "100%", accentColor: "var(--warning)", marginBottom: "4px" }} />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "9px", color: "var(--faint)" }}>
              <span>0%</span><span>+7.5%</span><span>+15%</span>
            </div>
          </div>

          {stressed && (
            <div style={{ marginBottom: "1.5rem" }}>
              <div style={{ background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: "6px", padding: "1rem", marginBottom: "1rem" }}>
                <div style={{ fontSize: "10px", color: "var(--muted)", marginBottom: "0.75rem" }}>SCENARIO: +{rateShock*100}bps RATES · +{unempShock}% UNEMPLOYMENT</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                  <div>
                    <div style={{ fontSize: "9px", color: "var(--muted)" }}>BASELINE AVG PROB</div>
                    <div style={{ fontSize: "18px", fontWeight: 700, color: "var(--success)" }}>{(stressed.baseline.avg_default_prob * 100).toFixed(1)}%</div>
                  </div>
                  <div>
                    <div style={{ fontSize: "9px", color: "var(--muted)" }}>STRESSED AVG PROB</div>
                    <div style={{ fontSize: "18px", fontWeight: 700, color: "var(--danger)" }}>{(stressed.stressed.avg_default_prob * 100).toFixed(1)}%</div>
                  </div>
                </div>
              </div>

              <div style={{ padding: "10px 14px", borderRadius: "4px", marginBottom: "1rem",
                background: stressed.impact.risk_assessment === "High Impact" ? "var(--danger-soft)" : stressed.impact.risk_assessment === "Moderate Impact" ? "var(--warning-soft)" : "var(--success-soft)",
                border: `1px solid ${stressed.impact.risk_assessment === "High Impact" ? "#fca5a5" : stressed.impact.risk_assessment === "Moderate Impact" ? "#fcd34d" : "#86efac"}`
              }}>
                <div style={{ fontSize: "10px", color: "var(--muted)", marginBottom: "4px" }}>RISK ASSESSMENT</div>
                <div style={{ fontSize: "13px", fontWeight: 700, color: stressed.impact.risk_assessment === "High Impact" ? "var(--danger)" : stressed.impact.risk_assessment === "Moderate Impact" ? "var(--warning)" : "var(--success)" }}>
                  {stressed.impact.risk_assessment}
                </div>
                <div style={{ fontSize: "11px", color: "var(--text-2)", marginTop: "4px" }}>
                  Δ Default Probability: {stressed.impact.delta_pct}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                <StatCard label="STRESSED DEFAULTS" value={stressed.stressed.expected_defaults} color="var(--danger)" sub="expected" />
                <StatCard label="HIGH RISK LOANS"   value={stressed.stressed.high_risk_count}   color="var(--warning)" sub="above 50% prob" />
              </div>
            </div>
          )}

          <Button onClick={runStressTest} loading={stressLoading}
            style={{ width: "100%" }}
            disabled={!baseline}>
            RUN STRESS TEST →
          </Button>
          {!baseline && <div style={{ fontSize: "10px", color: "var(--faint)", marginTop: "6px", textAlign: "center" }}>Run portfolio analysis first</div>}
        </Card>
      </div>
    </div>
  )
}
