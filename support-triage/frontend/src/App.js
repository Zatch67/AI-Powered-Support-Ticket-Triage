import React, { useState, useCallback } from "react";
import "./index.css";
import TicketForm from "./components/TicketForm";
import ResultPanel from "./components/ResultPanel";
import TicketList from "./components/TicketList";
import StatsBar from "./components/StatsBar";

export default function App() {
  const [latestTicket, setLatestTicket] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleResult = useCallback((ticket) => {
    setLatestTicket(ticket);
    setRefreshKey(k => k + 1);
  }, []);

  return (
    <div className="app">
      <header className="header">
        <div className="header-brand">
          <div className="header-logo">ST</div>
          <div>
            <div className="header-title">Support Triage</div>
            <div className="header-subtitle">AI-Powered Classification Engine</div>
          </div>
        </div>
        <div className="header-status">
          <span className="status-dot" aria-hidden="true" />
          System Operational
        </div>
      </header>

      <main className="main">
        {/* Left Panel: Submit + Result */}
        <div className="panel-left">
          <TicketForm onResult={handleResult} />

          <div>
            <div className="section-label">Analysis Result</div>
            <ResultPanel ticket={latestTicket} />
          </div>
        </div>

        {/* Right Panel: Stats + History */}
        <div className="panel-right">
          <div>
            <div className="section-label">Overview</div>
            <StatsBar refreshTrigger={refreshKey} />
          </div>

          <TicketList refreshTrigger={refreshKey} />
        </div>
      </main>
    </div>
  );
}
