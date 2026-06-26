import { useState } from "react"
import { PageHeader, Card, SectionLabel, Field, Input, Select, Button, RiskGauge, CreditScoreBar, SHAPFactors, StatCard, ErrorBox } from "../components/UI"

const API = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:8000" : "")

const DEFAULTS = {
  loan_amnt: 15000, funded_amnt: 15000, int_rate: 12.5,
  installment: 340, term: 36, annual_inc: 65000, dti: 18.5,
  fico_mid: 695, emp_length: 5, open_acc: 10, revol_bal: 8000,
  revol_util: 45, total_acc: 20, delinq_2yrs: 0,
  inq_last_6mths: 1, pub_rec: 0, mort_acc: 1, credit_age_years: 10,
  grade_ordinal: 3, home_ownership: "RENT",
  verification_status: "Verified", purpose: "debt_consolidation",
}

export default function IndividualScoring() {
  const [form, setForm]       = useState(DEFAULTS)
  const [result, setResult]   = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState(null)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const submit = async () => {
    setLoading(true); setError(null); setResult(null)
    try {
      const res = await fetch(`${API}/score/individual`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          loan_amnt: +form.loan_amnt, funded_amnt: +form.funded_amnt,
          int_rate: +form.int_rate, installment: +form.installment,
          term: +form.term, annual_inc: +form.annual_inc,
          dti: +form.dti, fico_mid: +form.fico_mid,
          emp_length: +form.emp_length, open_acc: +form.open_acc,
          revol_bal: +form.revol_bal, revol_util: +form.revol_util,
          total_acc: +form.total_acc, delinq_2yrs: +form.delinq_2yrs,
          inq_last_6mths: +form.inq_last_6mths, pub_rec: +form.pub_rec,
          mort_acc: +form.mort_acc, credit_age_years: +form.credit_age_years,
          grade_ordinal: +form.grade_ordinal,
        })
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
      <PageHeader title="Individual Loan Scoring" subtitle="CONSUMER CREDIT · LIGHTGBM · SHAP EXPLANATIONS" />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>

        {/* ── Input form ── */}
        <div>
          <Card>
            <SectionLabel>LOAN DETAILS</SectionLabel>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 1rem" }}>
              <Field label="LOAN AMOUNT ($)"><Input type="number" value={form.loan_amnt} onChange={e => set("loan_amnt", e.target.value)} /></Field>
              <Field label="FUNDED AMOUNT ($)"><Input type="number" value={form.funded_amnt} onChange={e => set("funded_amnt", e.target.value)} /></Field>
              <Field label="INTEREST RATE (%)"><Input type="number" step="0.1" value={form.int_rate} onChange={e => set("int_rate", e.target.value)} /></Field>
              <Field label="INSTALLMENT ($)"><Input type="number" value={form.installment} onChange={e => set("installment", e.target.value)} /></Field>
              <Field label="TERM (MONTHS)">
                <Select value={form.term} onChange={e => set("term", e.target.value)}>
                  <option value={36}>36 months</option>
                  <option value={60}>60 months</option>
                </Select>
              </Field>
              <Field label="GRADE (A=1, G=7)"><Input type="number" min={1} max={7} value={form.grade_ordinal} onChange={e => set("grade_ordinal", e.target.value)} /></Field>
            </div>

            <SectionLabel style={{ marginTop: "1rem" }}>BORROWER PROFILE</SectionLabel>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 1rem" }}>
              <Field label="ANNUAL INCOME ($)"><Input type="number" value={form.annual_inc} onChange={e => set("annual_inc", e.target.value)} /></Field>
              <Field label="DTI RATIO (%)"><Input type="number" step="0.1" value={form.dti} onChange={e => set("dti", e.target.value)} /></Field>
              <Field label="FICO SCORE"><Input type="number" value={form.fico_mid} onChange={e => set("fico_mid", e.target.value)} /></Field>
              <Field label="EMPLOYMENT (YRS)"><Input type="number" value={form.emp_length} onChange={e => set("emp_length", e.target.value)} /></Field>
              <Field label="HOME OWNERSHIP">
                <Select value={form.home_ownership} onChange={e => set("home_ownership", e.target.value)}>
                  <option value="RENT">Rent</option>
                  <option value="MORTGAGE">Mortgage</option>
                  <option value="OWN">Own</option>
                </Select>
              </Field>
              <Field label="VERIFICATION">
                <Select value={form.verification_status} onChange={e => set("verification_status", e.target.value)}>
                  <option value="Verified">Verified</option>
                  <option value="Source Verified">Source Verified</option>
                  <option value="Not Verified">Not Verified</option>
                </Select>
              </Field>
            </div>

            <SectionLabel style={{ marginTop: "1rem" }}>CREDIT HISTORY</SectionLabel>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0 1rem" }}>
              <Field label="OPEN ACCOUNTS"><Input type="number" value={form.open_acc} onChange={e => set("open_acc", e.target.value)} /></Field>
              <Field label="TOTAL ACCOUNTS"><Input type="number" value={form.total_acc} onChange={e => set("total_acc", e.target.value)} /></Field>
              <Field label="MORTGAGE ACC"><Input type="number" value={form.mort_acc} onChange={e => set("mort_acc", e.target.value)} /></Field>
              <Field label="REVOL BALANCE ($)"><Input type="number" value={form.revol_bal} onChange={e => set("revol_bal", e.target.value)} /></Field>
              <Field label="REVOL UTIL (%)"><Input type="number" step="0.1" value={form.revol_util} onChange={e => set("revol_util", e.target.value)} /></Field>
              <Field label="DELINQUENCIES"><Input type="number" value={form.delinq_2yrs} onChange={e => set("delinq_2yrs", e.target.value)} /></Field>
            </div>

            <Field label="LOAN PURPOSE">
              <Select value={form.purpose} onChange={e => set("purpose", e.target.value)}>
                {["debt_consolidation","credit_card","home_improvement","major_purchase","medical","small_business","vacation","wedding","moving","other"].map(p =>
                  <option key={p} value={p}>{p.replace(/_/g, " ")}</option>
                )}
              </Select>
            </Field>

            <Button onClick={submit} loading={loading} style={{ width: "100%", marginTop: "0.5rem" }}>
              RUN CREDIT ASSESSMENT →
            </Button>
            {error && <ErrorBox message={`Error: ${error}`} />}
          </Card>
        </div>

        {/* ── Results panel ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {result ? (
            <>
              <Card>
                <SectionLabel>RISK ASSESSMENT</SectionLabel>
                <div style={{ display: "flex", gap: "2rem", alignItems: "center", justifyContent: "center", padding: "0.5rem 0" }}>
                  <RiskGauge probability={result.default_probability} />
                  <div style={{ flex: 1 }}>
                    <CreditScoreBar score={result.credit_score} />
                    <div style={{ marginTop: "1rem", padding: "10px", background: "var(--surface-2)", borderRadius: "4px", border: "1px solid var(--border)", textAlign: "center" }}>
                      <div style={{ fontSize: "10px", color: "var(--muted)", marginBottom: "4px" }}>PREDICTION</div>
                      <div style={{
                        fontSize: "14px", fontWeight: 700, letterSpacing: "0.1em",
                        color: result.prediction === 1 ? "var(--danger)" : "var(--success)"
                      }}>
                        {result.prediction_label.toUpperCase()}
                      </div>
                    </div>
                  </div>
                </div>
              </Card>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.75rem" }}>
                <StatCard label="DEFAULT PROB" value={`${(result.default_probability * 100).toFixed(1)}%`} color={result.default_probability > 0.5 ? "var(--danger)" : "var(--success)"} />
                <StatCard label="CREDIT SCORE" value={result.credit_score} color="var(--primary)" />
                <StatCard label="MODEL AUC" value={result.model_auc} sub={result.model} color="var(--text-2)" />
              </div>

              <Card>
                <SectionLabel>SHAP FEATURE ATTRIBUTION</SectionLabel>
                <div style={{ fontSize: "10px", color: "var(--faint)", marginBottom: "12px" }}>
                  <span style={{ color: "var(--danger)" }}>■</span> increases default risk &nbsp;
                  <span style={{ color: "var(--success)" }}>■</span> decreases default risk
                </div>
                <SHAPFactors factors={result.top_factors} />
              </Card>
            </>
          ) : (
            <Card style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "400px", flexDirection: "column", gap: "1rem" }}>
              <div style={{ fontSize: "40px", opacity: 0.2 }}>⬡</div>
              <div style={{ fontSize: "11px", color: "var(--faint)", textAlign: "center" }}>
                Fill in the loan details and run<br />the credit assessment to see results
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
