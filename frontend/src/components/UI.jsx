// ── Page header ─────────────────────────────────────────────────────────────
export function PageHeader({ title, subtitle }) {
  return (
    <div style={{ marginBottom: "2rem" }}>
      <div style={{ fontSize: "11px", color: "var(--primary)", letterSpacing: "0.14em", marginBottom: "8px", fontWeight: 600 }}>
        {subtitle}
      </div>
      <h1 style={{ fontSize: "30px", fontWeight: 800, color: "var(--heading)", margin: 0, letterSpacing: "-0.7px" }}>
        {title}
      </h1>
    </div>
  )
}

// ── Card ─────────────────────────────────────────────────────────────────────
export function Card({ children, style = {} }) {
  return (
    <div style={{
      background: "var(--surface)", border: "1px solid var(--border)",
      borderRadius: "var(--radius)", padding: "1.5rem", boxShadow: "var(--shadow-sm)", ...style
    }}>
      {children}
    </div>
  )
}

// ── Section label ─────────────────────────────────────────────────────────────
export function SectionLabel({ children, style = {} }) {
  return (
    <div style={{ fontSize: "11px", color: "var(--muted)", letterSpacing: "0.1em", marginBottom: "14px", fontWeight: 600, textTransform: "uppercase", ...style }}>
      {children}
    </div>
  )
}

// ── Form field ───────────────────────────────────────────────────────────────
export function Field({ label, children }) {
  return (
    <div style={{ marginBottom: "1rem" }}>
      <label style={{ display: "block", fontSize: "11px", color: "var(--text-2)", letterSpacing: "0.02em", marginBottom: "6px", fontWeight: 500 }}>
        {label}
      </label>
      {children}
    </div>
  )
}

// ── Input ────────────────────────────────────────────────────────────────────
export function Input({ ...props }) {
  return (
    <input {...props} style={{
      width: "100%", background: "var(--input-bg)", border: "1px solid var(--border-strong)",
      borderRadius: "var(--radius-sm)", padding: "9px 12px", color: "var(--heading)",
      fontFamily: "var(--font-mono)", fontSize: "13px",
      outline: "none", boxSizing: "border-box", transition: "border-color .15s, box-shadow .15s",
      ...props.style
    }} />
  )
}

// ── Select ───────────────────────────────────────────────────────────────────
export function Select({ children, ...props }) {
  return (
    <select {...props} style={{
      width: "100%", background: "var(--input-bg)", border: "1px solid var(--border-strong)",
      borderRadius: "var(--radius-sm)", padding: "9px 12px", color: "var(--heading)",
      fontFamily: "var(--font)", fontSize: "13px",
      outline: "none", boxSizing: "border-box", cursor: "pointer", transition: "border-color .15s, box-shadow .15s",
      ...props.style
    }}>
      {children}
    </select>
  )
}

// ── Button ───────────────────────────────────────────────────────────────────
export function Button({ children, loading, variant = "primary", ...props }) {
  const styles = {
    primary: { background: "linear-gradient(135deg, var(--primary), var(--primary-strong))", color: "#fff", border: "none", boxShadow: "0 2px 8px rgba(79,70,229,.28)" },
    secondary: { background: "var(--surface)", color: "var(--primary)", border: "1px solid var(--border-accent)" },
  }
  return (
    <button {...props} disabled={loading} style={{
      padding: "11px 22px", borderRadius: "10px", cursor: loading ? "not-allowed" : "pointer",
      fontFamily: "var(--font)", fontSize: "13px", fontWeight: 600, letterSpacing: "0.01em",
      opacity: loading ? 0.65 : 1,
      ...styles[variant], ...props.style
    }}>
      {loading ? "Processing…" : children}
    </button>
  )
}

// ── Stat card ────────────────────────────────────────────────────────────────
export function StatCard({ label, value, sub, color = "var(--heading)" }) {
  return (
    <div style={{
      background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)",
      padding: "1.05rem 1.15rem",
    }}>
      <div style={{ fontSize: "10px", color: "var(--muted)", letterSpacing: "0.08em", marginBottom: "8px", fontWeight: 600, textTransform: "uppercase" }}>{label}</div>
      <div style={{ fontSize: "23px", fontWeight: 700, color, letterSpacing: "-0.6px", fontFamily: "var(--font-mono)" }}>{value}</div>
      {sub && <div style={{ fontSize: "10px", color: "var(--faint)", marginTop: "5px" }}>{sub}</div>}
    </div>
  )
}

// ── Risk gauge ───────────────────────────────────────────────────────────────
export function RiskGauge({ probability }) {
  const pct  = Math.round(probability * 100)
  const color = pct >= 60 ? "var(--danger)" : pct >= 35 ? "var(--warning)" : "var(--success)"
  const label = pct >= 60 ? "HIGH RISK" : pct >= 35 ? "MODERATE" : "LOW RISK"

  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ position: "relative", display: "inline-block", width: "160px" }}>
        <svg width="160" height="90" viewBox="0 0 160 90">
          <path d="M 20 80 A 60 60 0 0 1 140 80" fill="none" stroke="var(--border)" strokeWidth="12" strokeLinecap="round" />
          <path d="M 20 80 A 60 60 0 0 1 140 80" fill="none" stroke={color}
            strokeWidth="12" strokeLinecap="round"
            strokeDasharray={`${probability * 188} 188`} />
          <text x="80" y="72" textAnchor="middle" fill={color} fontSize="24" fontWeight="700"
            fontFamily="var(--font-mono)">{pct}%</text>
        </svg>
      </div>
      <div style={{ fontSize: "11px", color, letterSpacing: "0.14em", marginTop: "4px", fontWeight: 700 }}>{label}</div>
      <div style={{ fontSize: "10px", color: "var(--muted)", marginTop: "3px", letterSpacing: "0.05em" }}>DEFAULT PROBABILITY</div>
    </div>
  )
}

// ── Credit score bar ─────────────────────────────────────────────────────────
export function CreditScoreBar({ score }) {
  const pct   = ((score - 300) / 550) * 100
  const color = score >= 750 ? "var(--success)" : score >= 700 ? "var(--primary)" : score >= 650 ? "var(--warning)" : score >= 600 ? "var(--orange)" : "var(--danger)"
  const band  = score >= 750 ? "EXCELLENT" : score >= 700 ? "GOOD" : score >= 650 ? "FAIR" : score >= 600 ? "POOR" : "VERY POOR"

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
        <span style={{ fontSize: "10px", color: "var(--muted)", fontWeight: 600, letterSpacing: "0.06em" }}>CREDIT SCORE</span>
        <span style={{ fontSize: "10px", color, letterSpacing: "0.08em", fontWeight: 700 }}>{band}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <span style={{ fontSize: "10px", color: "var(--faint)" }}>300</span>
        <div style={{ flex: 1, height: "8px", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: "5px", position: "relative", overflow: "hidden" }}>
          <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: "5px", transition: "width 0.6s ease" }} />
        </div>
        <span style={{ fontSize: "10px", color: "var(--faint)" }}>850</span>
      </div>
      <div style={{ textAlign: "center", marginTop: "8px" }}>
        <span style={{ fontSize: "30px", fontWeight: 700, color, letterSpacing: "-1px", fontFamily: "var(--font-mono)" }}>{score}</span>
      </div>
    </div>
  )
}

// ── SHAP factors list ────────────────────────────────────────────────────────
export function SHAPFactors({ factors }) {
  if (!factors?.length) return null
  const max = Math.max(...factors.map(f => Math.abs(f.shap_value)))

  return (
    <div>
      {factors.slice(0, 8).map((f, i) => {
        const pct   = (Math.abs(f.shap_value) / max) * 100
        const color = f.direction === "increases_risk" ? "var(--danger)" : "var(--success)"
        return (
          <div key={i} style={{ marginBottom: "12px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
              <span style={{ fontSize: "12px", color: "var(--text)", fontFamily: "var(--font-mono)" }}>{f.feature}</span>
              <span style={{ fontSize: "12px", color, fontWeight: 600, fontFamily: "var(--font-mono)" }}>
                {f.direction === "increases_risk" ? "+" : ""}{f.shap_value.toFixed(3)}
              </span>
            </div>
            <div style={{ height: "6px", background: "var(--surface-2)", borderRadius: "3px", overflow: "hidden" }}>
              <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: "3px", transition: "width 0.4s ease" }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Rating badge ─────────────────────────────────────────────────────────────
export function RatingBadge({ rating }) {
  const colors = {
    AAA: "#15803d", AA: "#16a34a", A: "#22c55e",
    BBB: "#4f46e5", BB: "#d97706", B: "#ea580c",
    CCC: "#dc2626", D: "#991b1b"
  }
  const color = colors[rating] || "var(--muted)"
  return (
    <div style={{
      display: "inline-flex", alignItems: "center", justifyContent: "center",
      width: "80px", height: "80px", borderRadius: "50%",
      border: `2.5px solid ${color}`, color, background: "var(--surface)",
      fontSize: "24px", fontWeight: 800, letterSpacing: "-0.5px",
      boxShadow: "var(--shadow-sm)", fontFamily: "var(--font-mono)"
    }}>
      {rating}
    </div>
  )
}

// ── Error box ────────────────────────────────────────────────────────────────
export function ErrorBox({ message }) {
  return (
    <div style={{
      background: "var(--danger-soft)", border: "1px solid #fca5a5", borderRadius: "var(--radius-sm)",
      padding: "10px 14px", fontSize: "12px", color: "#b91c1c", marginTop: "1rem"
    }}>
      {message}
    </div>
  )
}
