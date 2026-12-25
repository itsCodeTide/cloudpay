# Security

Supabase access tokens are validated by Spring's OAuth2 resource server using configured issuer and JWKS. Existing resource endpoints require authentication; account and transaction ownership checks exist in existing services. The transfer path verifies the transaction PIN and locks both account rows. Frontend transfer and QR payment handlers forward requests to Spring; they no longer write financial rows through Supabase.

Legacy email-only Google token minting and unverified JWT payload parsing were removed. Google sign-in must use the Supabase OAuth callback. New profile creation no longer creates an account with an arbitrary demo balance; any funding must be explicit sandbox ledger activity.

Razorpay routes fail closed with 503. Do not set provider secrets expecting current checkout to work. Never put a service-role key, JWT signing secret, Razorpay secret or PIN in a `NEXT_PUBLIC_*` variable or repository.

Gaps: role claims are not mapped into a complete role hierarchy, PIN attempt/cooldown control is not implemented on the backend, API rate limiting is not wired to Redis, a server-side provider webhook verifier is absent, and deployment secrets/headers/container profiles require review. The app is an educational sandbox, not a regulated payment service.
