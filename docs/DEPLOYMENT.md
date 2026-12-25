# Deployment

The Compose stack is for local development. It includes PostgreSQL, Redis, Kafka, Spring and Next.js. It currently uses development-oriented single-node infrastructure; do not use it as-is for public production. Set environment variables outside source control and restrict database, Redis and Kafka access.

For local work, copy `.env.example` to `.env`, supply Clerk publishable/secret keys and issuer/JWKS plus Supabase URL/keys, then run `docker compose up -d postgres redis kafka`. Start Spring and Next as described in the root README. Flyway applies migrations on backend startup.

See [Render deployment](deployment/RENDER.md) for the Supabase PostgreSQL and Clerk Blueprint setup. No real bank or UPI settlement is supported.
