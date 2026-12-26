package com.shopethethao.modules.payments;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.support.TransactionCallback;
import org.springframework.transaction.support.TransactionTemplate;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.shopethethao.dto.UpdateStatusRequest;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.cancelReason.CancelReasonDAO;
import com.shopethethao.modules.detailed_invoices.DetailedInvoices;
import com.shopethethao.modules.detailed_invoices.DetailedInvoicesDAO;
import com.shopethethao.modules.invoices.Invoice;
import com.shopethethao.modules.invoices.InvoiceDAO;
import com.shopethethao.modules.invoices.InvoiceStatus;
import com.shopethethao.modules.productSizes.ProductSize;
import com.shopethethao.modules.productSizes.ProductSizeDAO;
import com.shopethethao.modules.vouchers.Voucher;
import com.shopethethao.modules.vouchers.VoucherDAO;
import com.shopethethao.service.OrderCheckoutService;

@ExtendWith(MockitoExtension.class)
class PaymentModuleTest {

    private static final String TEST_SECRET = "test-sepay-hmac-secret-key-2026";
    private static final String TEST_API_KEY = "test-sepay-api-key-2026";

    @Mock private PaymentDAO paymentDAO;
    @Mock private PaymentEventDAO paymentEventDAO;
    @Mock private InvoiceDAO invoiceDAO;
    @Mock private DetailedInvoicesDAO detailedInvoicesDAO;
    @Mock private ProductSizeDAO productSizeDAO;
    @Mock private TransactionTemplate transactionTemplate;
    @Mock private VoucherDAO voucherDAO;

    private PaymentProperties properties;
    private SePayPaymentProvider sePayProvider;
    private PaymentProviderRegistry registry;
    private PaymentService paymentService;

    private Account owner;
    private Invoice onlineInvoice;
    private Payment pendingPayment;

    @BeforeEach
    void setUp() {
        properties = new PaymentProperties();
        properties.setMockEnabled(false);
        properties.setExpiryMinutes(15);
        properties.setWebhookMaxDriftSeconds(300);
        properties.getSepay().setEnabled(true);
        properties.getSepay().setBankCode("MBBank");
        properties.getSepay().setBankDisplayName("MBBank");
        properties.getSepay().setAccountNumber("0123456789");
        properties.getSepay().setAccountName("NGUYEN HOANG DINH");
        properties.getSepay().setWebhookSecret(TEST_SECRET);

        sePayProvider = new SePayPaymentProvider(properties, new ObjectMapper());
        registry = new PaymentProviderRegistry(List.of(sePayProvider));
        paymentService = new PaymentService(
                properties, registry, paymentDAO, paymentEventDAO,
                invoiceDAO, detailedInvoicesDAO, productSizeDAO, transactionTemplate);
        ReflectionTestUtils.setField(paymentService, "voucherDAO", voucherDAO);

        owner = new Account();
        owner.setId("user-owner");
        owner.setFullname("Nguyen Van Mua");
        owner.setEmail("owner@stylestore.vn");
        owner.setStatus(1);

        onlineInvoice = new Invoice();
        onlineInvoice.setId(59);
        onlineInvoice.setUser(owner);
        onlineInvoice.setRecipientName("Nguyen Van Mua");
        onlineInvoice.setSubtotal(new BigDecimal("500000.00"));
        onlineInvoice.setDiscountAmount(BigDecimal.ZERO);
        onlineInvoice.setShippingFee(BigDecimal.ZERO);
        onlineInvoice.setTotalAmount(new BigDecimal("500000.00"));
        onlineInvoice.setPaymentMethod("BANK_TRANSFER");
        onlineInvoice.setPaymentStatus("PENDING");
        onlineInvoice.setStatus(InvoiceStatus.PENDING);

        pendingPayment = new Payment();
        pendingPayment.setId(1L);
        pendingPayment.setInvoiceId(59);
        pendingPayment.setUserId("user-owner");
        pendingPayment.setPaymentCode("SS0005901");
        pendingPayment.setProvider("SEPAY");
        pendingPayment.setMethod("BANK_TRANSFER");
        pendingPayment.setAmount(new BigDecimal("500000.00"));
        pendingPayment.setCurrency("VND");
        pendingPayment.setStatus(PaymentStatus.PENDING);
        pendingPayment.setExpiresAt(LocalDateTime.now().plusMinutes(15));
    }

    private void stubTransactionTemplate() {
        when(transactionTemplate.execute(any())).thenAnswer(inv -> {
            TransactionCallback<?> cb = inv.getArgument(0);
            return cb.doInTransaction(null);
        });
        lenient().doAnswer(inv -> {
            java.util.function.Consumer<org.springframework.transaction.TransactionStatus> c = inv.getArgument(0);
            c.accept(null);
            return null;
        }).when(transactionTemplate).executeWithoutResult(any());
    }

    private Map<String, String> signSePayHeaders(String rawBody, long epochSeconds) {
        String sig = "sha256=" + PaymentSignatureUtil.hmacSha256Hex(epochSeconds + "." + rawBody, TEST_SECRET);
        return Map.of(
                "X-SePay-Timestamp", String.valueOf(epochSeconds),
                "X-SePay-Signature", sig);
    }

    // ------------------------------------------------------------------
    // 1. SIGNATURE & SECURITY TESTS
    // ------------------------------------------------------------------
    @Test
    void signatureUtil_verifiesValidHmacAndRejectsTamperingOrReplay() {
        long now = Instant.now().getEpochSecond();
        String body = "{\"id\":101,\"transferAmount\":500000,\"content\":\"SS0005901\"}";
        String sig = "sha256=" + PaymentSignatureUtil.hmacSha256Hex(now + "." + body, TEST_SECRET);

        assertTrue(PaymentSignatureUtil.verifySePayHmac(body, String.valueOf(now), sig, TEST_SECRET, now, 300));
        String tampered = body.replace("500000", "1000");
        assertFalse(PaymentSignatureUtil.verifySePayHmac(tampered, String.valueOf(now), sig, TEST_SECRET, now, 300));
        assertFalse(PaymentSignatureUtil.verifySePayHmac(body, String.valueOf(now), sig, "wrong-secret", now, 300));
        assertFalse(PaymentSignatureUtil.verifySePayHmac(body, String.valueOf(now - 600), sig, TEST_SECRET, now, 300));
        assertFalse(PaymentSignatureUtil.verifySePayHmac(body, "not-a-timestamp", sig, TEST_SECRET, now, 300));
        assertTrue(PaymentSignatureUtil.verifySePayApiKey("Apikey " + TEST_API_KEY, TEST_API_KEY));
        assertFalse(PaymentSignatureUtil.verifySePayApiKey("Apikey wrong", TEST_API_KEY));
        assertFalse(PaymentSignatureUtil.verifySePayApiKey("Bearer " + TEST_API_KEY, TEST_API_KEY));
    }

    @Test
    void sePayProvider_failsClosedWhenNoSecretConfigured() {
        properties.getSepay().setWebhookSecret("");
        properties.getSepay().setWebhookApiKey("");

        String raw = "{\"id\":1,\"transferType\":\"in\",\"transferAmount\":500000,\"content\":\"SS0005901\"}";
        PaymentProvider.WebhookParseResult res = sePayProvider.verifyAndParseWebhook(raw, Map.of());
        assertFalse(res.signatureValid());
        assertNotNull(res.rejectionReason());
    }

    @Test
    void sePayProvider_extractsPaymentCodeAndBuildsVietQrUrl() {
        assertEquals("SS0005901", SePayPaymentProvider.extractPaymentCode(null, "NGUYEN VAN A SS0005901 chuyen khoan", null));
        assertEquals("SS0005902", SePayPaymentProvider.extractPaymentCode("SS0005902", "khac", null));
        assertNull(SePayPaymentProvider.extractPaymentCode(null, "chuyen tien an trua", null));

        PaymentProvider.PaymentInstruction instr = sePayProvider.createInstruction(
                new PaymentProvider.PaymentInstructionRequest(
                        59, "SS0005901", new BigDecimal("500000.00"), "StyleStore", LocalDateTime.now().plusMinutes(15)));
        assertFalse(instr.sandbox());
        assertEquals("SEPAY", instr.provider());
        assertTrue(instr.qrUrl().contains("acc=0123456789"));
        assertTrue(instr.qrUrl().contains("bank=MBBank"));
        assertTrue(instr.qrUrl().contains("amount=500000"));
        assertTrue(instr.qrUrl().contains("des=SS0005901"));
    }

    @Test
    void sePayProvider_webhookApiKeyFallbackWorksAndRejectsBadKey() {
        properties.getSepay().setWebhookSecret("");
        properties.getSepay().setWebhookApiKey(TEST_API_KEY);
        String raw = "{\"id\":888,\"transferType\":\"in\",\"transferAmount\":500000,\"content\":\"SS0005901\"}";

        assertTrue(sePayProvider.verifyAndParseWebhook(raw, Map.of("Authorization", "Apikey " + TEST_API_KEY)).signatureValid());
        assertFalse(sePayProvider.verifyAndParseWebhook(raw, Map.of("Authorization", "Apikey bad-key")).signatureValid());
    }

    // ------------------------------------------------------------------
    // 2. STATE MACHINE TESTS
    // ------------------------------------------------------------------
    @Test
    void paymentStatus_enforcesStrictTransitions() {
        assertTrue(PaymentStatus.PENDING.canTransitionTo(PaymentStatus.PROCESSING));
        assertTrue(PaymentStatus.PENDING.canTransitionTo(PaymentStatus.PAID));
        assertTrue(PaymentStatus.PENDING.canTransitionTo(PaymentStatus.EXPIRED));
        assertTrue(PaymentStatus.PROCESSING.canTransitionTo(PaymentStatus.PAID));
        assertTrue(PaymentStatus.PAID.canTransitionTo(PaymentStatus.REFUNDED));

        assertFalse(PaymentStatus.PAID.canTransitionTo(PaymentStatus.FAILED));
        assertFalse(PaymentStatus.PAID.canTransitionTo(PaymentStatus.PENDING));
        assertFalse(PaymentStatus.PAID.canTransitionTo(PaymentStatus.EXPIRED));
        assertFalse(PaymentStatus.EXPIRED.canTransitionTo(PaymentStatus.PAID));
        assertFalse(PaymentStatus.CANCELLED.canTransitionTo(PaymentStatus.PAID));
        assertFalse(PaymentStatus.REFUNDED.canTransitionTo(PaymentStatus.PAID));
    }

    // ------------------------------------------------------------------
    // 3. WEBHOOK PROCESSING, IDEMPOTENCY & ANOMALY TESTS
    // ------------------------------------------------------------------
    @Test
    void handleSePayWebhook_validSignatureMarksPaidAndConfirmsInvoice() {
        stubTransactionTemplate();
        String raw = "{\"id\":9001,\"gateway\":\"MBBank\",\"accountNumber\":\"0123456789\","
                + "\"code\":\"SS0005901\",\"content\":\"SS0005901\",\"transferType\":\"in\","
                + "\"transferAmount\":500000,\"referenceCode\":\"FT260001\"}";
        Map<String, String> headers = signSePayHeaders(raw, Instant.now().getEpochSecond());

        when(paymentEventDAO.existsByProviderAndProviderEventId("SEPAY", "9001")).thenReturn(false);
        when(paymentDAO.findByPaymentCodeIgnoreCase("SS0005901")).thenReturn(Optional.of(pendingPayment));
        when(paymentDAO.findByPaymentCodeForUpdate("SS0005901")).thenReturn(Optional.of(pendingPayment));
        when(invoiceDAO.findByIdForUpdate(59)).thenReturn(Optional.of(onlineInvoice));
        when(paymentDAO.existsByProviderAndProviderTxId("SEPAY", "9001")).thenReturn(false);

        PaymentService.WebhookOutcome outcome = paymentService.handleSePayWebhook(raw, headers);

        assertEquals(200, outcome.httpStatus());
        assertTrue(outcome.success());
        assertEquals("PAID", outcome.status());
        assertEquals(PaymentStatus.PAID, pendingPayment.getStatus());
        assertEquals("9001", pendingPayment.getProviderTxId());
        assertEquals("FT260001", pendingPayment.getProviderReference());
        assertEquals("PAID", onlineInvoice.getPaymentStatus());
        assertEquals(InvoiceStatus.CONFIRMED, onlineInvoice.getStatus());
        assertNotNull(onlineInvoice.getPaidAt());
        verify(paymentDAO).save(pendingPayment);
        verify(invoiceDAO).save(onlineInvoice);
    }

    @Test
    void handleSePayWebhook_invalidSignatureReturns401AndLeavesUnpaid() {
        String raw = "{\"id\":9002,\"content\":\"SS0005901\",\"transferType\":\"in\",\"transferAmount\":500000}";
        Map<String, String> badHeaders = Map.of(
                "X-SePay-Timestamp", String.valueOf(Instant.now().getEpochSecond()),
                "X-SePay-Signature", "sha256=deadbeef");

        PaymentService.WebhookOutcome outcome = paymentService.handleSePayWebhook(raw, badHeaders);

        assertEquals(401, outcome.httpStatus());
        assertFalse(outcome.success());
        assertEquals(PaymentStatus.PENDING, pendingPayment.getStatus());
        verify(paymentDAO, never()).save(any());
        verify(invoiceDAO, never()).save(any());
    }

    @Test
    void handleSePayWebhook_duplicateAndReplayedWebhooksAreIgnoredIdempotently() {
        stubTransactionTemplate();
        String raw = "{\"id\":9003,\"content\":\"SS0005901\",\"transferType\":\"in\",\"transferAmount\":500000}";
        Map<String, String> headers = signSePayHeaders(raw, Instant.now().getEpochSecond());

        when(paymentEventDAO.existsByProviderAndProviderEventId("SEPAY", "9003")).thenReturn(true);
        PaymentService.WebhookOutcome dupA = paymentService.handleSePayWebhook(raw, headers);
        assertEquals(200, dupA.httpStatus());
        assertEquals("DUPLICATE_IGNORED", dupA.status());
        verify(paymentDAO, never()).save(any());

        pendingPayment.setStatus(PaymentStatus.PAID);
        String raw2 = "{\"id\":9004,\"content\":\"SS0005901\",\"transferType\":\"in\",\"transferAmount\":500000}";
        Map<String, String> headers2 = signSePayHeaders(raw2, Instant.now().getEpochSecond());
        when(paymentEventDAO.existsByProviderAndProviderEventId("SEPAY", "9004")).thenReturn(false);
        when(paymentDAO.findByPaymentCodeIgnoreCase("SS0005901")).thenReturn(Optional.of(pendingPayment));
        when(paymentDAO.findByPaymentCodeForUpdate("SS0005901")).thenReturn(Optional.of(pendingPayment));
        when(invoiceDAO.findByIdForUpdate(59)).thenReturn(Optional.of(onlineInvoice));
        when(paymentDAO.existsByProviderAndProviderTxId("SEPAY", "9004")).thenReturn(false);

        PaymentService.WebhookOutcome dupB = paymentService.handleSePayWebhook(raw2, headers2);
        assertEquals(200, dupB.httpStatus());
        assertEquals("DUPLICATE_IGNORED", dupB.status());
        verify(invoiceDAO, never()).save(any());
    }

    @Test
    void handleSePayWebhook_concurrentDuplicateCaughtByDbUniqueConstraint() {
        when(transactionTemplate.execute(any())).thenThrow(new DataIntegrityViolationException("duplicate key"));
        String raw = "{\"id\":9005,\"content\":\"SS0005901\",\"transferType\":\"in\",\"transferAmount\":500000}";
        Map<String, String> headers = signSePayHeaders(raw, Instant.now().getEpochSecond());

        PaymentService.WebhookOutcome outcome = paymentService.handleSePayWebhook(raw, headers);
        assertEquals(200, outcome.httpStatus());
        assertTrue(outcome.success());
        assertEquals("DUPLICATE_IGNORED", outcome.status());
    }

    @Test
    void handleSePayWebhook_amountMismatchMovesToProcessingNotPaid() {
        stubTransactionTemplate();
        String raw = "{\"id\":9006,\"content\":\"SS0005901\",\"transferType\":\"in\",\"transferAmount\":490000,\"referenceCode\":\"FT-LOW\"}";
        Map<String, String> headers = signSePayHeaders(raw, Instant.now().getEpochSecond());

        when(paymentEventDAO.existsByProviderAndProviderEventId("SEPAY", "9006")).thenReturn(false);
        when(paymentDAO.findByPaymentCodeIgnoreCase("SS0005901")).thenReturn(Optional.of(pendingPayment));
        when(paymentDAO.findByPaymentCodeForUpdate("SS0005901")).thenReturn(Optional.of(pendingPayment));
        when(invoiceDAO.findByIdForUpdate(59)).thenReturn(Optional.of(onlineInvoice));
        when(paymentDAO.existsByProviderAndProviderTxId("SEPAY", "9006")).thenReturn(false);

        PaymentService.WebhookOutcome outcome = paymentService.handleSePayWebhook(raw, headers);
        assertEquals(200, outcome.httpStatus());
        assertFalse(outcome.success());
        assertEquals("AMOUNT_MISMATCH", outcome.status());
        assertEquals(PaymentStatus.PROCESSING, pendingPayment.getStatus());
        assertEquals("PENDING", onlineInvoice.getPaymentStatus());
        assertEquals(InvoiceStatus.PENDING, onlineInvoice.getStatus());
    }

    @Test
    void handleSePayWebhook_latePaymentOnCancelledOrderFlagsReview() {
        stubTransactionTemplate();
        pendingPayment.setStatus(PaymentStatus.EXPIRED);
        onlineInvoice.setStatus(InvoiceStatus.CANCELLED);
        onlineInvoice.setPaymentStatus("EXPIRED");

        String raw = "{\"id\":9007,\"content\":\"SS0005901\",\"transferType\":\"in\",\"transferAmount\":500000,\"referenceCode\":\"FT-LATE\"}";
        Map<String, String> headers = signSePayHeaders(raw, Instant.now().getEpochSecond());

        when(paymentEventDAO.existsByProviderAndProviderEventId("SEPAY", "9007")).thenReturn(false);
        when(paymentDAO.findByPaymentCodeIgnoreCase("SS0005901")).thenReturn(Optional.of(pendingPayment));
        when(paymentDAO.findByPaymentCodeForUpdate("SS0005901")).thenReturn(Optional.of(pendingPayment));
        when(invoiceDAO.findByIdForUpdate(59)).thenReturn(Optional.of(onlineInvoice));
        when(paymentDAO.existsByProviderAndProviderTxId("SEPAY", "9007")).thenReturn(false);

        PaymentService.WebhookOutcome outcome = paymentService.handleSePayWebhook(raw, headers);
        assertEquals(200, outcome.httpStatus());
        assertFalse(outcome.success());
        assertEquals("LATE_PAYMENT_REVIEW", outcome.status());
        assertEquals(InvoiceStatus.CANCELLED, onlineInvoice.getStatus());
        assertEquals(PaymentStatus.EXPIRED, pendingPayment.getStatus());
    }

    @Test
    void handleSePayWebhook_ignoresOutboundTransferAndForeignCurrency() {
        stubTransactionTemplate();
        String outbound = "{\"id\":9008,\"content\":\"SS0005901\",\"transferType\":\"out\",\"transferAmount\":500000}";
        PaymentService.WebhookOutcome outRes = paymentService.handleSePayWebhook(
                outbound, signSePayHeaders(outbound, Instant.now().getEpochSecond()));
        assertEquals("IGNORED", outRes.status());

        String foreign = "{\"id\":9009,\"content\":\"SS0005901\",\"transferType\":\"in\",\"transferAmount\":500000,\"currency\":\"USD\"}";
        PaymentService.WebhookOutcome usdRes = paymentService.handleSePayWebhook(
                foreign, signSePayHeaders(foreign, Instant.now().getEpochSecond()));
        assertEquals("IGNORED", usdRes.status());
        assertEquals(PaymentStatus.PENDING, pendingPayment.getStatus());
    }

    // ------------------------------------------------------------------
    // 4. AUTHORIZATION, SANDBOX GATE, RETRY & EXPIRY TESTS
    // ------------------------------------------------------------------
    @Test
    void paymentService_blocksIdorAccessToAnotherUsersOrder() {
        when(invoiceDAO.findById(59)).thenReturn(Optional.of(onlineInvoice));
        assertThrows(AccessDeniedException.class,
                () -> paymentService.getLatestPaymentForInvoice(59, "attacker-user", false));

        when(invoiceDAO.findByIdForUpdate(59)).thenReturn(Optional.of(onlineInvoice));
        assertThrows(AccessDeniedException.class,
                () -> paymentService.retryPayment(59, "attacker-user", false));
    }

    @Test
    void simulateSandbox_isBlockedWhenMockDisabled() {
        properties.setMockEnabled(false);
        assertThrows(AccessDeniedException.class,
                () -> paymentService.simulateSandbox("SS0005901", "PAID", "user-owner", false));
    }

    @Test
    void retryPayment_createsNewUniqueCodeAfterExpiryWithoutDuplicatingOrder() {
        pendingPayment.setStatus(PaymentStatus.EXPIRED);
        when(invoiceDAO.findByIdForUpdate(59)).thenReturn(Optional.of(onlineInvoice));
        when(paymentDAO.findByInvoiceIdOrderByCreatedAtDescIdDesc(59)).thenReturn(List.of(pendingPayment));
        when(paymentDAO.findByInvoiceIdAndStatusInForUpdate(eq(59), any())).thenReturn(List.of());
        when(paymentDAO.save(any(Payment.class))).thenAnswer(inv -> {
            Payment p = inv.getArgument(0);
            p.setId(2L);
            return p;
        });

        PaymentSummaryDTO retried = paymentService.retryPayment(59, "user-owner", false);
        assertEquals("SS0005902", retried.getPaymentCode());
        assertEquals("PENDING", retried.getStatus());
        assertEquals(59, retried.getInvoiceId());
    }

    @Test
    void expireOverduePayments_releasesStockAndVoucherAtomically() {
        stubTransactionTemplate();
        pendingPayment.setExpiresAt(LocalDateTime.now().minusMinutes(5));
        Voucher v = new Voucher();
        v.setCode("SPORT10");
        v.setUsedCount(3);
        onlineInvoice.setVoucher(v);

        ProductSize variant = new ProductSize();
        variant.setId(77);
        variant.setQuantity(4);

        DetailedInvoices line = new DetailedInvoices();
        line.setVariant(variant);
        line.setQuantity(2);

        when(paymentDAO.findOverdueOnlinePayments(any(LocalDateTime.class), any(Pageable.class)))
                .thenReturn(List.of(pendingPayment));
        when(paymentDAO.findByIdForUpdate(1L)).thenReturn(Optional.of(pendingPayment));
        when(invoiceDAO.findByIdForUpdate(59)).thenReturn(Optional.of(onlineInvoice));
        when(detailedInvoicesDAO.findByInvoiceId(59)).thenReturn(List.of(line));
        when(productSizeDAO.findByIdForUpdate(77)).thenReturn(Optional.of(variant));
        when(voucherDAO.findByCodeForUpdate("SPORT10")).thenReturn(Optional.of(v));

        int count = paymentService.expireOverduePayments();

        assertEquals(1, count);
        assertEquals(PaymentStatus.EXPIRED, pendingPayment.getStatus());
        assertEquals("EXPIRED", onlineInvoice.getPaymentStatus());
        assertEquals(InvoiceStatus.CANCELLED, onlineInvoice.getStatus());
        assertEquals(6, variant.getQuantity());
        assertEquals(2, v.getUsedCount());
    }

    @Test
    void markRefunded_onlyAllowedFromPaidState() {
        when(paymentDAO.findById(1L)).thenReturn(Optional.of(pendingPayment));
        when(paymentDAO.findByIdForUpdate(1L)).thenReturn(Optional.of(pendingPayment));
        when(invoiceDAO.findByIdForUpdate(59)).thenReturn(Optional.of(onlineInvoice));
        assertThrows(IllegalStateException.class,
                () -> paymentService.markRefunded(1L, "Refund attempt", "admin"));

        pendingPayment.setStatus(PaymentStatus.PAID);
        PaymentSummaryDTO res = paymentService.markRefunded(1L, "Hoan tien CK", "admin");
        assertEquals("REFUNDED", res.getStatus());
        assertEquals("REFUNDED", onlineInvoice.getPaymentStatus());
    }

    @Test
    void orderCheckoutService_onlineNormalizationAndDeliveredProtection() {
        assertEquals("BANK_TRANSFER", OrderCheckoutService.normalizePaymentMethod("bank_transfer"));
        assertEquals("BANK_TRANSFER", OrderCheckoutService.normalizePaymentMethod("vietqr"));
        assertEquals("BANK_TRANSFER", OrderCheckoutService.normalizePaymentMethod("sepay"));
        assertEquals("PAYOS", OrderCheckoutService.normalizePaymentMethod("payos"));
        assertEquals("VNPAY", OrderCheckoutService.normalizePaymentMethod("vnpay"));
        assertEquals("COD", OrderCheckoutService.normalizePaymentMethod("cod"));

        OrderCheckoutService svc = new OrderCheckoutService();
        InvoiceDAO invDao = mock(InvoiceDAO.class);
        CancelReasonDAO crDao = mock(CancelReasonDAO.class);
        AccountDAO accDao = mock(AccountDAO.class);
        ReflectionTestUtils.setField(svc, "invoiceDAO", invDao);
        ReflectionTestUtils.setField(svc, "cancelReasonDAO", crDao);
        ReflectionTestUtils.setField(svc, "accountDAO", accDao);

        onlineInvoice.setStatus(InvoiceStatus.SHIPPING);
        onlineInvoice.setPaymentStatus("PENDING");
        when(invDao.findByIdForUpdate(59)).thenReturn(Optional.of(onlineInvoice));

        UpdateStatusRequest deliver = new UpdateStatusRequest();
        deliver.setStatus(InvoiceStatus.DELIVERED);
        svc.updateInvoiceStatus(59, deliver, "admin", true);

        assertEquals(InvoiceStatus.DELIVERED, onlineInvoice.getStatus());
        assertEquals("PENDING", onlineInvoice.getPaymentStatus());
        assertNull(onlineInvoice.getPaidAt());

        Invoice paidOnline = new Invoice();
        paidOnline.setId(60);
        paidOnline.setUser(owner);
        paidOnline.setStatus(InvoiceStatus.CONFIRMED);
        paidOnline.setPaymentMethod("BANK_TRANSFER");
        paidOnline.setPaymentStatus("PAID");
        when(invDao.findByIdForUpdate(60)).thenReturn(Optional.of(paidOnline));

        UpdateStatusRequest cancel = new UpdateStatusRequest();
        cancel.setStatus(InvoiceStatus.CANCELLED);
        cancel.setCancelReasonId(1);
        assertThrows(IllegalStateException.class,
                () -> svc.updateInvoiceStatus(60, cancel, "user-owner", false));
    }

    // ------------------------------------------------------------------
    // 5. SEPAY PAYMENT GATEWAY (PG) CHECKOUT SIGNATURE & IPN TESTS
    // ------------------------------------------------------------------
    @Test
    void sePayPgProvider_buildsValidBase64SignatureAndVerifiesIpn() {
        PaymentProperties pgProps = new PaymentProperties();
        pgProps.getSepayPg().setEnabled(true);
        pgProps.getSepayPg().setEnv("sandbox");
        pgProps.getSepayPg().setMerchantId("SP-TEST-DEMO123");
        pgProps.getSepayPg().setSecretKey("spsk_test_secret_123456");

        SePayPgPaymentProvider pg = new SePayPgPaymentProvider(pgProps, new ObjectMapper());
        pg.setFrontendUrl("http://localhost:3000");

        assertTrue(pg.isConfigured());
        assertEquals("SEPAY_PG", pgProps.resolveActiveOnlineProvider());

        Map<String, Object> form = pg.buildSignedCheckoutForm(pendingPayment);
        assertEquals("https://pay-sandbox.sepay.vn/v1/checkout/init", form.get("actionUrl"));
        assertEquals(true, form.get("sandbox"));

        @SuppressWarnings("unchecked")
        Map<String, String> fields = (Map<String, String>) form.get("fields");
        assertEquals("SP-TEST-DEMO123", fields.get("merchant"));
        assertEquals("500000", fields.get("order_amount"));
        assertEquals("SS0005901", fields.get("order_invoice_number"));
        assertEquals("http://localhost:3000/payment/59", fields.get("success_url"));
        assertNotNull(fields.get("signature"));
        assertEquals(fields.get("signature"),
                SePayPgPaymentProvider.computeCheckoutSignature(fields, "spsk_test_secret_123456"));

        String ipnBody = "{\"timestamp\":1757058220,\"notification_type\":\"ORDER_PAID\","
                + "\"order\":{\"order_id\":\"NP123\",\"order_status\":\"CAPTURED\",\"order_currency\":\"VND\","
                + "\"order_amount\":\"500000.00\",\"order_invoice_number\":\"SS0005901\"},"
                + "\"transaction\":{\"id\":\"TX-PG-1\",\"reference_code\":\"REF-PG-1\"}}";

        assertFalse(pg.verifyAndParseWebhook(ipnBody, Map.of()).signatureValid());
        assertFalse(pg.verifyAndParseWebhook(ipnBody, Map.of("X-Secret-Key", "wrong")).signatureValid());

        PaymentProvider.WebhookParseResult parsed = pg.verifyAndParseWebhook(
                ipnBody, Map.of("X-Secret-Key", "spsk_test_secret_123456"));
        assertTrue(parsed.signatureValid());
        assertEquals("SS0005901", parsed.paymentCode());
        assertEquals("in", parsed.transferType());
        assertEquals(new BigDecimal("500000.00"), parsed.amount());
        assertEquals("TX-PG-1", parsed.providerTxId());
    }

    // ------------------------------------------------------------------
    // 6. PUBLIC CONFIG PRIORITIZES BANK / VIETQR / CARD -> COD
    // ------------------------------------------------------------------
    @Test
    void publicConfig_prioritizesBankVietQrBeforeCod() {
        properties.setMockEnabled(true);
        properties.getSepay().setEnabled(false);
        PaymentConfigDTO cfg = paymentService.getPublicConfig();

        assertEquals(2, cfg.getMethods().size());
        assertEquals("bank_transfer", cfg.getMethods().get(0).getCode());
        assertEquals("cod", cfg.getMethods().get(1).getCode());
        assertTrue(cfg.getMethods().get(0).isEnabled());
        assertTrue(cfg.getMethods().get(0).isSandbox());
        assertTrue(cfg.getMethods().get(1).isEnabled());
    }

    @Test
    void ponytailRegressions_overdueQueryExcludesProcessing_andAdminListBatchesInvoices() throws Exception {
        var method = PaymentDAO.class.getMethod("findOverdueOnlinePayments", LocalDateTime.class, Pageable.class);
        var queryAnn = method.getAnnotation(org.springframework.data.jpa.repository.Query.class);
        assertNotNull(queryAnn);
        assertTrue(queryAnn.value().contains("p.status = 'PENDING'"));
        assertFalse(queryAnn.value().contains("PROCESSING"));

        var incMethod = com.shopethethao.modules.account.AccountDAO.class.getMethod("incrementTokenVersion", String.class);
        var modAnn = incMethod.getAnnotation(org.springframework.data.jpa.repository.Modifying.class);
        assertNotNull(modAnn);
        assertTrue(modAnn.flushAutomatically());
        assertTrue(modAnn.clearAutomatically());

        when(paymentDAO.findAdminFiltered(isNull(), isNull(), any(Pageable.class)))
                .thenReturn(new org.springframework.data.domain.PageImpl<>(List.of(pendingPayment)));
        when(invoiceDAO.findAllById(List.of(59))).thenReturn(List.of(onlineInvoice));
        var pageRes = paymentService.listAdminPayments("ALL", "ALL", null, 1, 20);
        assertEquals(1, pageRes.getTotalItems());
        verify(invoiceDAO).findAllById(List.of(59));
        verify(invoiceDAO, never()).findById(anyInt());

        var geh = new com.shopethethao.auth.otp.util.GlobalExceptionHandler();
        var notFound = geh.handleNoResourceFound(
                new org.springframework.web.servlet.resource.NoResourceFoundException(
                        org.springframework.http.HttpMethod.GET, "api/missing"));
        assertEquals(404, notFound.getStatusCode().value());
    }
}
