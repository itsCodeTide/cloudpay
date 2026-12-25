# CloudPay REST API

Base URL: http://localhost:8080/api/v1
Swagger UI: http://localhost:8080/swagger-ui.html

Protected endpoints require Authorization: Bearer <Clerk session token>. Tokens are issued by Clerk; the API verifies their signature with Clerk JWKS and validates the issuer. Configure session claims `email`, `full_name`, and `phone` in Clerk as described in the Render deployment guide.

## Auth

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | /auth/sync | User | Create or update the CloudPay profile for the authenticated Clerk user |

Clerk handles sign-in, sign-up, verification, and session refresh. CloudPay derives its internal UUID consistently from the Clerk subject.

## User and banking

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | /users/me | User | Current profile |
| PUT | /users/me | User | Update name and phone |
| POST | /users/upi-id | User | Generate a unique UPI ID |
| POST | /bank-accounts | User | Add a bank account |
| GET | /bank-accounts | User | List masked accounts |
| GET | /bank-accounts/balance | User | Primary account balance |
| GET | /dashboard | User | Balance and monthly analytics |

## Payments and QR

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | /transactions/send | User | Transfer to a receiver UPI ID |
| POST | /transactions/receive | User | Simulate an incoming transfer from a sender UPI ID |
| GET | /transactions | User | Paginated transaction history |
| GET | /transactions/{id} | User | Owned transaction details |
| GET | /qr/generate | User | Generate a CloudPay payment deep link |
| POST | /qr/pay | User | Pay a QR deep link |
| GET | /notifications | User | User notifications |
| PATCH | /notifications/{id}/read | User | Mark a notification read |

## Admin

Admin access is based on the role stored in the CloudPay user profile table.

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | /admin/dashboard | Admin | Platform KPIs |
| GET | /admin/analytics/transactions | Admin | Transaction analytics summary |

## Error response

{
  "timestamp": "2026-10-05T10:42:00Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Insufficient balance",
  "path": "/api/v1/transactions/send"
}
