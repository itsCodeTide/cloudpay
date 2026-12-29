# Reconciliation

Flyway V8 adds run and item tables for provider references, gross/fee/net minor-unit amounts, status, difference, evidence and reviewer comments. A future matcher should match internal intent/order/payment references, validate currency and amount, identify duplicates and missing records, and retain evidence. It must not mutate journal rows to force a match; corrections require explicit adjustment journals.

Import parsing, matching, discrepancy resolution and reporting APIs are not yet implemented.
