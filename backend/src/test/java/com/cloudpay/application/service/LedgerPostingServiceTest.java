package com.cloudpay.application.service;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import java.math.BigDecimal;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class LedgerPostingServiceTest {
    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    private final LedgerPostingService service = new LedgerPostingService(jdbc);

    @Test
    void storesRupeesAsExactPaiseAndWritesJournalAndOutbox() {
        UUID sourceWallet = UUID.randomUUID(), receiverWallet = UUID.randomUUID();
        UUID sourceLedger = UUID.randomUUID(), receiverLedger = UUID.randomUUID();
        when(jdbc.queryForObject(anyString(), eq(UUID.class), eq(sourceWallet))).thenReturn(sourceLedger);
        when(jdbc.queryForObject(anyString(), eq(UUID.class), eq(receiverWallet))).thenReturn(receiverLedger);

        UUID journal = service.postWalletTransfer(sourceWallet, receiverWallet, new BigDecimal("12.34"), "CP-TEST");

        assertNotNull(journal);
        verify(jdbc).update(contains("journal_transactions"), eq(journal), eq("TRANSFER:CP-TEST"), eq("WALLET_TRANSFER"), eq("CP-TEST"));
        verify(jdbc).update(contains("ledger_entries"), eq(journal), eq(sourceLedger), eq(1234L), eq(journal), eq(receiverLedger), eq(1234L));
        verify(jdbc).update(contains("outbox_events"), eq(journal), eq("TRANSFER_COMPLETED"), contains("1234"));
    }

    @Test
    void rejectsValuesNotRepresentableInPaise() {
        assertThrows(ArithmeticException.class, () ->
                service.postWalletTransfer(UUID.randomUUID(), UUID.randomUUID(), new BigDecimal("1.001"), "CP-TEST"));
        verifyNoInteractions(jdbc);
    }

    @Test
    void sandboxOpeningIsAConfiguredServerSideBalancedPosting() {
        UUID wallet = UUID.randomUUID(), user = UUID.randomUUID();
        UUID walletLedger = UUID.randomUUID(), fundingLedger = UUID.randomUUID();
        when(jdbc.queryForObject(contains("wallet_account_id"), eq(UUID.class), eq(wallet))).thenReturn(walletLedger);
        when(jdbc.queryForObject(contains("SYSTEM:OPENING_CASH:INR"), eq(UUID.class))).thenReturn(fundingLedger);

        service.postSandboxOpening(wallet, user, 500000);

        verify(jdbc).update(contains("journal_transactions"), any(UUID.class), eq("SANDBOX_OPENING:" + user), eq("SANDBOX_OPENING"), eq(wallet.toString()));
        verify(jdbc).update(contains("ledger_entries"), any(UUID.class), eq(fundingLedger), eq(500000L), any(UUID.class), eq(walletLedger), eq(500000L));
    }
}
