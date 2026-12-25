# Testing

Run frontend build and TypeScript checks from the repository root with `pnpm build` and `pnpm exec tsc --noEmit`. Run backend tests/package from `backend/` with `./mvnw.cmd test` and `./mvnw.cmd package` on Windows (or `./mvnw` on Unix).

Existing automated tests are sparse. The current tests cover basic bank-account domain behavior and exact paise conversion/journal SQL calls with a mocked JDBC template. They do not provide PostgreSQL concurrency, Flyway, Redis, webhook, auth, security, or browser E2E coverage. Testcontainers and Playwright suites remain to be added.
