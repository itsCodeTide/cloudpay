# Deploy CloudPay on Render with the Blueprint

The repository-root `render.yaml` creates three Render resources from branch `version-2`: the Next.js frontend, Spring Boot API, and a PostgreSQL database. The API and database are placed in Singapore; the frontend proxies API requests over Render's private service network.

## Before creating the Blueprint

1. Rotate the Supabase server secret and database password that were pasted into chat. Also rotate the Clerk secret if it was a real key; this app uses Supabase Auth, not Clerk.
2. In Supabase, open SQL Editor and run `supabase/schema.sql` for the frontend profile/auth tables.
3. Keep the backend database separate. The Blueprint creates Render Postgres for Spring/Flyway, avoiding a collision between the repository's Supabase setup SQL and Spring migrations.

## Create the Render services

1. Sign in to Render and choose **New > Blueprint**.
2. Connect `itsCodeTide/cloudpay` and select branch `version-2`.
3. Confirm Render detects the repository-root `render.yaml`.
4. When prompted for `SUPABASE_SECRET_KEY`, enter the newly rotated Supabase server secret. Do not paste the old exposed value.
5. Review the resources and create the Blueprint. The database is configured as Free for a no-cost demo; Render Free Postgres expires after 30 days. Upgrade the database before then if you need the data to persist.
6. Wait for `cloudpay-api` and `cloudpay-web` to finish deploying. If a deployment fails, open that service's Logs and fix startup, migration, or configuration errors before continuing.

The Supabase URL and publishable key are public client configuration and are included in the Blueprint. Clerk and Razorpay are not needed for the current Supabase login and synthetic wallet sandbox. The Supabase database connection values you pasted are not used by this Blueprint; Render Postgres supplies backend persistence. Supabase recommends checking connection mode and IPv4/IPv6 support when connecting external hosts to its direct database endpoint.

## Finish Supabase Auth setup

After the frontend deploys, copy its `https://...onrender.com` URL. In Supabase **Authentication > URL Configuration**, set that as the Site URL and add `https://<your-cloudpay-web-domain>/auth/callback` to Redirect URLs. Add a wildcard preview redirect only if you enable preview deployments.

Check these URLs:

- Frontend: `https://<your-cloudpay-web-domain>/`
- Backend health: `https://<your-cloudpay-api-domain>/actuator/health`
- Backend API docs: `https://<your-cloudpay-api-domain>/swagger-ui.html`

The frontend Blueprint sets its backend API address through Render's private service reference. Its proxy adds the internal HTTP scheme automatically. The backend CORS origin is set to `https://cloudpay-web-rh2d.onrender.com` for the current Render resource. If Render assigns a different public hostname, update `CORS_ALLOWED_ORIGINS` in the API service to the exact frontend origin.

`DEMO_MODE=true` enables synthetic sandbox activity only. It does not settle real UPI payments. Razorpay routes remain disabled. Free Render web services can spin down when idle and free Postgres expires after 30 days; this setup is for a demo, not production financial traffic.

Render Blueprint references: [Blueprint YAML](https://render.com/docs/blueprint-spec), [Free instance limitations](https://render.com/docs/free). Supabase database connection guidance: [Connect to Postgres](https://supabase.com/docs/guides/database/connecting-to-postgres).
