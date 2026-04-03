import React, { useState, useEffect, useCallback } from "react";
import { fetchTickets } from "../utils/api";
import { priorityLabel, categoryClass, formatDate, truncate } from "../utils/format";

const CATEGORIES = ["", "Billing", "Technical", "Account", "Feature Request", "Security", "Other"];
const PRIORITIES = ["", "P0", "P1", "P2", "P3"];

export default function TicketList({ refreshTrigger }) {
  const [tickets, setTickets] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchTickets({ limit: 50, category: category || undefined, priority: priority || undefined });
      setTickets(data.tickets || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [category, priority, refreshTrigger]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="tickets-section">
      <div className="tickets-header">
        <div className="section-label" style={{ marginBottom: 0, flex: 1 }}>
          Recent Tickets
          <span style={{ color: "var(--accent)", fontFamily: "var(--mono)", fontSize: "0.65rem" }}>
            {total}
          </span>
        </div>
        <div className="tickets-controls">
          <select
            className="filter-select"
            value={category}
            onChange={e => setCategory(e.target.value)}
            aria-label="Filter by category"
          >
            {CATEGORIES.map(c => (
              <option key={c} value={c}>{c || "All Categories"}</option>
            ))}
          </select>
          <select
            className="filter-select"
            value={priority}
            onChange={e => setPriority(e.target.value)}
            aria-label="Filter by priority"
          >
            {PRIORITIES.map(p => (
              <option key={p} value={p}>{p || "All Priorities"}</option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="error-banner" role="alert">
          <span>⚠</span> {error}
        </div>
      )}

      <div className="tickets-table-wrap">
        <table className="tickets-table" aria-label="Ticket history">
          <thead>
            <tr>
              <th>#</th>
              <th>Message</th>
              <th>Category</th>
              <th>Priority</th>
              <th>Urgent</th>
              <th>Confidence</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr className="loading-row">
                <td colSpan={7}>
                  <span className="spinner" style={{ marginRight: 8 }} />
                  Loading tickets...
                </td>
              </tr>
            ) : tickets.length === 0 ? (
              <tr className="loading-row">
                <td colSpan={7}>No tickets found</td>
              </tr>
            ) : tickets.map((t, i) => (
              <tr key={t.id}>
                <td>
                  <span style={{ fontFamily: "var(--mono)", fontSize: "0.65rem", color: "var(--text-muted)" }}>
                    {t.id.slice(0, 6)}
                  </span>
                </td>
                <td className="ticket-message-cell" title={t.message}>
                  {truncate(t.message, 70)}
                </td>
                <td>
                  <span className={`badge ${categoryClass(t.category)}`} style={{ fontSize: "0.6rem" }}>
                    {t.category}
                  </span>
                </td>
                <td>
                  <span className={`badge badge-priority-${t.priority}`} style={{ fontSize: "0.6rem" }}>
                    {t.priority}
                  </span>
                </td>
                <td>
                  {t.isUrgent
                    ? <span style={{ color: "var(--red)", fontFamily: "var(--mono)", fontSize: "0.7rem" }}>⚡ Yes</span>
                    : <span style={{ color: "var(--text-muted)", fontFamily: "var(--mono)", fontSize: "0.7rem" }}>—</span>
                  }
                </td>
                <td>
                  <span style={{ fontFamily: "var(--mono)", fontSize: "0.72rem", color: "var(--accent)" }}>
                    {Math.round(t.confidence * 100)}%
                  </span>
                </td>
                <td className="ticket-time">{formatDate(t.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
