# Architecture

CloudPay is a modular monolith. The browser uses Next.js 16 and TypeScript; Next route handlers are kept as presentation proxies for transfer, QR payment and transaction history. Spring Boot 4.2 owns financial writes. Supabase PostgreSQL is authoritative; Clerk issues session JWTs verified against the configured issuer/JWKS.

```mermaid
flowchart TB
  U[Customer / operator] --> FE[Next.js App Router]
  FE --> API[Spring MVC API]
  API --> AUTH[Clerk session JWT / JWKS]
  API --> DB[(PostgreSQL)]
  DB --> LEDGER[Immutable double-entry journal]
  DB --> OB[Outbox]
  OB -. pending publisher .-> K[Kafka]
  API -. integration pending .-> R[Redis]
  API -. disabled until adapter .-> RP[Razorpay test mode]
```

Backend packages retain the repository's existing application/domain/infrastructure boundaries. `PaymentService` validates the PIN and transfer, locks accounts in stable UUID order, and commits projection changes, transaction history, ledger entries and outbox record together. Flyway V8 extends the existing schema without deleting customer rows.

Deployment topology and hosted operational configuration remain unfinished. The Compose file is a development stack and is not a production security baseline.
