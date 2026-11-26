# Multi-tenant Messaging Platform API

A REST API built with Node.js, Express, Sequelize and SQLite for the supplied backend assignment. It supports message creation/retrieval, tenant-isolated conversation history, provider webhook idempotency, out-of-order event handling, health checks and automated tests.

## Requirements

- Node.js 18+
- npm 9+

SQLite is embedded; no separate database server is required. The database file is stored at `data/messaging.sqlite` by default and persists across restarts.

## Setup and run

```bash
npm install
cp .env.example .env
npm run db:sync
npm start
```

Development mode: `npm run dev`. The server listens on `http://localhost:3000` by default. Set `PORT` to change it. The schema is reproducibly created with Sequelize `sync()` at startup and by `npm run db:sync`.

Run tests:

```bash
npm test
```

Tests use an isolated in-memory SQLite database and do not modify the local development database.

## Environment variables

| Variable | Description | Example |
|---|---|---|
| `NODE_ENV` | Runtime environment | `development` |
| `PORT` | HTTP port | `3000` |
| `DATABASE_STORAGE` | SQLite database path | `./data/messaging.sqlite` |
| `LOG_LEVEL` | Winston log level | `info` |

Copy `.env.example`; it contains placeholders/defaults only. Never commit `.env` or credentials.

## Tenant authentication assumption

For this exercise, `x-tenant-id` represents the authenticated tenant on message endpoints. The API requires this header and scopes message reads and conversation pagination by it. `tenantId` in the create payload must match the header. In production, the header must be derived from verified authentication (for example, a JWT/API-key middleware); clients must not be trusted to choose an arbitrary tenant ID. Provider webhooks use globally unique message UUIDs and are assumed to arrive from a trusted provider endpoint. A production integration should authenticate/sign webhook requests and bind provider accounts to tenants.

## API

All successful responses use `{ "success": true, "data": ... }`. Errors use `{ "success": false, "error": { "message": ..., "details": ..., "requestId": ... } }`. Validation errors return 400; missing resources return 404; tenant mismatch returns 403. Unexpected failures return a generic 500 response while detailed diagnostics are logged without message text or secrets.

### 1. Create a message

`POST /api/v1/messages`

Header: `x-tenant-id: tenant-a`

```bash
curl -X POST http://localhost:3000/api/v1/messages \
  -H 'Content-Type: application/json' -H 'x-tenant-id: tenant-a' \
  -d '{"tenantId":"tenant-a","conversationId":"conv-100","to":"+919876543210","text":"Your order has shipped"}'
```

Creates a UUID message with status `QUEUED` and a `queuedAt` timestamp. Phone number format is E.164-like (8–15 digits, optional leading `+`); text is 1–4000 characters.

### 2. Get a message

`GET /api/v1/messages/:messageId`

Requires `x-tenant-id`. A message belonging to another tenant is deliberately returned as 404 to avoid disclosing its existence.

```bash
curl http://localhost:3000/api/v1/messages/MESSAGE_UUID -H 'x-tenant-id: tenant-a'
```

### 3. List conversation messages

`GET /api/v1/conversations/:conversationId/messages?limit=20&cursor=UUID`

Requires `x-tenant-id`. `limit` defaults to 20 and is restricted to 1–100. Results are ordered ascending by `(createdAt, id)`. `nextCursor` is the last returned message UUID when another page exists; pass it as `cursor` to get the next page. A cursor must belong to the same tenant and conversation.

```bash
curl 'http://localhost:3000/api/v1/conversations/conv-100/messages?limit=20' \
  -H 'x-tenant-id: tenant-a'
```

### 4. Provider webhook

`POST /api/v1/webhooks/provider`

```bash
curl -X POST http://localhost:3000/api/v1/webhooks/provider \
  -H 'Content-Type: application/json' \
  -d '{"eventId":"evt-001","messageId":"MESSAGE_UUID","status":"DELIVERED","occurredAt":"2026-10-16T08:30:00.000Z"}'
```

Accepted statuses: `SENT`, `DELIVERED`, `READ`, `FAILED`. `eventId` is globally unique and enforced by a database unique constraint. Repeated events return HTTP 200 with `duplicate: true`; no second status effect is applied. Unknown message IDs return 404. Invalid payloads return 400.

### 5. Health

`GET /health` checks the database connection and returns a simple status without exposing connection details.

## Data model

- `messages`: UUID primary key, tenant ID, conversation ID, destination, text, current status, creation time and status timestamps.
- `webhook_events`: UUID primary key, unique provider `event_id`, message UUID, status, provider occurrence time and processed flag.

A unique index on `webhook_events.event_id` is the durable idempotency guard. Conversation lookup has an index covering tenant, conversation, creation time and ID.

## Status transition and event ordering rules

`QUEUED → SENT → DELIVERED → READ` is the forward progression. `FAILED` is terminal and can be applied before `READ`; a `READ` message cannot subsequently become `FAILED`. A message already in `FAILED` cannot transition again. Events are compared using provider `occurredAt` against `lastStatusAt`. An event older than the latest applied event is retained for audit/idempotency but does not change the message. Equal-time or lower-ranked statuses do not regress the state. A later, higher-ranked status can advance the message. Status timestamps are populated only when that status is applied.

The webhook event insert and message state update occur in one database transaction. The event is therefore durably stored before the API acknowledges success, and a failed transaction rolls both changes back. Unique event IDs prevent repeated business effects, including concurrent duplicate requests.

## Design decisions, trade-offs and production limitations

- **Persistence:** SQLite meets the assignment's persistent-storage requirement and makes local setup simple. For multi-instance/high-throughput production use, move to PostgreSQL with managed migrations and connection pooling.
- **Webhook processing:** This implementation processes events synchronously inside a database transaction; it does not use an in-process queue, so there is no volatile queued work to lose. For high volume, insert into a durable inbox/outbox table and publish to a broker (RabbitMQ/Kafka/SQS) using a worker with retry/backoff and a dead-letter queue.
- **Concurrency:** Unique database constraints protect idempotency. The message update and event insert are transactional. For PostgreSQL, use row-level locking or optimistic version checks to serialize concurrent status updates. SQLite serializes writes and is not intended for horizontally scaled write-heavy deployments.
- **Security:** `x-tenant-id` is an exercise authentication assumption, not production authentication. Add JWT/API-key verification, provider webhook signature verification, rate limiting, TLS, secret management and audit controls.
- **Schema management:** `sequelize.sync()` is used for reproducible assignment setup. Production should use versioned migrations and controlled rollout rather than automatic schema sync.
- **Observability:** Winston emits JSON logs with request IDs, method/path and error diagnostics. Request bodies, message content and secrets are intentionally not logged.

## Project structure

```text
messaging-platform/
├── app.js
├── server.js
├── src/
│   ├── config/database.js
│   ├── controllers/
│   ├── middlewares/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   └── validations/
├── scripts/syncDatabase.js
├── tests/api.test.js
├── data/                  # SQLite database created at runtime
├── .env.example
├── .gitignore
└── package.json
```
