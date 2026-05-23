import { useState } from "react"
import Sidebar from "./components/Sidebar"
import IndividualScoring from "./pages/IndividualScoring"
import CorporateRating from "./pages/CorporateRating"
import PortfolioDashboard from "./pages/PortfolioDashboard"
import ModelMetrics from "./pages/ModelMetrics"

export default function App() {
  const [activePage, setActivePage] = useState("individual")

  const pages = {
    individual: <IndividualScoring />,
    corporate:  <CorporateRating />,
    portfolio:  <PortfolioDashboard />,
    metrics:    <ModelMetrics />,
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#080c14", color: "#e2e8f0", fontFamily: "'IBM Plex Mono', monospace" }}>
      <Sidebar activePage={activePage} setActivePage={setActivePage} />
      <main style={{ flex: 1, overflowY: "auto", padding: "2rem" }}>
        {pages[activePage]}
      </main>
    </div>
  )
}
