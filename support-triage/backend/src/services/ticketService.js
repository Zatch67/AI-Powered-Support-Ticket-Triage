/**
 * Ticket Service — orchestrates analysis and persistence.
 * Controllers stay thin; business logic lives here.
 */

const { analyzeTicket } = require("../analyzer/ticketAnalyzer");
const db = require("./database");

function createTicket(message) {
  // Analyze
  const analysis = analyzeTicket(message);

  // Persist
  const ticket = db.insertTicket({
    message,
    ...analysis
  });

  return ticket;
}

function getTickets(options = {}) {
  return db.listTickets(options);
}

function getTicket(id) {
  const ticket = db.getTicketById(id);
  if (!ticket) throw new Error(`Ticket not found: ${id}`);
  return ticket;
}

function getStats() {
  return db.getStats();
}

module.exports = { createTicket, getTickets, getTicket, getStats };
