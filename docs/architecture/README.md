# CloudPay architecture

This directory describes the code and schema currently in this repository. Read the system overview first, then follow a request flow into the backend and database design.

| Document | Covers |
|---|---|
| [System design](SYSTEM_DESIGN.md) | Components, responsibilities, deployment shape and capability status |
| [Data flows](DATA_FLOWS.md) | Sign-in/profile sync, wallet transfer, QR and read requests |
| [Database design](DATABASE.md) | Tables, key relationships, ledger rules and migrations |
| [API surface](API.md) | Spring endpoints and authentication expectations |
| [Repository map](FOLDER_STRUCTURE.md) | Where code belongs and how the monorepo is arranged |

## Current implementation notes

- The root Next.js App Router is the deployed web application. Next Route Handlers use the Web Request/Response API; `proxy.ts` is the Next.js 16 Proxy convention for request routing/guards.
- Spring Boot is the main domain API and owns the internal wallet transfer transaction.
- Spring's current JWT decoder is configured from Supabase Auth issuer/JWKS settings. Clerk references in older docs or environment templates may be stale; use `backend/.../SecurityConfig.java` and the active deployment variables as runtime authority.
- PostgreSQL stores profiles and wallet/payment state, with Flyway managing the backend schema. Supabase project SQL and the Spring `cloudpay` schema need to be treated as separate integration surfaces unless deployment config explicitly points them at the same database.
- The database contains outbox, webhook, payment intent, refund and reconciliation structures. Their presence is not proof of a running publisher, provider integration or operational workflow.

## Where to start when changing the system

1. Trace the UI service or route handler to identify the public request contract.
2. Find its Spring controller and application service.
3. Check the domain model/repository adapter and the Flyway migration for persisted behavior.
4. Update this documentation when a change alters a boundary, table, trust rule or runtime capability.
