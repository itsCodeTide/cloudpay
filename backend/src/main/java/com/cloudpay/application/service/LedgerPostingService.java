package com.cloudpay.application.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import java.math.BigDecimal;
import java.util.UUID;

/** Persists immutable, balanced minor-unit journal entries in the caller's database transaction. */
@Service
public class LedgerPostingService {
    private final JdbcTemplate jdbc;

    public LedgerPostingService(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public UUID postWalletTransfer(UUID sourceWalletId, UUID destinationWalletId,
                                   BigDecimal amount, String transactionReference) {
        long minor = amount.movePointRight(2).longValueExact();
        UUID sourceLedgerId = findWalletLedgerAccount(sourceWalletId);
        UUID destinationLedgerId = findWalletLedgerAccount(destinationWalletId);
        UUID journalId = UUID.randomUUID();
        jdbc.update("insert into journal_transactions(id,journal_ref,transaction_type,source_reference,currency) values (?,?,?,?, 'INR')",
                journalId, "TRANSFER:" + transactionReference, "WALLET_TRANSFER", transactionReference);
        jdbc.update("insert into ledger_entries(journal_id,account_id,entry_side,amount_minor,currency) values (?,?, 'DEBIT',?,'INR'),(?,?, 'CREDIT',?,'INR')",
                journalId, sourceLedgerId, minor, journalId, destinationLedgerId, minor);
        String payload = "{\"transactionReference\":\"" + transactionReference + "\",\"amountMinor\":" + minor + "}";
        jdbc.update("insert into outbox_events(aggregate_type,aggregate_id,event_type,payload) values ('TRANSFER',?,?,cast(? as jsonb))",
                journalId, "TRANSFER_COMPLETED", payload);
        return journalId;
    }

    /** One-time, server-configured synthetic opening credit for a demo user's first wallet. */
    public UUID postSandboxOpening(UUID walletId, UUID userId, long amountMinor) {
        if (amountMinor <= 0) throw new IllegalArgumentException("Sandbox opening amount must be positive");
        UUID walletLedgerId = findWalletLedgerAccount(walletId);
        UUID fundingLedgerId = jdbc.queryForObject("select id from ledger_accounts where account_code = 'SYSTEM:OPENING_CASH:INR'",
                UUID.class);
        UUID journalId = UUID.randomUUID();
        jdbc.update("insert into journal_transactions(id,journal_ref,transaction_type,source_reference,currency) values (?,?,?,?, 'INR')",
                journalId, "SANDBOX_OPENING:" + userId, "SANDBOX_OPENING", walletId.toString());
        jdbc.update("insert into ledger_entries(journal_id,account_id,entry_side,amount_minor,currency) values (?,?, 'DEBIT',?,'INR'),(?,?, 'CREDIT',?,'INR')",
                journalId, fundingLedgerId, amountMinor, journalId, walletLedgerId, amountMinor);
        String payload = "{\"userId\":\"" + userId + "\",\"walletId\":\"" + walletId + "\",\"amountMinor\":" + amountMinor + "}";
        jdbc.update("insert into outbox_events(aggregate_type,aggregate_id,event_type,payload) values ('WALLET',?,?,cast(? as jsonb))",
                walletId, "SANDBOX_WALLET_OPENED", payload);
        return journalId;
    }

    private UUID findWalletLedgerAccount(UUID walletId) {
        return jdbc.queryForObject("select id from ledger_accounts where wallet_account_id = ? and status = 'ACTIVE'",
                UUID.class, walletId);
    }
}
