# CloudPay Backend

Spring Boot API for CloudPay. Clerk owns credentials and JWT issuance. Supabase Postgres stores the CloudPay profile integration tables, while JPA/Flyway creates backend ledger and payment tables in the `cloudpay` schema.

## Run

1. Copy .env.example to your deployment environment.
2. Set SUPABASE_PUBLISHABLE_KEY.
3. Set SUPABASE_DB_URL, SUPABASE_DB_USER, and SUPABASE_DB_PASSWORD to the connection values from Supabase Dashboard > Connect. Use sslmode=require.
4. Run mvn spring-boot:run from this directory.

The API is available at http://localhost:8080/api/v1; Swagger is at http://localhost:8080/swagger-ui.html.

## Security model

- POST /auth/sync validates the Clerk JWT and synchronizes the CloudPay profile.
- Every protected request must carry a Clerk session token.
- Spring Security validates its signature against `CLERK_JWKS_URL` and validates the Clerk issuer.
- Clerk subjects are mapped consistently to UUIDs in the frontend and backend; this UUID is the CloudPay user primary key.
- Passwords are managed by Clerk and never stored by this service. Clerk session tokens must include the `email`, `full_name`, and `phone` claims described in the Render deployment guide.
- The Supabase secret/service-role key is intentionally not used by the backend.

## API

See ../docs/architecture/API.md. Database migrations are in src/main/resources/db/migration.
