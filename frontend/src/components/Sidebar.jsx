const NAV = [
  { id: "individual", label: "Loan Scoring",     icon: "◴" },
  { id: "corporate",  label: "Corporate Rating", icon: "◈" },
  { id: "portfolio",  label: "Portfolio Risk",   icon: "▦" },
  { id: "metrics",    label: "Model Metrics",    icon: "◎" },
]

export default function Sidebar({ activePage, setActivePage }) {
  return (
    <aside style={{
      width: "248px", minHeight: "100vh", background: "var(--surface)",
      borderRight: "1px solid var(--border)", display: "flex",
      flexDirection: "column", flexShrink: 0, position: "sticky", top: 0, height: "100vh",
    }}>
      <div style={{ padding: "1.6rem 1.4rem", borderBottom: "1px solid var(--border)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{
            width: "34px", height: "34px", borderRadius: "9px",
            background: "linear-gradient(135deg, var(--primary), #7c3aed)",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#fff", fontWeight: 800, fontSize: "16px", boxShadow: "var(--shadow-sm)",
          }}>C</div>
          <div>
            <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--heading)", letterSpacing: "-0.2px" }}>Credit Risk Engine</div>
            <div style={{ fontSize: "10px", color: "var(--muted)", letterSpacing: "0.04em" }}>ML · LightGBM · SHAP</div>
          </div>
        </div>
      </div>

      <nav style={{ padding: "1rem 0.8rem", flex: 1 }}>
        {NAV.map(item => {
          const active = activePage === item.id
          return (
            <button key={item.id} onClick={() => setActivePage(item.id)} style={{
              width: "100%", display: "flex", alignItems: "center", gap: "12px",
              padding: "11px 14px", marginBottom: "4px", borderRadius: "10px",
              border: "none", cursor: "pointer",
              background: active ? "var(--surface-active)" : "transparent",
              color: active ? "var(--primary)" : "var(--text-2)",
              fontSize: "13px", fontWeight: active ? 600 : 500, textAlign: "left",
            }}>
              <span style={{ fontSize: "16px", width: "18px", textAlign: "center" }}>{item.icon}</span>
              {item.label}
            </button>
          )
        })}
      </nav>

      <div style={{ padding: "1rem 1.4rem", borderTop: "1px solid var(--border)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ position: "relative", display: "inline-flex", width: "8px", height: "8px" }}>
            <span style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "var(--success)", opacity: 0.4 }} />
            <span style={{ position: "absolute", inset: "1.5px", borderRadius: "50%", background: "var(--success)" }} />
          </span>
          <span style={{ fontSize: "11px", color: "var(--text-2)", fontWeight: 500 }}>API Connected</span>
        </div>
        <div style={{ fontSize: "10px", color: "var(--faint)", marginTop: "4px", fontFamily: "var(--font-mono)" }}>localhost:8000</div>
      </div>
    </aside>
  )
}
