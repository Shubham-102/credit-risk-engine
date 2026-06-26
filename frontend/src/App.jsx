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
    <div style={{ display: "flex", minHeight: "100vh", color: "var(--text)" }}>
      <Sidebar activePage={activePage} setActivePage={setActivePage} />
      <main style={{ flex: 1, overflowY: "auto", height: "100vh" }}>
        <div style={{ maxWidth: "1240px", margin: "0 auto", padding: "2.5rem 2.5rem 4rem" }}>
          {pages[activePage]}
        </div>
      </main>
    </div>
  )
}
