# System design

## Context and boundaries

CloudPay is an educational wallet and payment orchestration application. Internal transfers are synthetic sandbox activity; no UPI network or bank settlement is initiated. The current deployment is a web application backed by a Spring modular monolith and PostgreSQL.

```mermaid
flowchart LR
  Browser[Browser]
  Web[Next.js App Router\nUI + same-origin Route Handlers]
  Auth[Supabase Auth\nJWT issuer + JWKS]
  API[Spring Boot API\ncontrollers → services → domain]
  DB[(PostgreSQL\nprofile + wallet + ledger)]
  Redis[(Redis\nconfigured in compose; use is limited/pending)]
  Kafka[(Kafka\nconfigured in compose; publisher is no-op)]
  Gateway[Razorpay\nprovider adapter unavailable]
  Browser --> Web
  Web -->|backend proxy / API client| API
  Browser -. sign-in session .-> Auth
  API -->|validate bearer JWT| Auth
  API --> DB
  API -. future cache / rate limit .-> Redis
  DB -. outbox records; delivery pending .-> Kafka
  API -. fail-closed routes .-> Gateway
```

## Responsibilities

### Web tier

The root Next.js application renders pages and layouts. React client components handle interactive screens. `app/api/**/route.ts` handlers provide same-origin request endpoints for selected flows and call the Spring API through helpers such as `lib/backend-proxy.ts`. They are a boundary and transport adapter, not the authoritative wallet domain. Avoid putting balance mutation or payment authorization logic in the browser or a Next handler.

The root app and `frontend/` coexist. The root app is the current App Router entry point described by root `package.json`; `frontend/` has its own package and service modules and should be considered a separate/legacy surface until a deployment target proves otherwise.

### API tier

Spring Boot runs as a modular monolith, not a set of independently deployed microservices. Controllers translate HTTP requests into application-service calls. Application services coordinate use cases and repositories. Domain objects express core behavior. Infrastructure contains JPA/SQL persistence, JWT security, configuration, and transport adapters.

`PaymentService` owns transfer orchestration. It validates amount and PIN, finds accounts, takes account locks, checks balance and limits, updates the compatibility balances, saves transaction history, posts a balanced ledger journal, and inserts an outbox event inside one database transaction. `LedgerPostingService` requires the caller's transaction. Notifications are also created during the transfer flow.

### Data tier

PostgreSQL is the durable store. Spring Flyway migrations define the backend schema in migration files. Legacy account balances and transaction history remain compatibility projections alongside the newer immutable minor-unit ledger. The ledger is the audit representation; the account balance field is still read and updated by existing flows and needs reconciliation against journal entries.

Supabase Auth is the identity provider represented by the current Spring JWT issuer/JWKS configuration. The app's CloudPay user UUID is resolved from the authenticated subject by the auth/user integration. Keep provider credentials server-side. Supabase profile SQL and Spring Flyway schema are distinct schema-management inputs even when hosted in one Supabase Postgres project.

## Important design decisions

- **One financial write authority:** internal wallet transfers are written through Spring's payment use case.
- **Atomic transfer:** source/destination projections, transaction row, ledger journal/entries, notifications and outbox insertion participate in the transfer transaction.
- **Stable lock ordering:** account rows are locked in stable UUID order to reduce deadlocks for opposite-direction transfers.
- **Integer minor units in ledger:** journal entries store paise as `BIGINT`; API amounts use decimal INR with at most two fractional digits.
- **Append-only ledger:** journal and entry updates/deletes are rejected by database triggers. Correct a posted amount with a reversal/adjustment journal.
- **Transport decoupling groundwork:** outbox rows are persisted with the write, but a live publisher/consumer is not currently implemented; `PaymentEventPublisher` is a no-op.
- **Fail closed on provider payments:** Razorpay endpoints do not claim success while a trusted server-side adapter and verification path are unavailable.

## Runtime capability status

| Capability | Status in repository |
|---|---|
| Sign-in and JWT validation | Supabase Auth configuration and Spring JWT validation exist; verify deployment issuer/JWKS and current frontend wiring |
| User/profile and wallet API | Spring controllers and services exist; some root Next routes also implement profile or dashboard behavior |
| Internal transfer | Implemented as synthetic sandbox transfer with PIN, transaction row and ledger posting |
| QR | QR generation/payment paths exist; a QR payment ultimately uses the internal transfer flow |
| Double-entry ledger | Schema constraints, immutable triggers, account backfill and transfer posting exist |
| Idempotency | Transfer lookup and a record table exist; full response replay/race behavior needs completion |
| Redis rate limiting/cache | Redis service/configuration exists in local infrastructure; do not assume complete application integration |
| Kafka events | Topic/broker setup and outbox schema exist; transfer publisher is currently a no-op |
| Razorpay | Routes fail closed; no completed provider adapter/webhook processing path |
| Refund/reconciliation | Persistent schema groundwork exists; application workflows are incomplete |

## Deployment shape

The repository includes local Docker Compose, separate frontend/backend Dockerfiles, Render and Vercel configuration, and AWS CloudFormation templates. These are deployment options and examples, not evidence that every environment runs the same topology. The usual split is a Next.js host for the web tier, a Spring host for the API, managed PostgreSQL/Supabase for persistence, and external Supabase Auth. Confirm environment variables and service URLs for the target environment before diagnosing a deployment.

## Growth path

Keep the modular monolith while business rules and transaction boundaries are evolving. First finish operational correctness inside the current service: idempotency race handling, outbox publication and retries, provider webhook verification, reconciliation, rate limiting, observability and integration tests. Extract a service only when measured scaling or independent ownership justifies another network and data boundary.
