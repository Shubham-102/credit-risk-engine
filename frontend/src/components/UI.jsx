// ── Page header ─────────────────────────────────────────────────────────────
export function PageHeader({ title, subtitle }) {
  return (
    <div style={{ marginBottom: "2rem" }}>
      <div style={{ fontSize: "10px", color: "#3b82f6", letterSpacing: "0.2em", marginBottom: "6px" }}>
        {subtitle}
      </div>
      <h1 style={{ fontSize: "24px", fontWeight: 700, color: "#f1f5f9", margin: 0, letterSpacing: "-0.5px" }}>
        {title}
      </h1>
    </div>
  )
}

// ── Card ─────────────────────────────────────────────────────────────────────
export function Card({ children, style = {} }) {
  return (
    <div style={{
      background: "#0b1120", border: "1px solid #1e2d45",
      borderRadius: "8px", padding: "1.25rem", ...style
    }}>
      {children}
    </div>
  )
}

// ── Section label ─────────────────────────────────────────────────────────────
export function SectionLabel({ children }) {
  return (
    <div style={{ fontSize: "10px", color: "#3b82f6", letterSpacing: "0.15em", marginBottom: "12px" }}>
      {children}
    </div>
  )
}

// ── Form field ───────────────────────────────────────────────────────────────
export function Field({ label, children }) {
  return (
    <div style={{ marginBottom: "1rem" }}>
      <label style={{ display: "block", fontSize: "10px", color: "#64748b", letterSpacing: "0.1em", marginBottom: "6px" }}>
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
      width: "100%", background: "#0f1a2e", border: "1px solid #1e2d45",
      borderRadius: "4px", padding: "8px 10px", color: "#e2e8f0",
      fontFamily: "'IBM Plex Mono', monospace", fontSize: "12px",
      outline: "none", boxSizing: "border-box",
      ...props.style
    }} />
  )
}

// ── Select ───────────────────────────────────────────────────────────────────
export function Select({ children, ...props }) {
  return (
    <select {...props} style={{
      width: "100%", background: "#0f1a2e", border: "1px solid #1e2d45",
      borderRadius: "4px", padding: "8px 10px", color: "#e2e8f0",
      fontFamily: "'IBM Plex Mono', monospace", fontSize: "12px",
      outline: "none", boxSizing: "border-box",
      ...props.style
    }}>
      {children}
    </select>
  )
}

// ── Button ───────────────────────────────────────────────────────────────────
export function Button({ children, loading, variant = "primary", ...props }) {
  const styles = {
    primary: { background: "#1d4ed8", color: "#fff", border: "none" },
    secondary: { background: "transparent", color: "#3b82f6", border: "1px solid #1e3a5f" },
  }
  return (
    <button {...props} style={{
      padding: "10px 20px", borderRadius: "4px", cursor: loading ? "not-allowed" : "pointer",
      fontFamily: "'IBM Plex Mono', monospace", fontSize: "12px", letterSpacing: "0.05em",
      opacity: loading ? 0.6 : 1, transition: "all 0.15s",
      ...styles[variant], ...props.style
    }}>
      {loading ? "PROCESSING..." : children}
    </button>
  )
}

// ── Stat card ────────────────────────────────────────────────────────────────
export function StatCard({ label, value, sub, color = "#e2e8f0" }) {
  return (
    <div style={{
      background: "#080c14", border: "1px solid #1e2d45", borderRadius: "6px",
      padding: "1rem",
    }}>
      <div style={{ fontSize: "10px", color: "#475569", letterSpacing: "0.1em", marginBottom: "6px" }}>{label}</div>
      <div style={{ fontSize: "22px", fontWeight: 700, color, letterSpacing: "-0.5px" }}>{value}</div>
      {sub && <div style={{ fontSize: "10px", color: "#334155", marginTop: "4px" }}>{sub}</div>}
    </div>
  )
}

// ── Risk gauge ───────────────────────────────────────────────────────────────
export function RiskGauge({ probability }) {
  const pct  = Math.round(probability * 100)
  const color = pct >= 60 ? "#ef4444" : pct >= 35 ? "#f59e0b" : "#22c55e"
  const label = pct >= 60 ? "HIGH RISK" : pct >= 35 ? "MODERATE" : "LOW RISK"

  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ position: "relative", display: "inline-block", width: "160px" }}>
        <svg width="160" height="90" viewBox="0 0 160 90">
          <path d="M 20 80 A 60 60 0 0 1 140 80" fill="none" stroke="#1e2d45" strokeWidth="12" strokeLinecap="round" />
          <path d="M 20 80 A 60 60 0 0 1 140 80" fill="none" stroke={color}
            strokeWidth="12" strokeLinecap="round"
            strokeDasharray={`${probability * 188} 188`} />
          <text x="80" y="72" textAnchor="middle" fill={color} fontSize="22" fontWeight="700"
            fontFamily="'IBM Plex Mono', monospace">{pct}%</text>
        </svg>
      </div>
      <div style={{ fontSize: "11px", color, letterSpacing: "0.15em", marginTop: "4px" }}>{label}</div>
      <div style={{ fontSize: "10px", color: "#475569", marginTop: "2px" }}>DEFAULT PROBABILITY</div>
    </div>
  )
}

// ── Credit score bar ─────────────────────────────────────────────────────────
export function CreditScoreBar({ score }) {
  const pct   = ((score - 300) / 550) * 100
  const color = score >= 750 ? "#22c55e" : score >= 700 ? "#3b82f6" : score >= 650 ? "#f59e0b" : score >= 600 ? "#f97316" : "#ef4444"
  const band  = score >= 750 ? "EXCELLENT" : score >= 700 ? "GOOD" : score >= 650 ? "FAIR" : score >= 600 ? "POOR" : "VERY POOR"

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
        <span style={{ fontSize: "10px", color: "#475569" }}>CREDIT SCORE</span>
        <span style={{ fontSize: "10px", color, letterSpacing: "0.1em" }}>{band}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <span style={{ fontSize: "10px", color: "#334155" }}>300</span>
        <div style={{ flex: 1, height: "6px", background: "#1e2d45", borderRadius: "3px", position: "relative" }}>
          <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: "3px", transition: "width 0.6s ease" }} />
        </div>
        <span style={{ fontSize: "10px", color: "#334155" }}>850</span>
      </div>
      <div style={{ textAlign: "center", marginTop: "8px" }}>
        <span style={{ fontSize: "28px", fontWeight: 700, color, letterSpacing: "-1px" }}>{score}</span>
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
        const color = f.direction === "increases_risk" ? "#ef4444" : "#22c55e"
        return (
          <div key={i} style={{ marginBottom: "10px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "3px" }}>
              <span style={{ fontSize: "11px", color: "#94a3b8" }}>{f.feature}</span>
              <span style={{ fontSize: "11px", color, fontWeight: 600 }}>
                {f.direction === "increases_risk" ? "+" : ""}{f.shap_value.toFixed(3)}
              </span>
            </div>
            <div style={{ height: "4px", background: "#1e2d45", borderRadius: "2px" }}>
              <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: "2px", transition: "width 0.4s ease" }} />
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
    AAA: "#22c55e", AA: "#4ade80", A: "#86efac",
    BBB: "#3b82f6", BB: "#f59e0b", B: "#f97316",
    CCC: "#ef4444", D: "#991b1b"
  }
  const color = colors[rating] || "#94a3b8"
  return (
    <div style={{
      display: "inline-flex", alignItems: "center", justifyContent: "center",
      width: "72px", height: "72px", borderRadius: "50%",
      border: `2px solid ${color}`, color,
      fontSize: "22px", fontWeight: 700, letterSpacing: "-0.5px"
    }}>
      {rating}
    </div>
  )
}

// ── Error box ────────────────────────────────────────────────────────────────
export function ErrorBox({ message }) {
  return (
    <div style={{
      background: "#1c0a0a", border: "1px solid #7f1d1d", borderRadius: "4px",
      padding: "10px 14px", fontSize: "11px", color: "#fca5a5", marginTop: "1rem"
    }}>
      {message}
    </div>
  )
}
