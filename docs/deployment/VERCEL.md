# Deploying the CloudPay frontend to Vercel

Vercel runs the Next.js 16 frontend and its route handlers. It does not run the Spring Boot service. Deploy Spring Boot separately as a container or Java service and give Vercel its public HTTPS API base URL.

## Vercel project settings

- Import `itsCodeTide/cloudpay` from GitHub.
- Set the Production Branch to `version-2` while that is the branch you intend to deploy.
- Keep the Root Directory at the repository root (`./`). The Next.js `app/` directory and root `package.json` are there.
- Framework preset: Next.js.
- Install command: `pnpm install --frozen-lockfile`.
- Build command: `pnpm build` (also declared in `vercel.json`).
- Node.js: 24.x (pinned in the root `package.json`).
- Leave output directory at Vercel's Next.js default.

## Environment variables for the Vercel project

Add these in Project Settings > Environment Variables for Production and Preview. Use a separate Supabase project for Preview if practical.

| Name | Value | Type |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` | Config |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key | Config |
| `SUPABASE_URL` | Same Supabase project URL | Config |
| `SUPABASE_SECRET_KEY` | Newly rotated Supabase server secret | Secret |
| `BACKEND_API_URL` | `https://<backend-host>/api/v1` | Config |

`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are required during build because the browser Supabase client is initialized by the app. `SUPABASE_SECRET_KEY` is server-only and is used by the Next auth/profile handlers. Never give it a `NEXT_PUBLIC_` prefix. `BACKEND_API_URL` is read only by server route proxies and must point to a reachable Spring API over HTTPS.

Do not add `NEXT_PUBLIC_API_URL` unless you deliberately want it available in browser code; the current proxy uses the private `BACKEND_API_URL`. Razorpay variables are unnecessary because the current gateway route intentionally returns 503.

## Supabase Auth settings

In Supabase Auth URL Configuration, set the Site URL to the production domain. Add exact callback URLs for production and local development:

- `https://<your-vercel-domain>/auth/callback`
- `http://localhost:3000/auth/callback`

For Preview deployments, Supabase supports wildcard redirect patterns; use the documented Vercel pattern `https://*-<team-or-account-slug>.vercel.app/**` and replace the slug with the account/team value. Keep the production callback exact. Enable Email/Password in Supabase Auth. For Google login, configure the Google provider in Supabase and its OAuth credentials there; CloudPay no longer accepts a caller-supplied email as Google authentication.

Apply `supabase/schema.sql` to the Supabase project for the existing Next.js registration/profile tables. The Spring service needs its own reachable PostgreSQL database with Flyway migrations enabled. Do not point the Spring service at an already initialized Supabase schema without planning the migration baseline; this repository has both Supabase setup SQL and Spring Flyway history.

## Spring backend requirements

Deploy the backend separately, then configure its environment with the Supabase issuer/JWKS values, a PostgreSQL URL and credentials, CORS origins, and `DEMO_MODE`. Keep financial data in the backend's PostgreSQL database. If this is a public educational demo, isolate it from production data and use `DEMO_MODE=true` only for the intended synthetic sandbox funding behavior.

After adding or changing Vercel variables, redeploy so the new build and runtime receive them. Vercel documents Node version selection and environment-specific variables in [Supported Node.js Versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) and [Environment Variables](https://vercel.com/docs/environment-variables). Supabase callback URL setup is documented in [Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls).