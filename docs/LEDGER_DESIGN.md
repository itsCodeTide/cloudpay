# Ledger design

`ledger_accounts` identifies wallet liabilities and system accounts. `journal_transactions` is the immutable posting header; `ledger_entries` holds positive integer minor units and a DEBIT/CREDIT side. For a wallet transfer of 1,000 INR, debit the sender wallet liability 100,000 paise and credit the recipient wallet liability 100,000 paise. Their sum balances exactly.

The migration backfills existing nonzero account balances with a system cash asset debit and wallet liability credit. Newly inserted bank-account rows receive a wallet ledger account. Updates and deletes of posted journal headers and entries are rejected by PostgreSQL triggers. A deferred constraint trigger rejects any journal with fewer than two lines or unequal debit and credit totals.

Legacy `bank_accounts.balance` remains a projection for compatibility. It is changed under the same row locks and transaction as the ledger, but a complete projection rebuild/integrity endpoint is still pending. The current schema does not yet implement automatic reversal journals or currency-aware scale metadata.
