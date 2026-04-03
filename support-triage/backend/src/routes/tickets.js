const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/ticketsController");

// POST /tickets/analyze  — analyze + persist a new ticket
router.post("/analyze", ctrl.validateAnalyze, ctrl.analyzeTicket);

// GET  /tickets          — list recent tickets
router.get("/", ctrl.validateList, ctrl.listTickets);

// GET  /tickets/stats    — aggregate statistics
router.get("/stats", ctrl.getStats);

// GET  /tickets/:id      — single ticket
router.get("/:id", ctrl.getTicket);

module.exports = router;
