# Deploy CloudPay on Render with Supabase and Clerk

The root `render.yaml` defines two services on `version-2`: the Next.js frontend and Spring Boot API. PostgreSQL is hosted by Supabase; the Blueprint does not create a Render database. The web service calls the API over Render's private network.

## 1. Rotate exposed credentials

The Supabase secret key, Supabase database password, and Clerk secret key pasted into chat should be considered exposed. Rotate each in its provider dashboard and use only the replacement values in Render. Never commit those values or put them in `NEXT_PUBLIC_*` variables.

## 2. Prepare Supabase

In the Supabase SQL Editor, run `supabase/schema.sql`. For an existing CloudPay database, apply the Clerk identity migration in `supabase/clerk_auth_migration.sql` as well. Spring/Flyway creates its tables in the separate `cloudpay` schema; the Supabase profile integration uses `public.users`.

Open **Project Settings > Database > Connect** and select the **Session pooler**. Render services use IPv4, while the direct Supabase database endpoint may be IPv6-only. Set these values on `cloudpay-api`:

```text
SUPABASE_DB_URL=jdbc:postgresql://<session-pooler-host>:5432/postgres?sslmode=require
SUPABASE_DB_USER=postgres.mgkihqlucrzghwzicptd
SUPABASE_DB_PASSWORD=<rotated-database-password>
```

Use the session pooler's host shown in your dashboard. Do not use the direct `db.<project-ref>.supabase.co` host for Render if it is unavailable over IPv4. Flyway runs at API startup.

## 3. Configure Clerk

The supplied publishable key identifies the Clerk development instance `steady-dinosaur-2443.clerk.accounts.dev`; verify it still matches the instance you intend to use. Set `CLERK_SECRET_KEY` on the frontend using a newly rotated Clerk secret.

The backend requires user profile claims in Clerk session JWTs. In Clerk Dashboard, open **Sessions > Customize session token** and set the claims to:

```json
{
  "email": "{{user.primary_email_address}}",
  "full_name": "{{user.full_name}}",
  "phone": "{{user.primary_phone_number}}"
}
```

Save the template, then sign out and sign in again so the browser receives a token with the new claims. The app's sign-in and sign-up pages use Clerk. Supabase Auth is not used for identity.

## 4. Create or sync the Blueprint

For a new deployment, choose **New > Blueprint**, connect `itsCodeTide/cloudpay`, and select `version-2`. Enter the three database values above and `SUPABASE_SECRET_KEY` / `CLERK_SECRET_KEY` when Render prompts for secrets.

For already-created `cloudpay-api-kdfx` and `cloudpay-web-kdfx` services, Render does not overwrite existing `sync:false` values during Blueprint sync. Set or verify these manually in each service's **Environment** page:

- `cloudpay-api`: `SUPABASE_DB_URL`, `SUPABASE_DB_USER=postgres.mgkihqlucrzghwzicptd`, `SUPABASE_DB_PASSWORD`.
- `cloudpay-web`: `SUPABASE_SECRET_KEY`, `CLERK_SECRET_KEY`.

The Blueprint is configured for the `cloudpay-web-kdfx.onrender.com` origin. If Render gives the service another hostname, update `CLERK_AUTHORIZED_PARTIES` on the frontend and `CORS_ALLOWED_ORIGINS` on the API to match it exactly, then redeploy both services.

The old `cloudpay-db-kdfx` Render database from the earlier Blueprint is no longer referenced. Removing a resource from a Blueprint leaves it unmanaged; inspect it and delete it manually in Render only if you confirm it contains no data you need.

## 5. Verify the deployment

- Frontend: `https://cloudpay-web-kdfx.onrender.com/`
- API health: `https://cloudpay-api-kdfx.onrender.com/actuator/health`
- API docs: `https://cloudpay-api-kdfx.onrender.com/swagger-ui.html`

Sign up through Clerk, open the app, and confirm the profile sync finishes. Then try a sandbox wallet transfer between two CloudPay users. `DEMO_MODE=true` creates synthetic ledger activity only; it does not settle real UPI payments. Razorpay remains separate and requires its own test credentials and webhook configuration before use. Render free web services can sleep when idle.

References: [Render Blueprint specification](https://render.com/docs/blueprint-spec), [Render infrastructure as code](https://render.com/docs/infrastructure-as-code), [Supabase Postgres connections](https://supabase.com/docs/guides/database/connecting-to-postgres), [Clerk custom session token claims](https://clerk.com/docs/guides/sessions/customize-session-tokens).
