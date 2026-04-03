const request = require("supertest");

// Use an in-memory DB for tests
process.env.DB_PATH = ":memory:";

const app = require("../../index");

describe("POST /tickets/analyze", () => {
  it("returns 201 with analysis for valid message", async () => {
    const res = await request(app)
      .post("/tickets/analyze")
      .send({ message: "I was charged twice on my invoice, please refund me urgently" });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.ticket).toHaveProperty("id");
    expect(res.body.ticket).toHaveProperty("category");
    expect(res.body.ticket).toHaveProperty("priority");
    expect(res.body.ticket).toHaveProperty("confidence");
  });

  it("returns 400 for empty message", async () => {
    const res = await request(app)
      .post("/tickets/analyze")
      .send({ message: "" });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Validation failed");
  });

  it("returns 400 when message is missing", async () => {
    const res = await request(app)
      .post("/tickets/analyze")
      .send({});

    expect(res.status).toBe(400);
  });

  it("returns 400 for message too short", async () => {
    const res = await request(app)
      .post("/tickets/analyze")
      .send({ message: "hi" });

    expect(res.status).toBe(400);
  });

  it("returns 400 for message too long", async () => {
    const res = await request(app)
      .post("/tickets/analyze")
      .send({ message: "a".repeat(5001) });

    expect(res.status).toBe(400);
  });

  it("classifies security ticket with custom rule", async () => {
    const res = await request(app)
      .post("/tickets/analyze")
      .send({ message: "URGENT: My account was hacked and I see unauthorized access" });

    expect(res.status).toBe(201);
    expect(res.body.ticket.category).toBe("Security");
    expect(res.body.ticket.priority).toBe("P0");
  });
});

describe("GET /tickets", () => {
  it("returns list of tickets", async () => {
    // Create a ticket first
    await request(app)
      .post("/tickets/analyze")
      .send({ message: "My payment failed and I cannot access my subscription" });

    const res = await request(app).get("/tickets");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.tickets)).toBe(true);
    expect(typeof res.body.total).toBe("number");
  });

  it("supports category filter", async () => {
    const res = await request(app).get("/tickets?category=Billing");
    expect(res.status).toBe(200);
  });

  it("supports priority filter", async () => {
    const res = await request(app).get("/tickets?priority=P1");
    expect(res.status).toBe(200);
  });

  it("rejects invalid category", async () => {
    const res = await request(app).get("/tickets?category=Invalid");
    expect(res.status).toBe(400);
  });
});

describe("GET /tickets/stats", () => {
  it("returns stats object", async () => {
    const res = await request(app).get("/tickets/stats");
    expect(res.status).toBe(200);
    expect(res.body.stats).toHaveProperty("total");
    expect(res.body.stats).toHaveProperty("byCategory");
    expect(res.body.stats).toHaveProperty("byPriority");
  });
});

describe("GET /health", () => {
  it("returns ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });
});

describe("GET /tickets/:id", () => {
  it("returns 404 for non-existent ticket", async () => {
    const res = await request(app).get("/tickets/nonexistent-id");
    expect(res.status).toBe(404);
  });

  it("returns ticket by id", async () => {
    const createRes = await request(app)
      .post("/tickets/analyze")
      .send({ message: "I cannot login and my password reset is not working" });

    const id = createRes.body.ticket.id;
    const res = await request(app).get(`/tickets/${id}`);

    expect(res.status).toBe(200);
    expect(res.body.ticket.id).toBe(id);
  });
});
