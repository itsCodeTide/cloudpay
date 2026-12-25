# API

The Spring API base path is `/api/v1`. Existing routes cover auth, user profile and PIN, bank-account management, transfers/history, QR and dashboard/admin summaries. OpenAPI is generated at `/v3/api-docs`; Swagger UI is at `/swagger-ui.html`.

Next.js route handlers for `POST /api/transactions/send`, `POST /api/qr/pay`, and `GET /api/transactions` forward to the Spring API and preserve the bearer token. They do not implement financial operations. The complete merchant, payment-intent, refund, reconciliation and ledger-inspection endpoint set from the larger target specification is not available yet.
