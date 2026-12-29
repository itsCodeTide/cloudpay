# Request and data flows

## Authentication and profile synchronization

```mermaid
sequenceDiagram
  participant U as User/browser
  participant W as Next.js
  participant I as Supabase Auth
  participant A as Spring API
  participant D as PostgreSQL
  U->>W: Open sign-in/register screen
  W->>I: Authenticate using configured client integration
  I-->>W: Session / access JWT
  W->>A: Profile sync or protected request with bearer JWT
  A->>I: Validate signature, issuer and claims using JWKS
  A->>D: Resolve or create CloudPay profile
  D-->>A: User/profile result
  A-->>W: API response
  W-->>U: Render authenticated state
```

The exact client-side auth flow may vary across the root app and `frontend/` package. Spring's JWT decoder currently uses Supabase URL, issuer and JWKS configuration. Never treat an unverified browser-supplied user ID as identity; derive the acting user from the verified security principal.

## Internal wallet transfer

```mermaid
sequenceDiagram
  participant U as Browser
  participant W as Next Route Handler / web service
  participant A as Spring TransactionController
  participant P as PaymentService
  participant D as PostgreSQL
  U->>W: Submit recipient, amount, PIN and optional idempotency key
  W->>A: Forward request and authenticated bearer token
  A->>P: Validate request and resolve authenticated user
  P->>D: Find recipient/source accounts
  P->>D: Lock source and destination in stable UUID order
  P->>P: Validate PIN, amount, daily limit and funds
  P->>D: Update balances + save transaction
  P->>D: Insert balanced ledger journal and entries
  P->>D: Insert notifications and outbox row
  Note over P,D: All transfer writes commit or roll back together
  D-->>P: Commit result
  P-->>A: Transaction response
  A-->>W: HTTP result
  W-->>U: Show transaction status
```

For INR, request amounts allow at most two fractional digits. Ledger writes convert to paise using exact integer conversion. The current transfer implementation persists an idempotency record and checks transaction history for a repeated key; the schema also stores response fields, but complete response replay and concurrent duplicate resolution remain incomplete. Clients should send a unique key per intended transfer and reuse that key only when retrying the same request.

The transaction row and mutable `bank_accounts.balance` fields support current history and balance reads. The immutable `journal_transactions` and `ledger_entries` record the accounting movement. An outbox event is inserted with the database transaction, but asynchronous delivery is not active while `PaymentEventPublisher` remains a no-op.

## QR flow

QR generation creates a CloudPay payment reference/deep link for a wallet/UPI identity. Scanning resolves the recipient and presents payment details to the payer. The payer submits an authorized payment request with their transaction PIN; the backend must route payment through the same transfer validation and ledger posting path. A QR code is a way to identify a recipient/request, not proof of payment or authority to debit the scanner.

## Read flow

For profile, dashboard, account and transaction-history reads, the browser calls a root Next Route Handler or the API client. The Spring API authenticates the JWT, scopes the query to the current CloudPay user, and returns a DTO. Route handlers may normalize or forward the request. Account numbers should be masked in returned representations; transaction detail access must check sender/receiver ownership.

## External payment flow (not available yet)

The schema has payment intents, provider attempts, webhook events, refunds and reconciliation records. A production-grade provider flow still needs server-side order creation, amount/currency binding, signed webhook verification, deduplicated event processing, state transition validation, ledger posting, retry handling and reconciliation. Current Razorpay routes fail closed; there is no supported external payment capture or credit flow.

## Failure handling expectations

- Validation/auth/authorization failures return an API error and do not change financial state.
- Any exception before transaction commit rolls back projection, transaction, ledger and outbox writes together.
- A timeout after commit can leave the client uncertain; idempotency is intended to let a retry resolve that uncertainty, but race-safe replay should be completed before claiming production-grade exactly-once behavior.
- A future outbox worker should claim pending rows safely, publish with retries, and mark delivery only after broker acknowledgement. Consumers should deduplicate by event ID or aggregate reference.
