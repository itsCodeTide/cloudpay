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
}
