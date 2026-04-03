import React, { useState, useEffect } from "react";
import { fetchStats } from "../utils/api";

export default function StatsBar({ refreshTrigger }) {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetchStats()
      .then(d => setStats(d.stats))
      .catch(() => {});
  }, [refreshTrigger]);

  const p0 = stats?.byPriority?.find(x => x.priority === "P0")?.count ?? 0;
  const p1 = stats?.byPriority?.find(x => x.priority === "P1")?.count ?? 0;
  const urgent = stats?.byCategory?.filter(x => x.category === "Security")
    .reduce((a, b) => a + b.count, 0) ?? 0;

  return (
    <div className="stats-row" aria-label="Statistics">
      <div className="stat-card">
        <span className="stat-value">{stats?.total ?? "—"}</span>
        <span className="stat-label">Total Tickets</span>
      </div>
      <div className="stat-card">
        <span className="stat-value" style={{ color: "var(--p0)" }}>{p0}</span>
        <span className="stat-label">Critical (P0)</span>
      </div>
      <div className="stat-card">
        <span className="stat-value" style={{ color: "var(--p1)" }}>{p1}</span>
        <span className="stat-label">High (P1)</span>
      </div>
      <div className="stat-card">
        <span className="stat-value" style={{ color: "var(--cat-security)" }}>{urgent}</span>
        <span className="stat-label">Security</span>
      </div>
    </div>
  );
}
