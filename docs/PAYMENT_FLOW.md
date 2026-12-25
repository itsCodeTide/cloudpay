# Payment flow

## Internal sandbox transfer

```mermaid
sequenceDiagram
  participant C as Customer
  participant N as Next.js proxy
  participant S as Spring PaymentService
  participant P as PostgreSQL
  C->>N: POST transfer + JWT + PIN
  N->>S: forward request and idempotency key
  S->>S: validate JWT, PIN, amount, receiver
  S->>P: lock both wallet rows in UUID order
  S->>P: update projections, save transaction, debit/credit journal, outbox
  P-->>S: commit (balanced journal constraint)
  S-->>C: saved transaction response
```

This is synthetic CloudPay activity. It does not settle through UPI, a bank, or an external wallet. Amounts must be INR with at most two decimal places and are converted exactly to paise for journal entries.

## Razorpay

The existing Next route is deliberately disabled with HTTP 503. There is no backend gateway adapter, persisted provider order lifecycle, signature verification service, or webhook consumer yet. No payment should be credited from a browser response or from a missing secret.
