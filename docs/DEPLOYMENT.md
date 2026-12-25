# Deployment

The Compose stack is for local development. It includes PostgreSQL, Redis, Kafka, Spring and Next.js. It currently uses development-oriented single-node infrastructure; do not use it as-is for public production. Set environment variables outside source control and restrict database, Redis and Kafka access.

For local work, copy `.env.example` to `.env`, supply Supabase Auth project URL/publishable key/issuer/JWKS, then run `docker compose up -d postgres redis kafka`. Start Spring and Next as described in the root README. Flyway applies migrations on backend startup.

Vercel/Render/Supabase/managed Redis/Kafka deployment recipes need to be revised against the current security and outbox implementation before production use. No real bank or UPI settlement is supported.
