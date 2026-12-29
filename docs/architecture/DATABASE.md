# Database design

## Schema ownership

The backend schema is PostgreSQL managed by ordered Flyway migrations in `backend/src/main/resources/db/migration/`. `supabase/schema.sql` separately provisions Supabase `public` tables and Row Level Security policies for Supabase-backed app flows. These scripts can describe overlapping profile/account concepts; do not assume one automatically migrates the other. Confirm the runtime datasource and schema search path before applying changes.

## Main entities

```mermaid
erDiagram
  users ||--o{ bank_accounts : owns
  users ||--o{ transactions : sends_or_receives
  users ||--o{ notifications : receives
  users ||--o{ user_profile_history : has
  users ||--o{ user_security_events : has
  users ||--o{ user_settings : configures
  bank_accounts ||--o| ledger_accounts : maps_to
  journal_transactions ||--|{ ledger_entries : contains
  ledger_accounts ||--o{ ledger_entries : posts
  users ||--o{ idempotency_records : scopes
  users ||--o{ payment_intents : initiates
  payment_intents ||--o{ payment_attempts : has
  payment_intents ||--o{ payment_state_history : records
  payment_intents ||--o{ refunds : may_have
  reconciliation_runs ||--o{ reconciliation_items : contains
```

### Profile, wallet and history

| Table | Purpose |
|---|---|
| `users` | CloudPay profile, role, UPI identity, KYC state and transaction PIN hash; identity provider owns login credentials |
| `bank_accounts` | Linked/sandbox wallet accounts, UPI details and current INR balance projection |
| `transactions` | User-facing transfer history with sender/receiver, amount, reference and status |
| `notifications` | User-visible payment/profile messages and read state |
| `user_profile_history` | Profile change snapshots without password/PIN plaintext |
| `user_security_events` | PIN change/security audit metadata; never plaintext PINs |
| `user_settings` | User preferences |
| `bank_account_history` | Masked linked-account history |
| `kyc_verifications` | KYC submissions and provider/reference state |
| `referrals`, `rewards_ledger` | Referral and reward groundwork |

### Accounting and payment orchestration

| Table | Purpose |
|---|---|
| `ledger_accounts` | Chart of accounts; wallet liability accounts link to a `bank_accounts` row |
| `journal_transactions` | Immutable accounting journal header with unique reference and reversal linkage |
| `ledger_entries` | Immutable debit/credit rows in integer minor units |
| `idempotency_records` | User/endpoint/key uniqueness, request hash and response snapshot fields |
| `payment_intents`, `payment_state_history`, `payment_attempts` | Payment state and provider attempt groundwork |
| `webhook_events` | Provider event inbox with unique provider/event ID and processing metadata |
| `outbox_events` | Events committed atomically with business writes for later delivery |
| `refunds` | Refund request/status groundwork |
| `reconciliation_runs`, `reconciliation_items` | Import and comparison evidence for provider reconciliation |

## Financial invariants

- All monetary values are INR in the current wallet model. User-facing transfer API amounts are decimal rupees; ledger entries use paise (`BIGINT`). Conversion is exact and rejects more than two decimal places.
- Every posted journal must contain at least two entries and total debits equal total credits. PostgreSQL checks this with a deferred constraint trigger at transaction commit.
- `journal_transactions` and `ledger_entries` reject update/delete. Corrections require a new reversal or adjustment journal.
- Wallet ledger accounts have unique links to wallet accounts. The V8 migration backfills ledger accounts and opening journals from existing account balances.
- Internal transfers update current balance projections and append corresponding ledger rows in one Spring transaction. Reconciliation between projections and ledger remains an operational requirement.
- Financial history uses restrictive foreign keys so deleting a user/account cannot silently erase posted history. Other user-owned data may cascade where the migration defines it.

## Transfer accounting example

For an authorized sandbox payment of ₹125.50 from wallet A to wallet B, the journal uses `12,550` paise:

| Account | Side | Amount |
|---|---|---:|
| Wallet A liability | Debit | 12,550 |
| Wallet B liability | Credit | 12,550 |

The debit and credit balance. `transactions` provides the user-facing record; the journal is the append-only accounting record. The `bank_accounts.balance` values are mutable projections used by existing read/write paths.

## Indexing and constraints

Migrations add unique identifiers for email/UPI/reference and idempotency scopes, a partial unique index for a user's single primary account, and indexes for sender/receiver history, notification inboxes, ledger account timelines, journal lookup and pending outbox scans. Foreign keys carry user/account ownership relationships. SQL constraints validate currency, positive amounts, supported statuses/types and journal entry sides.

## Migration workflow

1. Add a new numbered Flyway migration; do not rewrite a migration already used in an environment.
2. Make schema changes additive where possible and define data backfills explicitly.
3. Keep application entity/repository changes aligned with the migration.
4. Check fresh database startup and upgrades from existing data in the relevant backend workflow before deploying.
5. For ledger corrections, write compensating journals rather than editing historic entries.

## Boundaries and cautions

- `supabase/schema.sql` is a second schema artifact in `public`; align RLS policies and backend ownership checks when changing those tables.
- The V8 payment/refund/reconciliation tables are persistence groundwork. They do not imply provider execution or complete business workflows.
- Account numbers and KYC evidence are sensitive. Store only what a sandbox flow needs, mask API responses, restrict access and use provider tokenization/encryption for any real integration.
- The current model is educational. It is not a regulated payment ledger or a substitute for bank/UPI settlement controls.
