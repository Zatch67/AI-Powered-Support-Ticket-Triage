/**
 * Database service — SQLite via better-sqlite3 (synchronous, no connection pool needed).
 * Schema is created on startup; path is configurable via DB_PATH env var.
 */

const Database = require("better-sqlite3");
const path = require("path");
const { v4: uuidv4 } = require("uuid");

const DB_PATH = process.env.DB_PATH || path.join(__dirname, "../../data/tickets.db");

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma("journal_mode = WAL"); // Better concurrent read performance
    db.pragma("foreign_keys = ON");
    initSchema(db);
  }
  return db;
}

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tickets (
      id          TEXT PRIMARY KEY,
      message     TEXT NOT NULL,
      category    TEXT NOT NULL,
      priority    TEXT NOT NULL,
      is_urgent   INTEGER NOT NULL DEFAULT 0,
      confidence  REAL NOT NULL,
      keywords    TEXT NOT NULL DEFAULT '[]',
      urgency_signals TEXT NOT NULL DEFAULT '[]',
      priority_reason TEXT,
      scores      TEXT NOT NULL DEFAULT '{}',
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_tickets_created_at ON tickets(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_tickets_category ON tickets(category);
    CREATE INDEX IF NOT EXISTS idx_tickets_priority ON tickets(priority);
  `);
}

// ─── Repository Methods ───────────────────────────────────────────────────────

function insertTicket(ticketData) {
  const db = getDb();
  const id = uuidv4();

  const stmt = db.prepare(`
    INSERT INTO tickets (id, message, category, priority, is_urgent, confidence, keywords, urgency_signals, priority_reason, scores, created_at)
    VALUES (@id, @message, @category, @priority, @isUrgent, @confidence, @keywords, @urgencySignals, @priorityReason, @scores, datetime('now'))
  `);

  stmt.run({
    id,
    message: ticketData.message,
    category: ticketData.category,
    priority: ticketData.priority,
    isUrgent: ticketData.isUrgent ? 1 : 0,
    confidence: ticketData.confidence,
    keywords: JSON.stringify(ticketData.keywords || []),
    urgencySignals: JSON.stringify(ticketData.urgencySignals || []),
    priorityReason: ticketData.priorityReason || null,
    scores: JSON.stringify(ticketData.scores || {})
  });

  return getTicketById(id);
}

function getTicketById(id) {
  const db = getDb();
  const row = db.prepare("SELECT * FROM tickets WHERE id = ?").get(id);
  return row ? deserialize(row) : null;
}

function listTickets({ limit = 50, offset = 0, category, priority } = {}) {
  const db = getDb();

  let query = "SELECT * FROM tickets";
  const params = [];
  const conditions = [];

  if (category) { conditions.push("category = ?"); params.push(category); }
  if (priority) { conditions.push("priority = ?"); params.push(priority); }
  if (conditions.length) query += " WHERE " + conditions.join(" AND ");

  query += " ORDER BY created_at DESC LIMIT ? OFFSET ?";
  params.push(limit, offset);

  const rows = db.prepare(query).all(...params);
  const total = db.prepare("SELECT COUNT(*) as count FROM tickets").get().count;

  return { tickets: rows.map(deserialize), total };
}

function getStats() {
  const db = getDb();

  const byCategory = db.prepare(
    "SELECT category, COUNT(*) as count FROM tickets GROUP BY category ORDER BY count DESC"
  ).all();

  const byPriority = db.prepare(
    "SELECT priority, COUNT(*) as count FROM tickets GROUP BY priority ORDER BY priority ASC"
  ).all();

  const total = db.prepare("SELECT COUNT(*) as count FROM tickets").get().count;

  return { total, byCategory, byPriority };
}

function deserialize(row) {
  return {
    id: row.id,
    message: row.message,
    category: row.category,
    priority: row.priority,
    isUrgent: row.is_urgent === 1,
    confidence: row.confidence,
    keywords: JSON.parse(row.keywords),
    urgencySignals: JSON.parse(row.urgency_signals),
    priorityReason: row.priority_reason,
    scores: JSON.parse(row.scores),
    createdAt: row.created_at
  };
}

// Close DB on process exit
process.on("exit", () => { if (db) db.close(); });

module.exports = { insertTicket, getTicketById, listTickets, getStats };
