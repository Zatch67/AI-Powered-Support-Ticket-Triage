/**
 * Config-driven keyword rules for ticket classification.
 * Each category has weighted keyword sets. Weights allow
 * nuanced scoring when multiple categories match.
 */

module.exports = {
  categories: {
    Billing: {
      weight: 1.0,
      primary: [
        "invoice", "payment", "charge", "charged", "billing", "bill",
        "refund", "subscription", "credit card", "debit", "overcharged",
        "price", "pricing", "cost", "fee", "transaction", "receipt",
        "renewal", "plan upgrade", "downgrade", "discount", "promo"
      ],
      secondary: ["money", "paid", "pay", "account balance", "statement"]
    },
    Technical: {
      weight: 1.0,
      primary: [
        "error", "bug", "crash", "broken", "not working", "failed", "failure",
        "down", "outage", "unavailable", "timeout", "loading", "slow",
        "500", "404", "exception", "traceback", "stack trace", "api",
        "integration", "install", "setup", "configuration", "config",
        "database", "server", "connection", "ssl", "certificate", "blank screen"
      ],
      secondary: ["doesn't work", "won't", "can't", "unable", "issue", "problem"]
    },
    Account: {
      weight: 1.0,
      primary: [
        "login", "logout", "password", "reset password", "forgot password",
        "locked out", "access", "permission", "two-factor", "2fa", "mfa",
        "email change", "username", "profile", "account settings",
        "sign in", "sign up", "register", "deactivate", "delete account",
        "authentication", "unauthorized", "forbidden", "session"
      ],
      secondary: ["account", "user", "credentials", "verify", "verification"]
    },
    "Feature Request": {
      weight: 0.9,
      primary: [
        "feature request", "feature", "add support", "would be great",
        "could you add", "suggestion", "suggest", "enhancement",
        "wish", "wishlist", "roadmap", "planned", "idea",
        "improve", "improvement", "new functionality", "capability",
        "request", "allow", "support for", "integrate with"
      ],
      secondary: ["would love", "nice to have", "consider adding", "possible to"]
    },
    Security: {
      weight: 1.2, // Custom rule: security gets a boost in weight
      primary: [
        "hacked", "hack", "breach", "data breach", "compromised",
        "phishing", "malware", "ransomware", "suspicious", "fraud",
        "stolen", "unauthorized access", "vulnerability", "exploit",
        "spam", "scam", "identity theft", "leaked", "exposed data",
        "ddos", "injection", "xss", "sql injection"
      ],
      secondary: ["security", "safe", "privacy", "threat", "attack"]
    }
  },

  urgencyKeywords: [
    "urgent", "urgently", "asap", "immediately", "critical", "emergency",
    "down", "outage", "broken", "not working", "can't access", "cannot access",
    "help", "please help", "losing data", "data loss", "production down",
    "revenue impact", "customers affected", "escalate", "priority",
    "time sensitive", "deadline", "blocking", "blocker"
  ],

  prioritySignals: {
    P0: {
      keywords: [
        "production down", "complete outage", "completely down", "system down",
        "totally down", "data loss", "data breach",
        "hacked", "compromised", "all users affected", "revenue loss",
        "emergency", "critical failure", "site down", "service down",
        "ransomware", "unauthorized access to all"
      ],
      urgencyRequired: false
    },
    P1: {
      keywords: [
        "many users", "multiple users", "team affected", "outage",
        "urgent", "asap", "blocking", "blocker", "escalate",
        "down", "broken", "can't work", "deadline today", "losing customers"
      ],
      urgencyRequired: true
    },
    P2: {
      keywords: [
        "sometimes", "intermittent", "slow", "degraded", "impact",
        "workaround", "workarounds", "when will", "eta", "timeline"
      ],
      urgencyRequired: false
    }
  },

  // Custom rule: security tickets with any urgency signals auto-elevate to P0
  securityAutoEscalate: true,

  // Custom rule: refund requests older than context "30 days" get flagged
  refundEscalationKeywords: ["30 days", "month ago", "months ago", "never received", "still waiting"]
};
