import { useState } from "react"
import { PageHeader, Card, SectionLabel, Field, Input, Select, Button, StatCard, RatingBadge, SHAPFactors, ErrorBox } from "../components/UI"

const API = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:8000" : "")

const DEFAULTS = {
  company_name: "Acme Manufacturing",
  working_capital_ratio: 0.32, retained_earnings_ratio: 0.38,
  ebit_ratio: 0.18, equity_to_debt: 3.20, asset_turnover: 0.92,
  debt_to_equity: 0.55, current_ratio: 1.90, interest_coverage: 18.0,
  net_profit_margin: 0.15, roa: 0.12, roe: 0.22,
  revenue_growth: 0.07, cash_ratio: 0.30, gross_margin: 0.42,
  log_total_assets: 9.5, years_in_business: 35, sector: "Industrials",
}

const ZONE_COLORS = { Safe: "var(--success)", Grey: "var(--warning)", Distress: "var(--danger)" }
const RATING_COLORS = {
  AAA: "var(--success)", AA: "#16a34a", A: "#22c55e",
  BBB: "var(--primary)", BB: "var(--warning)", B: "var(--orange)",
  CCC: "var(--danger)", D: "#991b1b"
}

export default function CorporateRating() {
  const [form, setForm]       = useState(DEFAULTS)
  const [result, setResult]   = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState(null)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const submit = async () => {
    setLoading(true); setError(null); setResult(null)
    try {
      const payload = { ...form }
      const numFields = ["working_capital_ratio","retained_earnings_ratio","ebit_ratio",
        "equity_to_debt","asset_turnover","debt_to_equity","current_ratio",
        "interest_coverage","net_profit_margin","roa","roe","revenue_growth",
        "cash_ratio","gross_margin","log_total_assets","years_in_business"]
      numFields.forEach(k => payload[k] = +payload[k])
      const res = await fetch(`${API}/corporate/rate`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
      if (!res.ok) throw new Error(`API error ${res.status}`)
      setResult(await res.json())
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <PageHeader title="Corporate Credit Rating" subtitle="ALTMAN Z-SCORE · RANDOMFOREST · SYNTHETIC DEMO" />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>

        {/* ── Input form ── */}
        <Card>
          <SectionLabel>COMPANY INFORMATION</SectionLabel>
          <Field label="COMPANY NAME"><Input value={form.company_name} onChange={e => set("company_name", e.target.value)} /></Field>
          <Field label="SECTOR">
            <Select value={form.sector} onChange={e => set("sector", e.target.value)}>
              {["Technology","Healthcare","Financials","Industrials","Energy","ConsumerDiscretionary","Utilities"].map(s =>
                <option key={s} value={s}>{s}</option>
              )}
            </Select>
          </Field>

          <SectionLabel style={{ marginTop: "1rem" }}>ALTMAN Z-SCORE INPUTS</SectionLabel>
          <div style={{ background: "var(--surface-2)", border: "1px solid var(--border-accent)", borderRadius: "4px", padding: "10px", marginBottom: "1rem", fontSize: "10px", color: "var(--muted)", lineHeight: 1.8 }}>
            Z = 1.2×X1 + 1.4×X2 + 3.3×X3 + 0.6×X4 + 1.0×X5<br/>
            Safe: Z&gt;2.99 &nbsp;|&nbsp; Grey: 1.81–2.99 &nbsp;|&nbsp; Distress: Z&lt;1.81
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 1rem" }}>
            <Field label="X1 · WORKING CAPITAL RATIO"><Input type="number" step="0.01" value={form.working_capital_ratio} onChange={e => set("working_capital_ratio", e.target.value)} /></Field>
            <Field label="X2 · RETAINED EARNINGS RATIO"><Input type="number" step="0.01" value={form.retained_earnings_ratio} onChange={e => set("retained_earnings_ratio", e.target.value)} /></Field>
            <Field label="X3 · EBIT RATIO"><Input type="number" step="0.01" value={form.ebit_ratio} onChange={e => set("ebit_ratio", e.target.value)} /></Field>
            <Field label="X4 · EQUITY TO DEBT"><Input type="number" step="0.01" value={form.equity_to_debt} onChange={e => set("equity_to_debt", e.target.value)} /></Field>
            <Field label="X5 · ASSET TURNOVER"><Input type="number" step="0.01" value={form.asset_turnover} onChange={e => set("asset_turnover", e.target.value)} /></Field>
          </div>

          <SectionLabel style={{ marginTop: "1rem" }}>FINANCIAL RATIOS</SectionLabel>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0 1rem" }}>
            <Field label="DEBT/EQUITY"><Input type="number" step="0.01" value={form.debt_to_equity} onChange={e => set("debt_to_equity", e.target.value)} /></Field>
            <Field label="CURRENT RATIO"><Input type="number" step="0.01" value={form.current_ratio} onChange={e => set("current_ratio", e.target.value)} /></Field>
            <Field label="INTEREST COV."><Input type="number" step="0.1" value={form.interest_coverage} onChange={e => set("interest_coverage", e.target.value)} /></Field>
            <Field label="NET MARGIN"><Input type="number" step="0.01" value={form.net_profit_margin} onChange={e => set("net_profit_margin", e.target.value)} /></Field>
            <Field label="ROA"><Input type="number" step="0.01" value={form.roa} onChange={e => set("roa", e.target.value)} /></Field>
            <Field label="ROE"><Input type="number" step="0.01" value={form.roe} onChange={e => set("roe", e.target.value)} /></Field>
            <Field label="REVENUE GROWTH"><Input type="number" step="0.01" value={form.revenue_growth} onChange={e => set("revenue_growth", e.target.value)} /></Field>
            <Field label="GROSS MARGIN"><Input type="number" step="0.01" value={form.gross_margin} onChange={e => set("gross_margin", e.target.value)} /></Field>
            <Field label="CASH RATIO"><Input type="number" step="0.01" value={form.cash_ratio} onChange={e => set("cash_ratio", e.target.value)} /></Field>
            <Field label="LOG TOTAL ASSETS"><Input type="number" step="0.1" value={form.log_total_assets} onChange={e => set("log_total_assets", e.target.value)} /></Field>
            <Field label="YEARS IN BUSINESS"><Input type="number" value={form.years_in_business} onChange={e => set("years_in_business", e.target.value)} /></Field>
          </div>

          <Button onClick={submit} loading={loading} style={{ width: "100%", marginTop: "0.5rem" }}>
            RATE COMPANY →
          </Button>
          {error && <ErrorBox message={`Error: ${error}`} />}
        </Card>

        {/* ── Results ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {result ? (
            <>
              <Card>
                <SectionLabel>CREDIT RATING</SectionLabel>
                <div style={{ display: "flex", gap: "2rem", alignItems: "center", padding: "1rem 0" }}>
                  <RatingBadge rating={result.rating} />
                  <div style={{ flex: 1 }}>
                    <div style={{ marginBottom: "8px" }}>
                      <span style={{ fontSize: "10px", color: "var(--muted)" }}>INVESTMENT GRADE: </span>
                      <span style={{ fontSize: "11px", color: result.investment_grade ? "var(--success)" : "var(--danger)", fontWeight: 700 }}>
                        {result.investment_grade ? "YES" : "NO"}
                      </span>
                    </div>
                    <div style={{ marginBottom: "8px" }}>
                      <span style={{ fontSize: "10px", color: "var(--muted)" }}>ALTMAN ZONE: </span>
                      <span style={{ fontSize: "11px", color: ZONE_COLORS[result.altman_zone], fontWeight: 700 }}>
                        {result.altman_zone.toUpperCase()} (Z={result.altman_z})
                      </span>
                    </div>
                    <div>
                      <span style={{ fontSize: "10px", color: "var(--muted)" }}>CONFIDENCE: </span>
                      <span style={{ fontSize: "11px", color: "var(--text-2)" }}>{(result.confidence * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                </div>
              </Card>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <StatCard label="ALTMAN Z-SCORE" value={result.altman_z}
                  sub={result.altman_zone}
                  color={ZONE_COLORS[result.altman_zone]} />
                <StatCard label="DISTRESS PROB" value={`${(result.distress_prob * 100).toFixed(1)}%`}
                  color={result.distress_prob > 0.3 ? "var(--danger)" : "var(--success)"} />
              </div>

              <Card>
                <SectionLabel>RATING PROBABILITY DISTRIBUTION</SectionLabel>
                {Object.entries(result.rating_proba).map(([r, p]) => (
                  <div key={r} style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                    <span style={{ fontSize: "10px", color: RATING_COLORS[r], minWidth: "32px", fontWeight: 700 }}>{r}</span>
                    <div style={{ flex: 1, height: "4px", background: "var(--border)", borderRadius: "2px" }}>
                      <div style={{ width: `${p * 100}%`, height: "100%", background: RATING_COLORS[r], borderRadius: "2px" }} />
                    </div>
                    <span style={{ fontSize: "10px", color: "var(--muted)", minWidth: "36px", textAlign: "right" }}>{(p * 100).toFixed(1)}%</span>
                  </div>
                ))}
              </Card>

              <Card>
                <SectionLabel>SHAP FEATURE ATTRIBUTION</SectionLabel>
                <SHAPFactors factors={result.top_factors} />
              </Card>
            </>
          ) : (
            <Card style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "400px", flexDirection: "column", gap: "1rem" }}>
              <div style={{ fontSize: "40px", opacity: 0.2 }}>◈</div>
              <div style={{ fontSize: "11px", color: "var(--faint)", textAlign: "center" }}>
                Enter company financials and run<br />the rating model to see results
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
