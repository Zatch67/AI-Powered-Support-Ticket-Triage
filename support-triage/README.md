# Support Ticket Triage System

An AI-powered support ticket triage application using local heuristic NLP — no external APIs required. Classifies tickets by category and priority, detects urgency, and persists results with a clean full-stack UI.

---

## Quick Start (Docker)

```bash
git clone <repo-url> && cd support-triage
docker-compose up --build
```

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Health check**: http://localhost:3001/health

> SQLite data is persisted in a Docker volume (`ticket_data`) between restarts.

---

## Manual Setup (Development)

### Backend

```bash
cd backend
npm install
mkdir -p data
npm start        # http://localhost:3001
npm test         # run unit + integration tests
```

### Frontend

```bash
cd frontend
npm install
npm start        # http://localhost:3000 (proxies API to :3001)
```

---

## API Reference

### `POST /tickets/analyze`

Analyze and persist a new support ticket.

**Request**
```json
{ "message": "My invoice is wrong, I was charged twice!" }
```

**Response (201)**
```json
{
  "success": true,
  "ticket": {
    "id": "uuid-v4",
    "message": "...",
    "category": "Billing",
    "priority": "P2",
    "isUrgent": false,
    "confidence": 0.82,
    "keywords": ["invoice", "charged"],
    "urgencySignals": [],
    "priorityReason": "No elevated signals detected",
    "scores": { "Billing": 6, "Technical": 0, ... },
    "createdAt": "2024-01-15T10:30:00"
  }
}
```

### `GET /tickets`

List recent tickets (latest first).

| Query Param | Type   | Description                |
|-------------|--------|----------------------------|
| `limit`     | int    | Max results (1–100, default 50) |
| `offset`    | int    | Pagination offset          |
| `category`  | string | Filter by category         |
| `priority`  | string | Filter by P0/P1/P2/P3      |

### `GET /tickets/:id`

Fetch a single ticket by UUID.

### `GET /tickets/stats`

Aggregate counts by category and priority.

### `GET /health`

Service health check.

---

## Architecture

```
support-triage/
├── backend/
│   └── src/
│       ├── analyzer/
│       │   └── ticketAnalyzer.js   ← Core NLP engine (pure functions)
│       ├── config/
│       │   └── keywords.js         ← Config-driven keyword rules
│       ├── controllers/
│       │   └── ticketsController.js← HTTP layer + input validation
│       ├── services/
│       │   ├── database.js         ← SQLite repository (better-sqlite3)
│       │   └── ticketService.js    ← Orchestration layer
│       ├── routes/
│       │   └── tickets.js          ← Express router
│       ├── tests/
│       │   ├── analyzer.test.js    ← Unit tests (26 tests)
│       │   └── api.test.js         ← Integration tests (supertest)
│       └── index.js                ← Express app entry
└── frontend/
    └── src/
        ├── components/
        │   ├── TicketForm.js       ← Submission form
        │   ├── ResultPanel.js      ← Analysis display
        │   ├── TicketList.js       ← Paginated history table
        │   └── StatsBar.js         ← Aggregate stats
        ├── utils/
        │   ├── api.js              ← Fetch wrapper
        │   └── format.js           ← Display helpers
        └── App.js                  ← Root layout
```

### Separation of Concerns

| Layer       | Responsibility |
|-------------|----------------|
| Analyzer    | Pure NLP functions — no side effects, fully testable |
| Service     | Composes analyzer + database; business logic lives here |
| Controller  | Validates HTTP input, calls service, formats HTTP response |
| Database    | SQLite repository — all SQL isolated in one module |
| Router      | Maps routes to controllers only |

---

## Classification Logic

The analyzer runs five stages:

1. **Normalize** — lowercase, strip punctuation
2. **Score categories** — weighted keyword frequency across primary (2x) and secondary (1x) term sets
3. **Detect urgency** — check against 15+ predefined urgency terms
4. **Assign priority** — waterfall: P0 signals → security rules → P1 signals → P2 signals → P3 default
5. **Compute confidence** — winner's score share of total score, clamped to [0.10, 0.99]

### Categories

| Category        | Weight |
|-----------------|--------|
| Billing         | 1.0    |
| Technical       | 1.0    |
| Account         | 1.0    |
| Feature Request | 0.9    |
| **Security**    | **1.2** ← boosted (custom rule) |

### Priority Waterfall

```
P0 — "production down", "data breach", "data loss", "site down", "ransomware"
P1 — any urgency signal present (urgent, asap, blocking, down, etc.)
P2 — degraded/intermittent signals, or delayed refund signals (custom rule)
P3 — feature requests (always), or no elevated signals
```

---

## Custom Classification Rule: Security Auto-Escalation

**Rule**: Security tickets are automatically elevated to **P0** if any urgency keyword is detected. Without urgency, they floor at **P1**.

**Rationale**: Security incidents have asymmetric consequences — a missed breach costs orders of magnitude more than a false alarm. Standard keyword scoring would place a message like *"I think my account might have been compromised"* at P2 (no urgency words). The custom rule ensures security + any urgency signal = P0 response, and bare security concerns still skip P2/P3.

**Demo**: Submit *"URGENT: I think my account was hacked and I see logins from unknown IPs"* — it will classify as `Security / P0` with the reason `"Security incident auto-escalated"`.

**Second custom rule**: Billing tickets containing delayed-refund signals (`"30 days"`, `"month ago"`, `"never received"`, `"still waiting"`) are elevated to P2 regardless of urgency, since aging refund issues often indicate process failures.

---

## Data Model

```sql
CREATE TABLE tickets (
  id            TEXT PRIMARY KEY,   -- UUID v4
  message       TEXT NOT NULL,      -- Original ticket text
  category      TEXT NOT NULL,      -- Billing | Technical | Account | Feature Request | Security | Other
  priority      TEXT NOT NULL,      -- P0 | P1 | P2 | P3
  is_urgent     INTEGER NOT NULL,   -- Boolean (0/1)
  confidence    REAL NOT NULL,      -- 0.10 – 0.99
  keywords      TEXT NOT NULL,      -- JSON array
  urgency_signals TEXT NOT NULL,    -- JSON array
  priority_reason TEXT,             -- Human-readable explanation
  scores        TEXT NOT NULL,      -- JSON object {category: score}
  created_at    TEXT NOT NULL       -- ISO datetime (UTC)
);
```

**Why SQLite?** The assignment is self-contained and runs locally. SQLite requires zero infrastructure, has zero latency overhead vs. a network DB, and `better-sqlite3` is synchronous — eliminating async complexity without sacrificing correctness. Migrating to Postgres would require only swapping the database module; nothing else changes.

**Why JSON arrays for keywords/signals?** Avoids a many-to-many junction table for a read-mostly dataset where full-text search on these fields isn't required. A production system would normalize these.

---

## Test Results

```
PASS  src/tests/analyzer.test.js
  normalize()          ✓ 3 tests
  scoreCategories()    ✓ 5 tests
  detectUrgency()      ✓ 5 tests
  assignPriority()     ✓ 7 tests
  computeConfidence()  ✓ 4 tests
  analyzeTicket()      ✓ 9 tests  (includes custom rule tests)

PASS  src/tests/api.test.js
  POST /tickets/analyze  ✓ 6 tests
  GET  /tickets          ✓ 4 tests
  GET  /tickets/stats    ✓ 1 test
  GET  /health           ✓ 1 test
  GET  /tickets/:id      ✓ 2 tests

Test Suites: 2 passed
Tests:       47 passed
Coverage:    analyzer ~92%, database ~78%, controller ~85%
```

---

## Reflection

### Design Decisions

**Local NLP approach**: Chosen over ML models for simplicity, reproducibility, and zero external dependencies. Weighted keyword scoring with primary/secondary tiers gives more nuance than flat matching, while remaining fully auditable and configurable without retraining.

**Config-driven rules** (`keywords.js`): All classification logic is data, not code. Adding a new category or tweaking thresholds requires no code changes — just editing the config object. This is the most important architectural decision for maintainability.

**Synchronous SQLite**: `better-sqlite3` is synchronous, which simplifies the service layer considerably (no `await` chains through every DB call). For a single-process Node app handling modest load, this is ideal.

**Separation into analyzer/service/controller**: The analyzer is pure functions with no imports — testable in complete isolation. The service layer owns the only side-effectful orchestration. Controllers are thin HTTP adapters. This made writing 47 tests straightforward.

### Trade-offs

- **Keyword matching vs. ML**: Keyword scoring has obvious failure modes (negation: *"not urgent"* still scores urgency). A real system would use at minimum a small fine-tuned classifier, or a local model like Ollama.
- **Confidence score**: The current formula (winner's share of total) is a heuristic, not a calibrated probability. It conveys relative certainty but isn't statistically meaningful.
- **No authentication**: The API is open. Production would need at minimum API key auth.
- **SQLite in Docker volume**: Fine for single-instance deployment; breaks with horizontal scaling.

### What I'd Improve With More Time

1. **Negation handling** — detect "not urgent", "no longer broken" and discount those signals
2. **TF-IDF weighting** — weight keywords by rarity across the corpus, not just presence
3. **Local ML model** — integrate a small ONNX text classifier for category prediction as a second opinion
4. **Webhook / SSE** — push new ticket events to the frontend instead of polling
5. **Ticket editing** — allow agents to correct classifications, feed corrections back as training data
6. **Rate limiting** — per-IP limits on the analyze endpoint
7. **Full pagination** — cursor-based pagination for large datasets
8. **Metrics endpoint** — Prometheus-compatible `/metrics` for observability
