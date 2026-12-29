# Database

Flyway migrations V1–V7 create and evolve the existing users, bank accounts, transactions, notifications, profile and security history model. V8 is additive: it creates ledger accounts, immutable journals and entries, idempotency records, payment-intent/attempt/history tables, refund/webhook/outbox tables and reconciliation runs/items. It backfills opening journals from existing nonzero account balances and creates ledger accounts for new bank accounts.

Financial values in the new ledger/payment core use integer minor units and ISO currency codes. Existing compatibility tables still use `NUMERIC(15,2)` and `CHAR(3)` constrained to INR. See `backend/src/main/resources/db/migration/V8__ledger_idempotency_outbox_payment_core.sql` for constraints and indexes.
