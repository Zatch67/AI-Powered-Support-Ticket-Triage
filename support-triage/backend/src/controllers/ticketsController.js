/**
 * Tickets Controller — HTTP layer only.
 * Delegates all logic to ticketService.
 */

const { body, query, param, validationResult } = require("express-validator");
const ticketService = require("../services/ticketService");

// ─── Validation Chains ────────────────────────────────────────────────────────

const validateAnalyze = [
  body("message")
    .isString().withMessage("message must be a string")
    .trim()
    .notEmpty().withMessage("message is required")
    .isLength({ min: 5, max: 5000 }).withMessage("message must be between 5 and 5000 characters")
];

const validateList = [
  query("limit").optional().isInt({ min: 1, max: 100 }).toInt(),
  query("offset").optional().isInt({ min: 0 }).toInt(),
  query("category").optional().isIn(["Billing", "Technical", "Account", "Feature Request", "Security", "Other"]),
  query("priority").optional().isIn(["P0", "P1", "P2", "P3"])
];

// ─── Handlers ─────────────────────────────────────────────────────────────────

async function analyzeTicket(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: "Validation failed", details: errors.array() });
  }

  try {
    const ticket = ticketService.createTicket(req.body.message.trim());
    res.status(201).json({ success: true, ticket });
  } catch (err) {
    console.error("analyzeTicket error:", err);
    res.status(500).json({ error: "Failed to analyze ticket", message: err.message });
  }
}

async function listTickets(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: "Validation failed", details: errors.array() });
  }

  try {
    const { limit = 50, offset = 0, category, priority } = req.query;
    const result = ticketService.getTickets({ limit, offset, category, priority });
    res.json({ success: true, ...result });
  } catch (err) {
    console.error("listTickets error:", err);
    res.status(500).json({ error: "Failed to fetch tickets", message: err.message });
  }
}

async function getTicket(req, res) {
  try {
    const ticket = ticketService.getTicket(req.params.id);
    res.json({ success: true, ticket });
  } catch (err) {
    if (err.message.startsWith("Ticket not found")) {
      return res.status(404).json({ error: err.message });
    }
    res.status(500).json({ error: "Failed to fetch ticket", message: err.message });
  }
}

async function getStats(req, res) {
  try {
    const stats = ticketService.getStats();
    res.json({ success: true, stats });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch stats", message: err.message });
  }
}

module.exports = {
  analyzeTicket,
  listTickets,
  getTicket,
  getStats,
  validateAnalyze,
  validateList
};
