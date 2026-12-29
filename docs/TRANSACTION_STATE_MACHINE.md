# Transaction state machine

The legacy transfer history uses `PENDING`, `SUCCESS` and `FAILED`; internal transfers are persisted as successful only after the transaction and ledger work are committed. Payment intent storage in Flyway V8 reserves the states `CREATED`, `PENDING`, `AUTHORIZED`, `CAPTURED`, `FAILED`, `CANCELLED`, `EXPIRED`, `REFUND_PENDING`, `PARTIALLY_REFUNDED`, and `REFUNDED`.

```mermaid
stateDiagram-v2
  [*] --> CREATED
  CREATED --> PENDING
  PENDING --> AUTHORIZED
  PENDING --> FAILED
  AUTHORIZED --> CAPTURED
  AUTHORIZED --> FAILED
  CREATED --> CANCELLED
  CREATED --> EXPIRED
  CAPTURED --> REFUND_PENDING
  REFUND_PENDING --> PARTIALLY_REFUNDED
  REFUND_PENDING --> REFUNDED
```

Only the storage shape exists for payment intents and state history; a transition service and provider event ordering logic remain to be implemented.
