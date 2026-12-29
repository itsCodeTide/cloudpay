# API overview

Spring API base path: `/api/v1`. OpenAPI JSON is served at `/v3/api-docs`; Swagger UI is served at `/swagger-ui.html` when enabled and reachable.

The Spring API is the primary domain boundary. Root Next.js handlers under `app/api/**` are same-origin web endpoints/proxies for selected browser flows and may not mirror every Spring endpoint. Verify route handlers and controllers before adding or relying on a contract.

## Spring resource groups

| Resource | Common operations | Notes |
|---|---|---|
| `/auth` | register, login, refresh, sync | Identity-provider integration surface; protected requests still require a valid JWT |
| `/users` | current profile, update, UPI ID, transaction PIN | User is resolved from the authenticated principal |
| `/bank-accounts` | list, add, set primary, remove, balance | User-scoped account access; balance and sensitive fields require careful handling |
| `/transactions` | resolve UPI, send, receive, list, detail | Send is an internal sandbox transfer; direct receive/pull is disabled in current service behavior |
| `/qr` | generate, pay | Payment must be authorized by the payer and flow through transfer rules |
| `/dashboard` | dashboard and balance | Dashboard aggregates user-scoped account and transaction information |
| `/notifications` | list, mark read | User-scoped notification inbox |
| `/kyc` | read and submit KYC state | Application workflow exists; no external verification integration is implied |
| `/admin` | dashboard and transaction analytics | Service-level admin checks apply; role provisioning/configuration must be reviewed for deployment |

## Authentication and access

Protected Spring endpoints expect `Authorization: Bearer <session JWT>`. The current backend decoder validates the token signature against a Supabase Auth JWKS endpoint and validates the configured issuer. Runtime issuer/JWKS configuration is authoritative; old Clerk references in docs or env samples can be stale.

Controllers should take the current identity from Spring Security (`SecurityUtils.currentUserId()` in existing controllers), then scope repository access to that user. Never authorize by trusting a user ID supplied only in the request body. Resource ownership checks are also required for transaction detail and account mutations.

## Errors and retries

The global exception handler maps domain, validation, authentication and authorization failures to HTTP errors. Clients should treat a network timeout as an unknown outcome for a financial request and retry with the same idempotency key. Reuse a key only with an identical intended request. Full response replay under concurrent retries is an implementation gap documented in [data flows](DATA_FLOWS.md).

## Change checklist

When changing an endpoint, update the request/response DTO, controller, application service, API documentation and any Next proxy/service that calls it. Preserve ownership checks, amount validation and transaction boundaries. Update OpenAPI annotations where applicable.
