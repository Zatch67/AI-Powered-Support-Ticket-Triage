import React, { useState } from "react";
import { analyzeTicket } from "../utils/api";

const MAX_CHARS = 5000;
const MIN_CHARS = 5;

const PLACEHOLDERS = [
  "I was charged twice on my invoice this month. The duplicate transaction ID is TXN-88291. Please refund immediately.",
  "Our production server is completely down. All 500 users are affected. This is an emergency!",
  "I forgot my password and the reset email isn't arriving. I've checked spam. Locked out for 2 hours.",
  "I think my account was hacked — I see logins from an IP I don't recognize. Urgent!",
  "It would be great if you could add a dark mode to the dashboard."
];

export default function TicketForm({ onResult }) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [placeholder] = useState(() => PLACEHOLDERS[Math.floor(Math.random() * PLACEHOLDERS.length)]);

  const charCount = message.length;
  const isValid = charCount >= MIN_CHARS && charCount <= MAX_CHARS;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isValid || loading) return;
    setLoading(true);
    setError(null);
    try {
      const data = await analyzeTicket(message);
      onResult(data.ticket);
      setMessage("");
    } catch (err) {
      setError(err.message || "Failed to analyze ticket. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ticket-form">
      <div className="section-label">Submit Ticket</div>

      <textarea
        className="ticket-textarea"
        value={message}
        onChange={e => setMessage(e.target.value)}
        placeholder={placeholder}
        disabled={loading}
        rows={7}
        maxLength={MAX_CHARS}
        aria-label="Support ticket message"
      />

      <div className="char-count" style={charCount > MAX_CHARS * 0.9 ? { color: "var(--orange)" } : {}}>
        {charCount} / {MAX_CHARS}
      </div>

      {error && (
        <div className="error-banner" role="alert">
          <span>⚠</span> {error}
        </div>
      )}

      <button
        className={`btn-submit${loading ? " loading" : ""}`}
        onClick={handleSubmit}
        disabled={!isValid || loading}
        aria-busy={loading}
      >
        {loading ? (
          <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
            <span className="spinner" />
            Analyzing...
          </span>
        ) : "→ Analyze Ticket"}
      </button>
    </div>
  );
}
