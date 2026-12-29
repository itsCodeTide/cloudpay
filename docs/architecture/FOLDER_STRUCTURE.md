# Repository map

CloudPay is a monorepo. The root `app/` directory is the active Next.js App Router application. `frontend/` contains a second, older frontend package and shared service code; check the root application and the specific route before treating frontend documentation as current.

```text
app/                         Next.js pages, layouts and same-origin Route Handlers
components/                  Shared React UI primitives
lib/                         Server-side backend proxy helpers and utilities
frontend/                    Legacy/separate frontend package and service modules
backend/                     Spring Boot API modular monolith
  src/main/java/.../domain/  Domain models, repository ports and errors
  src/main/java/.../application/  Use cases, services, DTOs and mapping
  src/main/java/.../infrastructure/  HTTP, auth, JPA and external adapters
  src/main/resources/db/migration/  Ordered Flyway schema migrations
supabase/                    Supabase SQL setup and auth/profile integration
docs/                        Product, API, security, deployment and design docs
infra/aws/                   AWS infrastructure templates and notes
docker/                      Local database and Nginx configuration
scripts/                     Local run and deployment helpers
```

## Backend boundaries

- **Domain** holds business objects and repository interfaces. It should not depend on controllers or database entities.
- **Application** coordinates user, payment, ledger, QR, KYC and dashboard use cases.
- **Infrastructure** adapts HTTP requests, Spring Security, JPA, SQL, external identity and event transport to application contracts.
- **Flyway** is the schema change mechanism for the Spring database. Add a migration rather than editing an already applied migration.

## Practical ownership rules

- Put browser rendering and interaction in `app/` and `components/`.
- Put request validation and safe forwarding in `app/api/**/route.ts`; keep financial rules and writes in Spring.
- Put financial invariants in application/domain services and enforce critical constraints again in PostgreSQL.
- Treat `supabase/schema.sql` as the setup/reference for Supabase-backed profile flows. It is not the canonical schema for the Spring ledger tables.
- Keep environment-specific values outside source control. `NEXT_PUBLIC_*` variables are browser-visible.

See [system design](SYSTEM_DESIGN.md), [database design](DATABASE.md), and [request flows](DATA_FLOWS.md).
