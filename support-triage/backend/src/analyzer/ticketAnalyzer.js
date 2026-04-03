/**
 * Ticket Analyzer - Local NLP / heuristic classification engine.
 *
 * Architecture:
 *  1. Normalize text
 *  2. Score each category by keyword frequency + weight
 *  3. Detect urgency signals
 *  4. Apply priority rules (with custom security/refund escalation)
 *  5. Compute confidence from top-score spread
 */

const rules = require("../config/keywords");

// ─── Text Normalization ───────────────────────────────────────────────────────

function normalize(text) {
  return text.toLowerCase().replace(/[^\w\s]/g, " ").replace(/\s+/g, " ").trim();
}

// ─── Keyword Extraction ───────────────────────────────────────────────────────

function extractMatchedKeywords(text, categoryName) {
  const norm = normalize(text);
  const cat = rules.categories[categoryName];
  const matched = [];

  for (const kw of [...cat.primary, ...cat.secondary]) {
    if (norm.includes(kw)) matched.push(kw);
  }
  return [...new Set(matched)];
}

function extractAllKeywords(text) {
  const norm = normalize(text);
  const found = new Set();

  for (const cat of Object.values(rules.categories)) {
    for (const kw of [...cat.primary, ...cat.secondary]) {
      if (norm.includes(kw)) found.add(kw);
    }
  }
  // Also extract urgency keywords
  for (const kw of rules.urgencyKeywords) {
    if (norm.includes(kw)) found.add(kw);
  }
  return [...found];
}

// ─── Category Scoring ────────────────────────────────────────────────────────

function scoreCategories(text) {
  const norm = normalize(text);
  const scores = {};

  for (const [name, cat] of Object.entries(rules.categories)) {
    let score = 0;

    for (const kw of cat.primary) {
      // Count occurrences for repeated emphasis
      const matches = (norm.match(new RegExp(kw, "g")) || []).length;
      score += matches * 2 * cat.weight;
    }
    for (const kw of cat.secondary) {
      const matches = (norm.match(new RegExp(kw, "g")) || []).length;
      score += matches * 1 * cat.weight;
    }

    scores[name] = score;
  }

  return scores;
}

// ─── Urgency Detection ───────────────────────────────────────────────────────

function detectUrgency(text) {
  const norm = normalize(text);
  const signals = [];

  for (const kw of rules.urgencyKeywords) {
    if (norm.includes(kw)) signals.push(kw);
  }

  return {
    isUrgent: signals.length > 0,
    signals
  };
}

// ─── Priority Assignment ─────────────────────────────────────────────────────

function assignPriority(text, category, urgency) {
  const norm = normalize(text);

  // Custom rule: Security tickets always start at P0 if urgent or have strong signals
  if (
    rules.securityAutoEscalate &&
    category === "Security" &&
    (urgency.isUrgent || urgency.signals.length > 0)
  ) {
    return { priority: "P0", reason: "Security incident auto-escalated" };
  }

  // Check P0 signals
  for (const kw of rules.prioritySignals.P0.keywords) {
    if (norm.includes(kw)) {
      return { priority: "P0", reason: `Critical signal detected: "${kw}"` };
    }
  }

  // Security without urgency still gets P1
  if (rules.securityAutoEscalate && category === "Security") {
    return { priority: "P1", reason: "Security issue - elevated by default" };
  }

  // Check P1 signals (require urgency)
  if (urgency.isUrgent) {
    for (const kw of rules.prioritySignals.P1.keywords) {
      if (norm.includes(kw)) {
        return { priority: "P1", reason: `High-priority signal: "${kw}"` };
      }
    }
    // Urgent but no specific P1 keyword → still P1
    return { priority: "P1", reason: "Urgency keywords present" };
  }

  // Check P2 signals
  for (const kw of rules.prioritySignals.P2.keywords) {
    if (norm.includes(kw)) {
      return { priority: "P2", reason: `Medium-priority signal: "${kw}"` };
    }
  }

  // Custom rule: Billing refund escalation
  if (category === "Billing") {
    const norm2 = normalize(text);
    for (const kw of rules.refundEscalationKeywords) {
      if (norm2.includes(kw)) {
        return { priority: "P2", reason: `Delayed refund signal: "${kw}"` };
      }
    }
  }

  // Feature requests are always P3
  if (category === "Feature Request") {
    return { priority: "P3", reason: "Feature requests are low priority by default" };
  }

  return { priority: "P3", reason: "No elevated signals detected" };
}

// ─── Confidence Score ─────────────────────────────────────────────────────────

function computeConfidence(scores, winnerName) {
  const values = Object.values(scores);
  const total = values.reduce((a, b) => a + b, 0);

  if (total === 0) return 0.1; // Very low confidence, nothing matched

  const winnerScore = scores[winnerName];

  // Confidence = winner's share of total score, normalized to [0.1, 0.99]
  const rawConfidence = winnerScore / total;
  const confidence = Math.max(0.1, Math.min(0.99, rawConfidence));

  return parseFloat(confidence.toFixed(2));
}

// ─── Main Analyze Function ───────────────────────────────────────────────────

function analyzeTicket(message) {
  if (!message || message.trim().length === 0) {
    throw new Error("Message cannot be empty");
  }

  const scores = scoreCategories(message);
  const urgency = detectUrgency(message);

  // Pick best category
  const sortedCategories = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [topCategory, topScore] = sortedCategories[0];

  // If nothing matched at all, classify as Other
  const category = topScore === 0 ? "Other" : topCategory;
  const finalScores = topScore === 0 ? { ...scores, Other: 1 } : scores;

  const { priority, reason } = assignPriority(message, category, urgency);
  const confidence = topScore === 0 ? 0.1 : computeConfidence(finalScores, category);
  const keywords = extractAllKeywords(message);
  const categoryKeywords = topScore === 0 ? [] : extractMatchedKeywords(message, category);

  return {
    category,
    priority,
    isUrgent: urgency.isUrgent,
    urgencySignals: urgency.signals,
    keywords,
    categoryKeywords,
    confidence,
    priorityReason: reason,
    scores: Object.fromEntries(
      Object.entries(finalScores).map(([k, v]) => [k, parseFloat(v.toFixed(2))])
    )
  };
}

module.exports = { analyzeTicket, normalize, scoreCategories, detectUrgency, assignPriority, computeConfidence };
