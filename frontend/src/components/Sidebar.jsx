const NAV = [
  { id: "individual", label: "Loan Scoring",     icon: "⬡" },
  { id: "corporate",  label: "Corporate Rating", icon: "◈" },
  { id: "portfolio",  label: "Portfolio Risk",   icon: "◫" },
  { id: "metrics",    label: "Model Metrics",    icon: "◉" },
]

export default function Sidebar({ activePage, setActivePage }) {
  return (
    <aside style={{
      width: "220px", minHeight: "100vh", background: "#0b1120",
      borderRight: "1px solid #1e2d45", display: "flex",
      flexDirection: "column", flexShrink: 0,
    }}>
      <div style={{ padding: "1.5rem 1.25rem", borderBottom: "1px solid #1e2d45" }}>
        <div style={{ fontSize: "10px", color: "#3b82f6", letterSpacing: "0.2em", marginBottom: "4px" }}>CREDIT RISK ENGINE</div>
        <div style={{ fontSize: "18px", fontWeight: 700, color: "#f1f5f9", letterSpacing: "-0.5px" }}>v1.0</div>
        <div style={{ fontSize: "10px", color: "#475569", marginTop: "4px" }}>ML · LightGBM · SHAP</div>
      </div>

      <nav style={{ padding: "1rem 0", flex: 1 }}>
        {NAV.map(item => {
          const active = activePage === item.id
          return (
            <button key={item.id} onClick={() => setActivePage(item.id)} style={{
              width: "100%", display: "flex", alignItems: "center", gap: "10px",
              padding: "10px 1.25rem", border: "none", cursor: "pointer",
              background: active ? "#0f1f38" : "transparent",
              color: active ? "#3b82f6" : "#64748b",
              borderLeft: active ? "2px solid #3b82f6" : "2px solid transparent",
              fontSize: "12px", letterSpacing: "0.05em", textAlign: "left",
              transition: "all 0.15s",
            }}>
              <span style={{ fontSize: "16px" }}>{item.icon}</span>
              {item.label}
            </button>
          )
        })}
      </nav>

      <div style={{ padding: "1rem 1.25rem", borderTop: "1px solid #1e2d45" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#22c55e" }} />
          <span style={{ fontSize: "10px", color: "#475569" }}>API CONNECTED</span>
        </div>
        <div style={{ fontSize: "10px", color: "#334155", marginTop: "4px" }}>localhost:8000</div>
      </div>
    </aside>
  )
}
