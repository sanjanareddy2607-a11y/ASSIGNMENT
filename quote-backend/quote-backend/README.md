# Quote Backend Service

Node.js + TypeScript + ExpressJS backend that integrates with a FastAPI AI analysis service.

## Tech Stack
- Node.js + TypeScript
- ExpressJS
- SQLite (better-sqlite3)
- Axios (FastAPI integration)

## Setup

```bash
npm install
npm run dev
```

Server runs on http://localhost:3000

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/quotes | Get all quotes (supports ?page=1&limit=10&search=) |
| GET | /api/quotes/:id | Get quote with analysis |
| POST | /api/quotes | Create new quote |
| POST | /api/quotes/:id/analyze | Analyze quote via FastAPI |
| PATCH | /api/quotes/:id/status | Update quote status |

## Create Quote – Request Body
```json
{
  "customer": "ABC Corp",
  "project": "Office Renovation",
  "estimated_value": 50000
}
```

## Update Status – Allowed Values
- New
- In Review
- Needs Info
- Completed

## Bonus Features Implemented
- Pagination + Search on GET /quotes
- Request ID middleware (X-Request-ID header)
- Logging middleware
- FastAPI fallback mock when service unavailable

## Project Structure
```
src/
  controllers/   → Request/response handling
  routes/        → Route definitions
  services/      → Business logic
  repositories/  → Database queries
  middleware/    → requestId, logging
  utils/         → database setup, logger
```

## Design Decisions

**Q1. Why separate controllers, services, repositories?**
Controllers handle HTTP (req/res only). Services contain business logic (validation, FastAPI calls, decisions). Repositories handle all DB queries. This separation means I can swap SQLite for PostgreSQL by only changing repositories, or change business rules without touching HTTP logic.

**Q2. If FastAPI takes 30 seconds, should client wait?**
No. I set a 5-second axios timeout. If FastAPI is slow/unavailable, the backend falls back to a mock response and logs the failure. For production, I'd use a queue (BullMQ/Redis) — client gets a job ID immediately, analysis runs async, result is fetched later via polling or webhooks.

**Q3. FastAPI returns invalid JSON?**
I validate the response shape before saving. If risk isn't a string, confidence isn't a number, or missing_items isn't an array, I throw an error and return HTTP 502 Bad Gateway to the client with a clear message.

**Q4. 500,000 quote requests — performance?**
- Add indexes on customer, project, status, created_date
- Pagination is already implemented (LIMIT/OFFSET)
- Use PostgreSQL instead of SQLite for concurrent writes
- Cache frequent reads (Redis)
- For analysis: async queue so DB writes don't block API responses

**Q5. Two users update same quote simultaneously?**
Use database transactions with optimistic locking — add a version column, check version matches before updating, reject if another update already went through. SQLite supports BEGIN TRANSACTION. In PostgreSQL, use SELECT FOR UPDATE.

**Q6. Store every analysis or only latest?**
Only latest. The assignment scenario is about current risk assessment — storing all history adds storage cost with minimal business value here. I used INSERT OR REPLACE so each analyze call overwrites the previous result. If audit history were needed, I'd add a separate AnalysisHistory table.

**Q7. Where to place business rules?**
Service layer. Controllers should only parse request/send response. Repositories should only query DB. Business rules (valid statuses, fallback logic, validation decisions) belong in services — they're reusable, testable, and don't depend on HTTP or DB implementation.

## AI Usage Reflection

1. **Did you use AI tools?** Yes, Claude was used for scaffolding.
2. **Which sections used AI?** Boilerplate setup, folder structure, TypeScript interfaces.
3. **What did I implement myself?** All design decisions, error handling logic, FastAPI fallback strategy, validation rules, async timeout approach.
4. **What design decisions were mine?** INSERT OR REPLACE for latest-only analysis, 5s timeout with mock fallback, service/repo separation rationale, optimistic locking approach for concurrent updates.
5. **What would I improve with one more day?** Add unit tests for service layer, implement actual async queue for FastAPI calls, add PostgreSQL support via environment config, add Swagger/OpenAPI documentation.
