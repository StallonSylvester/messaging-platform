# Short design note

1. **Idempotency:** Every provider event has a unique `eventId`, enforced by a database unique constraint. The webhook event insert and message update share a transaction. A repeated ID returns a successful duplicate response without applying the effect again.
2. **Status transitions:** The normal progression is QUEUED → SENT → DELIVERED → READ. FAILED is terminal and may occur before READ. Provider `occurredAt` is compared with the latest applied timestamp; older and lower-ranked events are stored but do not regress state.
3. **Tenant isolation:** Message endpoints require `x-tenant-id`; create payload tenantId must match it. All message retrieval and conversation-history queries include tenant ID. In production this header must be set by verified authentication, not trusted directly from a client.
4. **Persistence and reliability:** SQLite persists data across restarts. Webhook event and message changes commit atomically before the endpoint acknowledges success. This implementation is synchronous and has no broker/worker retry queue. At scale, use PostgreSQL, a durable outbox/inbox, broker workers, retry/backoff and dead-letter handling.
