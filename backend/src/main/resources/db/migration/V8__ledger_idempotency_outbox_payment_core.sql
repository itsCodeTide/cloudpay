-- Additive financial core. Existing profiles, bank accounts and transactions remain intact.
CREATE TABLE ledger_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    account_code VARCHAR(120) NOT NULL UNIQUE,
    account_type VARCHAR(20) NOT NULL CHECK (account_type IN ('ASSET','LIABILITY','REVENUE','EXPENSE','EQUITY')),
    owner_user_id UUID REFERENCES users(id) ON DELETE RESTRICT,
    wallet_account_id UUID UNIQUE REFERENCES bank_accounts(id) ON DELETE RESTRICT,
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','SUSPENDED','CLOSED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK ((wallet_account_id IS NOT NULL AND owner_user_id IS NOT NULL) OR wallet_account_id IS NULL)
);

CREATE TABLE journal_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    journal_ref VARCHAR(100) NOT NULL UNIQUE,
    transaction_type VARCHAR(40) NOT NULL,
    source_reference VARCHAR(100),
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    status VARCHAR(16) NOT NULL DEFAULT 'POSTED' CHECK (status IN ('POSTED','REVERSED')),
    reversal_of UUID REFERENCES journal_transactions(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE ledger_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    journal_id UUID NOT NULL REFERENCES journal_transactions(id) ON DELETE RESTRICT,
    account_id UUID NOT NULL REFERENCES ledger_accounts(id) ON DELETE RESTRICT,
    entry_side VARCHAR(6) NOT NULL CHECK (entry_side IN ('DEBIT','CREDIT')),
    amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_ledger_entries_account_created ON ledger_entries(account_id, created_at DESC);
CREATE INDEX idx_ledger_entries_journal ON ledger_entries(journal_id);

CREATE TABLE idempotency_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    idempotency_key VARCHAR(128) NOT NULL,
    request_hash CHAR(64) NOT NULL,
    endpoint VARCHAR(160) NOT NULL,
    status VARCHAR(16) NOT NULL CHECK (status IN ('IN_PROGRESS','COMPLETED','FAILED')),
    response_status INTEGER,
    response_body JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL,
    UNIQUE(user_id, endpoint, idempotency_key)
);

CREATE TABLE payment_intents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    merchant_id UUID,
    amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    status VARCHAR(24) NOT NULL DEFAULT 'CREATED' CHECK (status IN ('CREATED','PENDING','AUTHORIZED','CAPTURED','FAILED','CANCELLED','EXPIRED','REFUND_PENDING','PARTIALLY_REFUNDED','REFUNDED')),
    description VARCHAR(255),
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE payment_state_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_intent_id UUID NOT NULL REFERENCES payment_intents(id) ON DELETE RESTRICT,
    previous_state VARCHAR(24),
    new_state VARCHAR(24) NOT NULL,
    actor VARCHAR(120) NOT NULL,
    reason VARCHAR(255),
    provider_reference VARCHAR(120),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE payment_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_intent_id UUID NOT NULL REFERENCES payment_intents(id) ON DELETE RESTRICT,
    provider VARCHAR(32) NOT NULL,
    provider_order_id VARCHAR(120),
    provider_payment_id VARCHAR(120),
    status VARCHAR(24) NOT NULL,
    amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(provider, provider_payment_id)
);

CREATE TABLE webhook_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider VARCHAR(32) NOT NULL,
    provider_event_id VARCHAR(160) NOT NULL,
    event_type VARCHAR(120) NOT NULL,
    payload JSONB NOT NULL,
    processing_status VARCHAR(20) NOT NULL DEFAULT 'RECEIVED' CHECK (processing_status IN ('RECEIVED','PROCESSING','PROCESSED','FAILED')),
    attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    last_error VARCHAR(500),
    received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    processed_at TIMESTAMPTZ,
    UNIQUE(provider, provider_event_id)
);
CREATE TABLE outbox_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aggregate_type VARCHAR(80) NOT NULL,
    aggregate_id UUID NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    payload JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    published_at TIMESTAMPTZ,
    attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    last_error VARCHAR(500)
);
CREATE INDEX idx_outbox_pending ON outbox_events(created_at) WHERE published_at IS NULL;

-- Backfill a user-owned ledger account and opening journal for every existing demo account.
INSERT INTO ledger_accounts(account_code, account_type, owner_user_id, wallet_account_id, currency)
SELECT 'WALLET:' || b.id::text, 'LIABILITY', b.user_id, b.id, b.currency
FROM bank_accounts b ON CONFLICT (wallet_account_id) DO NOTHING;

INSERT INTO ledger_accounts(account_code, account_type, currency)
VALUES ('SYSTEM:OPENING_CASH:INR','ASSET','INR') ON CONFLICT (account_code) DO NOTHING;

DO $$
DECLARE r RECORD; journal UUID; user_account UUID; equity_account UUID;
BEGIN
  SELECT id INTO equity_account FROM ledger_accounts WHERE account_code='SYSTEM:OPENING_CASH:INR';
  FOR r IN SELECT b.id, b.balance, b.currency FROM bank_accounts b WHERE b.balance > 0 LOOP
    SELECT id INTO user_account FROM ledger_accounts WHERE wallet_account_id=r.id;
    journal := gen_random_uuid();
    INSERT INTO journal_transactions(id,journal_ref,transaction_type,source_reference,currency)
    VALUES (journal,'OPENING:' || r.id::text,'OPENING_BALANCE',r.id::text,r.currency);
    INSERT INTO ledger_entries(journal_id,account_id,entry_side,amount_minor,currency)
    VALUES (journal,equity_account,'DEBIT',round(r.balance*100)::bigint,r.currency),
           (journal,user_account,'CREDIT',round(r.balance*100)::bigint,r.currency);
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION create_wallet_ledger_account() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO ledger_accounts(account_code,account_type,owner_user_id,wallet_account_id,currency)
  VALUES ('WALLET:' || NEW.id::text,'LIABILITY',NEW.user_id,NEW.id,NEW.currency)
  ON CONFLICT (wallet_account_id) DO NOTHING;
  RETURN NEW;
END;
$$;
CREATE TRIGGER bank_account_ledger_account AFTER INSERT ON bank_accounts
FOR EACH ROW EXECUTE FUNCTION create_wallet_ledger_account();

CREATE OR REPLACE FUNCTION prevent_ledger_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Ledger journals and entries are immutable; post a reversal or adjustment';
END;
$$;
CREATE TRIGGER ledger_entries_immutable BEFORE UPDATE OR DELETE ON ledger_entries FOR EACH ROW EXECUTE FUNCTION prevent_ledger_mutation();
CREATE TRIGGER journal_transactions_immutable BEFORE UPDATE OR DELETE ON journal_transactions FOR EACH ROW EXECUTE FUNCTION prevent_ledger_mutation();

CREATE OR REPLACE FUNCTION check_journal_balanced() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE target_id UUID; debit_total NUMERIC; credit_total NUMERIC; entry_count INTEGER;
BEGIN
  target_id := COALESCE(NEW.journal_id, OLD.journal_id);
  SELECT count(*), COALESCE(sum(amount_minor) FILTER (WHERE entry_side='DEBIT'),0),
         COALESCE(sum(amount_minor) FILTER (WHERE entry_side='CREDIT'),0)
    INTO entry_count,debit_total,credit_total FROM ledger_entries WHERE journal_id=target_id;
  IF entry_count < 2 OR debit_total <> credit_total THEN
    RAISE EXCEPTION 'Journal % is not balanced (debits %, credits %)', target_id, debit_total, credit_total;
  END IF;
  RETURN NULL;
END;
$$;
CREATE CONSTRAINT TRIGGER ledger_journal_balanced AFTER INSERT ON ledger_entries
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_journal_balanced();

CREATE TABLE refunds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_intent_id UUID NOT NULL REFERENCES payment_intents(id) ON DELETE RESTRICT,
    amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    status VARCHAR(16) NOT NULL DEFAULT 'CREATED' CHECK (status IN ('CREATED','PENDING','PROCESSED','FAILED','CANCELLED')),
    provider_refund_id VARCHAR(120),
    idempotency_key VARCHAR(128) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(payment_intent_id,idempotency_key),
    UNIQUE(provider_refund_id)
);

CREATE TABLE reconciliation_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider VARCHAR(32) NOT NULL,
    source_name VARCHAR(255) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'RUNNING',
    started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ,
    summary JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE TABLE reconciliation_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id UUID NOT NULL REFERENCES reconciliation_runs(id) ON DELETE RESTRICT,
    internal_reference VARCHAR(120),
    provider_reference VARCHAR(120),
    gross_amount_minor BIGINT,
    fee_amount_minor BIGINT,
    net_amount_minor BIGINT,
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    match_status VARCHAR(24) NOT NULL,
    difference_minor BIGINT NOT NULL DEFAULT 0,
    evidence JSONB NOT NULL DEFAULT '{}'::jsonb,
    resolution_comment VARCHAR(1000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
