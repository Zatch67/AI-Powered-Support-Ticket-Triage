import React from "react";
import { priorityLabel, categoryClass, truncate } from "../utils/format";

function ConfidenceBar({ value }) {
  const pct = Math.round(value * 100);
  return (
    <div className="confidence-bar-wrap">
      <div className="confidence-bar-track">
        <div
          className="confidence-bar-fill"
          style={{ width: `${pct}%` }}
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
      <span className="confidence-value">{pct}%</span>
    </div>
  );
}

export default function ResultPanel({ ticket }) {
  if (!ticket) {
    return (
      <div className="result-panel empty" aria-label="No analysis yet">
        <div className="result-empty-state">
          <div style={{ fontSize: "1.8rem", marginBottom: 8, opacity: 0.3 }}>◈</div>
          Submit a ticket<br />to see analysis
        </div>
      </div>
    );
  }

  const catClass = categoryClass(ticket.category);
  const catKey = ticket.category.replace(/\s+/g, "-");

  return (
    <div className="result-panel" role="region" aria-label="Analysis result">
      <div className="result-header">
        <div className="result-header-left">
          <span className={`badge ${catClass}`}>{ticket.category}</span>
          <span className={`badge badge-priority-${ticket.priority}`}>
            {priorityLabel(ticket.priority)}
          </span>
          {ticket.isUrgent && (
            <span className="badge badge-urgent">⚡ Urgent</span>
          )}
        </div>
        <span className="result-meta mono">#{ticket.id?.slice(0, 8)}</span>
      </div>

      <div className="result-body">
        {/* Message preview */}
        <div className="result-item result-full-width">
          <span className="result-item-label">Message</span>
          <p className="result-message-preview">{truncate(ticket.message, 200)}</p>
        </div>

        {/* Confidence */}
        <div className="result-item">
          <span className="result-item-label">Confidence</span>
          <ConfidenceBar value={ticket.confidence} />
        </div>

        {/* Priority Reason */}
        <div className="result-item">
          <span className="result-item-label">Priority Reason</span>
          <span style={{ fontSize: "0.78rem", color: "var(--text-dim)" }}>
            {ticket.priorityReason || "—"}
          </span>
        </div>

        {/* Keywords */}
        {ticket.keywords?.length > 0 && (
          <div className="result-item result-full-width">
            <span className="result-item-label">Detected Keywords</span>
            <div className="keywords-wrap">
              {ticket.keywords.map(kw => (
                <span key={kw} className="keyword-chip">{kw}</span>
              ))}
            </div>
          </div>
        )}

        {/* Urgency signals */}
        {ticket.urgencySignals?.length > 0 && (
          <div className="result-item result-full-width">
            <span className="result-item-label">Urgency Signals</span>
            <div className="urgency-signals">
              {ticket.urgencySignals.map(s => (
                <span key={s} className="urgency-chip">⚡ {s}</span>
              ))}
            </div>
          </div>
        )}

        {/* Category scores */}
        {ticket.scores && (
          <div className="result-item result-full-width">
            <span className="result-item-label">Category Scores</span>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}>
              {Object.entries(ticket.scores)
                .sort((a, b) => b[1] - a[1])
                .map(([cat, score]) => {
                  const max = Math.max(...Object.values(ticket.scores));
                  const pct = max > 0 ? Math.round((score / max) * 100) : 0;
                  const cls = categoryClass(cat);
                  return (
                    <div key={cat} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontFamily: "var(--mono)", fontSize: "0.65rem", width: 100, color: "var(--text-dim)", flexShrink: 0 }}>{cat}</span>
                      <div style={{ flex: 1, height: 3, background: "var(--border)", borderRadius: 2, overflow: "hidden" }}>
                        <div style={{ width: `${pct}%`, height: "100%", background: cat === ticket.category ? "var(--accent)" : "var(--border-bright)", transition: "width 0.5s" }} />
                      </div>
                      <span style={{ fontFamily: "var(--mono)", fontSize: "0.65rem", color: "var(--text-muted)", width: 30, textAlign: "right" }}>{score}</span>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
