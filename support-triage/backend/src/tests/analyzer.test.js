const {
  analyzeTicket,
  normalize,
  scoreCategories,
  detectUrgency,
  assignPriority,
  computeConfidence
} = require("../../analyzer/ticketAnalyzer");

// ─── normalize ────────────────────────────────────────────────────────────────

describe("normalize()", () => {
  it("lowercases text", () => {
    expect(normalize("HELLO WORLD")).toBe("hello world");
  });

  it("strips punctuation", () => {
    expect(normalize("Hello, World! It's broken.")).toMatch(/hello world it s broken/);
  });

  it("collapses whitespace", () => {
    expect(normalize("hello   world")).toBe("hello world");
  });
});

// ─── scoreCategories ─────────────────────────────────────────────────────────

describe("scoreCategories()", () => {
  it("scores Billing higher for billing-related text", () => {
    const scores = scoreCategories("My invoice is wrong and I was overcharged");
    expect(scores["Billing"]).toBeGreaterThan(scores["Technical"]);
    expect(scores["Billing"]).toBeGreaterThan(scores["Account"]);
  });

  it("scores Technical higher for error-related text", () => {
    const scores = scoreCategories("Getting a 500 error on the api, server is down");
    expect(scores["Technical"]).toBeGreaterThan(scores["Billing"]);
  });

  it("scores Account higher for password text", () => {
    const scores = scoreCategories("I forgot my password and got locked out");
    expect(scores["Account"]).toBeGreaterThan(scores["Billing"]);
  });

  it("returns zero scores for empty-ish text", () => {
    const scores = scoreCategories("hello");
    const total = Object.values(scores).reduce((a, b) => a + b, 0);
    expect(total).toBe(0);
  });

  it("gives Security higher weight factor for breach text", () => {
    const scores = scoreCategories("I think my account was hacked and there is a breach");
    expect(scores["Security"]).toBeGreaterThan(0);
  });
});

// ─── detectUrgency ────────────────────────────────────────────────────────────

describe("detectUrgency()", () => {
  it("detects 'urgent' keyword", () => {
    const result = detectUrgency("This is urgent please help");
    expect(result.isUrgent).toBe(true);
    expect(result.signals).toContain("urgent");
  });

  it("detects 'asap' keyword", () => {
    const result = detectUrgency("Need this fixed ASAP");
    expect(result.isUrgent).toBe(true);
  });

  it("detects 'down' keyword", () => {
    const result = detectUrgency("System is down");
    expect(result.isUrgent).toBe(true);
    expect(result.signals).toContain("down");
  });

  it("returns false when no urgency keywords", () => {
    const result = detectUrgency("I would like to request a new feature");
    expect(result.isUrgent).toBe(false);
    expect(result.signals).toHaveLength(0);
  });

  it("captures multiple urgency signals", () => {
    const result = detectUrgency("Urgent emergency, system down, please help!");
    expect(result.signals.length).toBeGreaterThan(1);
  });
});

// ─── assignPriority ───────────────────────────────────────────────────────────

describe("assignPriority()", () => {
  it("assigns P0 for production down", () => {
    const urgency = { isUrgent: true, signals: ["down"] };
    const result = assignPriority("production down and data loss", "Technical", urgency);
    expect(result.priority).toBe("P0");
  });

  it("assigns P0 for data breach", () => {
    const urgency = { isUrgent: false, signals: [] };
    const result = assignPriority("we have a data breach", "Security", urgency);
    expect(result.priority).toBe("P0");
  });

  it("auto-escalates Security with urgency to P0 (custom rule)", () => {
    const urgency = { isUrgent: true, signals: ["urgent"] };
    const result = assignPriority("my account was hacked urgent", "Security", urgency);
    expect(result.priority).toBe("P0");
    expect(result.reason).toMatch(/auto-escalated/i);
  });

  it("assigns Security P1 without urgency (custom rule)", () => {
    const urgency = { isUrgent: false, signals: [] };
    const result = assignPriority("I think there's a vulnerability", "Security", urgency);
    expect(result.priority).toBe("P1");
  });

  it("assigns P1 for urgent ticket", () => {
    const urgency = { isUrgent: true, signals: ["urgent", "blocking"] };
    const result = assignPriority("This is urgent and blocking our team", "Technical", urgency);
    expect(result.priority).toBe("P1");
  });

  it("assigns P3 for feature requests", () => {
    const urgency = { isUrgent: false, signals: [] };
    const result = assignPriority("It would be great to add dark mode", "Feature Request", urgency);
    expect(result.priority).toBe("P3");
  });

  it("assigns P3 for low-signal tickets", () => {
    const urgency = { isUrgent: false, signals: [] };
    const result = assignPriority("I have a general question", "Other", urgency);
    expect(result.priority).toBe("P3");
  });
});

// ─── computeConfidence ───────────────────────────────────────────────────────

describe("computeConfidence()", () => {
  it("returns high confidence when winner dominates", () => {
    const scores = { Billing: 10, Technical: 1, Account: 1, "Feature Request": 0, Security: 0 };
    const conf = computeConfidence(scores, "Billing");
    expect(conf).toBeGreaterThan(0.7);
  });

  it("returns lower confidence when scores are spread", () => {
    const scores = { Billing: 4, Technical: 3, Account: 3, "Feature Request": 2, Security: 2 };
    const conf = computeConfidence(scores, "Billing");
    expect(conf).toBeLessThan(0.5);
  });

  it("returns minimum 0.1 when total is 0", () => {
    const scores = { Billing: 0, Technical: 0, Account: 0, "Feature Request": 0, Security: 0 };
    const conf = computeConfidence(scores, "Billing");
    expect(conf).toBe(0.1);
  });

  it("never exceeds 0.99", () => {
    const scores = { Billing: 100, Technical: 0, Account: 0, "Feature Request": 0, Security: 0 };
    const conf = computeConfidence(scores, "Billing");
    expect(conf).toBeLessThanOrEqual(0.99);
  });
});

// ─── analyzeTicket (integration) ─────────────────────────────────────────────

describe("analyzeTicket()", () => {
  it("classifies billing ticket correctly", () => {
    const result = analyzeTicket("I was charged twice on my credit card. Please refund me.");
    expect(result.category).toBe("Billing");
    expect(["P0", "P1", "P2", "P3"]).toContain(result.priority);
    expect(result.confidence).toBeGreaterThan(0);
    expect(result.keywords.length).toBeGreaterThan(0);
  });

  it("classifies technical ticket correctly", () => {
    const result = analyzeTicket("Getting a 500 error on login, server seems down");
    expect(result.category).toBe("Technical");
  });

  it("classifies account ticket correctly", () => {
    const result = analyzeTicket("I forgot my password and I'm locked out of my account");
    expect(result.category).toBe("Account");
  });

  it("classifies feature request correctly", () => {
    const result = analyzeTicket("It would be great if you could add dark mode to the dashboard");
    expect(result.category).toBe("Feature Request");
    expect(result.priority).toBe("P3");
  });

  it("falls back to Other for unrecognized text", () => {
    const result = analyzeTicket("Just wanted to say hi and thanks");
    expect(result.category).toBe("Other");
    expect(result.confidence).toBe(0.1);
  });

  it("detects urgency in message", () => {
    const result = analyzeTicket("URGENT: our system is completely down, we need help asap");
    expect(result.isUrgent).toBe(true);
    expect(result.priority).toBe("P0");
  });

  it("throws on empty message", () => {
    expect(() => analyzeTicket("")).toThrow();
    expect(() => analyzeTicket("   ")).toThrow();
  });

  it("custom rule: security ticket auto-escalates to P0 when urgent", () => {
    const result = analyzeTicket("URGENT: I think my account was hacked and someone accessed it!");
    expect(result.category).toBe("Security");
    expect(result.priority).toBe("P0");
  });

  it("returns all required fields", () => {
    const result = analyzeTicket("My invoice is incorrect");
    expect(result).toHaveProperty("category");
    expect(result).toHaveProperty("priority");
    expect(result).toHaveProperty("isUrgent");
    expect(result).toHaveProperty("urgencySignals");
    expect(result).toHaveProperty("keywords");
    expect(result).toHaveProperty("confidence");
    expect(result).toHaveProperty("priorityReason");
    expect(result).toHaveProperty("scores");
  });
});
