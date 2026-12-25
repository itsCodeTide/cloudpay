# CloudPay

CloudPay is an educational payment orchestration and ledger engineering platform. Wallet movements are synthetic sandbox activity. Razorpay support is test-mode only and currently fails closed until the backend provider adapter and credentials are configured. The project does not initiate UPI or bank settlement.

## Current architecture

```mermaid
flowchart LR
  Browser --> Next[Next.js 16 / TypeScript]
  Next -->|presentation proxy| API[Spring Boot 4.2 / Java 21+]
  API --> PG[(PostgreSQL + Flyway)]
  API --> Auth[Clerk session JWT / JWKS]
  PG --> Outbox[Transactional outbox rows]
  Outbox -. publisher is pending .-> Kafka[(Kafka)]
  API -. rate limit/cache integration pending .-> Redis[(Redis)]
```

sequenceDiagram
    participant C as Customer
    participant W as Next.js
    participant A as Spring Boot
    participant P as PostgreSQL
    participant R as Razorpay
    participant K as Kafka

    C->>W: Start payment
    W->>A: Create payment intent
    A->>P: Persist intent
    A->>R: Create provider order
    R-->>A: Provider order ID
    A->>P: Persist order mapping
    A-->>W: Checkout details
    W->>R: Complete sandbox checkout
    R-->>W: Payment response
    W->>A: Verify payment
    A->>R: Verify provider payment
    R-->>A: Payment status
    R->>A: Signed webhook
    A->>P: Persist and deduplicate event
    A->>P: Atomic ledger posting
    A->>P: Create outbox event
    A->>P: Commit
    A->>K: Publish committed event
    A-->>W: Canonical payment status


Next.js is the UI and safe request proxy. Spring is authoritative for the existing transfer path. Flyway V8 adds immutable journal/entry tables, minor-unit amounts, persistent intent/refund/reconciliation/webhook/outbox storage, and a paise opening-balance backfill. The current application still has legacy account balance projections and some non-financial Next.js endpoints; see [known gaps](#implementation-status).

## Payment and ledger model

Internal transfers are synthetic sandbox ledger activity. A transfer locks the source and destination account records in stable UUID order, updates balance projections, records transaction history, posts a debit and credit in integer paise, and creates an outbox row in one Spring database transaction. PostgreSQL checks journal balance at commit and prevents journal/entry updates and deletes. Corrections need reversal or adjustment journals.

When `DEMO_MODE=true`, a user's first wallet account receives the server-configured `DEMO_INITIAL_BALANCE_MINOR` (default 500,000 paise / ₹5,000) through a balanced opening journal. The browser cannot choose this amount, and a unique journal reference prevents a second opening credit for that user.

INR values are represented as `BigDecimal` at the API boundary and converted with exact scale to `BIGINT` paise before ledger posting. The browser amount can request a transfer, but it cannot authorize an external payment credit. Razorpay endpoints return 503 while unavailable; there is no missing-secret success path.

## Repository

- `app/`, `components/`, `frontend/`: Next.js app, UI and client services.
- `backend/`: Spring Boot modular monolith, JPA, Spring Security and Flyway.
- `backend/src/main/resources/db/migration/`: additive schema history.
- `supabase/schema.sql`: Supabase setup/schema reference for the legacy profile and account model.
- `docker-compose.yml`: PostgreSQL, Redis, Kafka, backend and frontend development stack.
- `docs/`: architecture and operating notes.

## Local development

Prerequisites: Node.js 24+, pnpm 12, Java 21+, Docker Desktop, a Supabase project for PostgreSQL/profile storage, and a Clerk instance for sign-in. Copy `.env.example` to `.env` and configure Clerk and Supabase. No payment secret is needed for local wallet sandbox behavior.

Apply `supabase/schema.sql` to the Supabase project for existing Next.js registration/profile flows. Spring Flyway applies its schema to local PostgreSQL. The `/api/auth/sync` proxy creates the authenticated user profile in Spring's database after login so wallet operations can resolve that Supabase user ID.

```powershell
pnpm install --frozen-lockfile
pnpm build
pnpm exec tsc --noEmit
docker compose up -d postgres redis kafka
Set-Location backend
./mvnw.cmd test
./mvnw.cmd package
```

The Spring datasource defaults to local PostgreSQL through `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD`; Supabase PostgreSQL can be selected with `SUPABASE_DB_URL`, `SUPABASE_DB_USER`, and `SUPABASE_DB_PASSWORD`. Flyway migrations run at application startup. The backend validates Clerk session JWTs using Clerk issuer/JWKS settings. See [Render deployment](docs/deployment/RENDER.md) for the Clerk claims and Supabase session-pooler configuration.

## Razorpay test mode

Set server-only `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` only after a server-side gateway adapter is implemented and validated. `NEXT_PUBLIC_RAZORPAY_KEY_ID` may contain only a public test key. Today the Next route intentionally responds with 503 and no payment is created or credited. Never use a browser-supplied amount as proof of capture.

## API

Current Spring routes include `/api/v1/auth/*`, `/api/v1/users/*`, `/api/v1/bank-accounts/*`, `/api/v1/transactions/*`, `/api/v1/qr/*`, `/api/v1/dashboard/*`, and `/api/v1/admin/*`. OpenAPI is available at `/v3/api-docs` and Swagger UI at `/swagger-ui.html` when the backend runs. Some requested orchestration endpoints have schema groundwork but are not yet exposed.

## Implementation status

This branch is an incremental hardening milestone, not a claim that every requested production feature is complete. The verified work includes Boot 4.2 dependency alignment, correction of the pre-existing compile breaks, additive ledger schema/backfill, transactional locked transfer ledger posting, outbox persistence, transfer idempotency lookup, Next transfer/QR/history and account/PIN/UPI proxying, fail-closed gateway behavior, and removal of unverified/local token fallbacks and login-time demo balance creation.

Remaining work includes a Razorpay provider adapter and signed webhook processor, an outbox publisher/consumer with retry, real Redis rate limiting, full idempotency response persistence and race replay, refund and reconciliation services/controllers, merchant and admin RBAC completion, ledger integrity reporting, comprehensive integration/security/E2E tests, seeded coherent sandbox data, dashboard/API migration, deployment hardening, and CI dependency/security scanning. Existing account balances remain compatibility projections that require ongoing ledger reconciliation.

See [architecture](docs/ARCHITECTURE.md), [payment flow](docs/PAYMENT_FLOW.md), [ledger design](docs/LEDGER_DESIGN.md), [security](docs/SECURITY.md), and [testing](docs/TESTING.md).

For Vercel frontend setup and the separately hosted Spring API, see [Vercel deployment](docs/deployment/VERCEL.md).

Render Blueprint setup is in [Render deployment](docs/deployment/RENDER.md).
