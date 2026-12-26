package com.shopethethao.modules.payments;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.shopethethao.auth.otp.util.EmailUtil;
import com.shopethethao.dto.InvoiceAllDTO;
import com.shopethethao.dto.ResponseDTO;
import com.shopethethao.modules.detailed_invoices.DetailedInvoices;
import com.shopethethao.modules.detailed_invoices.DetailedInvoicesDAO;
import com.shopethethao.modules.inventory.InventoryTransaction;
import com.shopethethao.modules.inventory.InventoryTransactionDAO;
import com.shopethethao.modules.invoices.Invoice;
import com.shopethethao.modules.invoices.InvoiceDAO;
import com.shopethethao.modules.invoices.InvoiceStatus;
import com.shopethethao.modules.invoices.InvoiceStatusHistory;
import com.shopethethao.modules.invoices.InvoiceStatusHistoryDAO;
import com.shopethethao.modules.productSizes.ProductSize;
import com.shopethethao.modules.productSizes.ProductSizeDAO;
import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.modules.vouchers.VoucherDAO;
import com.shopethethao.service.CatalogCacheService;
import com.shopethethao.service.UserHistoryService;
import com.shopethethao.utils.AuditLogBuilder;
import com.shopethethao.utils.VietnameseSearchUtil;

@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);
    private static final int MAX_PAYMENT_ATTEMPTS = 5;

    private final PaymentProperties properties;
    private final PaymentProviderRegistry providerRegistry;
    private final PaymentDAO paymentDAO;
    private final PaymentEventDAO paymentEventDAO;
    private final InvoiceDAO invoiceDAO;
    private final DetailedInvoicesDAO detailedInvoicesDAO;
    private final ProductSizeDAO productSizeDAO;
    private final TransactionTemplate transactionTemplate;

    @Autowired(required = false)
    private InventoryTransactionDAO inventoryTransactionDAO;

    @Autowired(required = false)
    private InvoiceStatusHistoryDAO statusHistoryDAO;

    @Autowired(required = false)
    private VoucherDAO voucherDAO;

    @Autowired(required = false)
    private EmailUtil emailUtil;

    @Autowired(required = false)
    private UserHistoryService userHistoryService;

    @Autowired(required = false)
    private CatalogCacheService catalogCacheService;

    public PaymentService(
            PaymentProperties properties,
            PaymentProviderRegistry providerRegistry,
            PaymentDAO paymentDAO,
            PaymentEventDAO paymentEventDAO,
            InvoiceDAO invoiceDAO,
            DetailedInvoicesDAO detailedInvoicesDAO,
            ProductSizeDAO productSizeDAO,
            TransactionTemplate transactionTemplate) {
        this.properties = properties;
        this.providerRegistry = providerRegistry;
        this.paymentDAO = paymentDAO;
        this.paymentEventDAO = paymentEventDAO;
        this.invoiceDAO = invoiceDAO;
        this.detailedInvoicesDAO = detailedInvoicesDAO;
        this.productSizeDAO = productSizeDAO;
        this.transactionTemplate = transactionTemplate;
    }

    /**
     * Public non-secret payment capabilities for Storefront Checkout UI.
     * Prioritizes Ngân hàng / VietQR / Thẻ (SePay PG / SePay) -> COD.
     */
    public PaymentConfigDTO getPublicConfig() {
        String bankProvider = properties.resolveActiveOnlineProvider();
        boolean bankAvailable = !"UNAVAILABLE".equals(bankProvider);
        boolean isPg = SePayPgPaymentProvider.PROVIDER_CODE.equals(bankProvider);
        boolean bankSandbox = "MOCK_SANDBOX".equals(bankProvider)
                || (isPg && properties.getSepayPg().isSandboxEnv());
        String bankDisplay = resolveBankDisplayName();

        List<PaymentConfigDTO.PaymentMethodOption> methods = new ArrayList<>();

        // 1. Prioritized: Bank transfer / VietQR / Cards (SePay PG or SePay Bank Webhook)
        String bankLabel;
        String bankDesc;
        if (isPg) {
            bankLabel = "Ngân hàng / VietQR / Thẻ";
            bankDesc = bankSandbox
                    ? "Thử nghiệm VietQR, NAPAS hoặc thẻ quốc tế qua SePay Sandbox."
                    : "VietQR, NAPAS QR hoặc thẻ Visa/Master/JCB qua SePay.";
        } else if ("MOCK_SANDBOX".equals(bankProvider)) {
            bankLabel = "Ngân hàng / VietQR";
            bankDesc = "Kiểm thử nội bộ mã VietQR (không trừ tiền thật).";
        } else {
            bankLabel = "Ngân hàng / VietQR";
            bankDesc = bankDisplay != null
                    ? "Quét QR chuyển khoản tới " + bankDisplay + " — tự động xác nhận."
                    : "Quét QR bằng mọi app ngân hàng Việt Nam — tự động xác nhận.";
        }
        methods.add(PaymentConfigDTO.PaymentMethodOption.builder()
                .code("bank_transfer")
                .label(bankLabel)
                .description(bankDesc)
                .enabled(bankAvailable)
                .sandbox(bankSandbox)
                .provider(bankAvailable ? bankProvider : SePayPaymentProvider.PROVIDER_CODE)
                .unavailableReason(bankAvailable
                        ? null
                        : "Thanh toán ngân hàng tạm thời chưa kích hoạt tài khoản nhận tiền.")
                .build());

        // 2. Cash on delivery (always available)
        methods.add(PaymentConfigDTO.PaymentMethodOption.builder()
                .code("cod")
                .label("Tiền mặt (COD)")
                .description("Kiểm tra gói hàng và trả tiền mặt khi nhận.")
                .enabled(true)
                .sandbox(false)
                .provider("COD")
                .build());

        return PaymentConfigDTO.builder()
                .activeOnlineProvider(bankProvider)
                .onlineAvailable(bankAvailable)
                .sandboxMode(bankAvailable && bankSandbox)
                .expiryMinutes(Math.max(5, properties.getExpiryMinutes()))
                .bankDisplayName(bankDisplay)
                .methods(methods)
                .build();
    }

    public boolean isOnlineMethod(String canonicalMethod) {
        if (canonicalMethod == null || canonicalMethod.isBlank()) {
            return false;
        }
        return !"COD".equalsIgnoreCase(canonicalMethod.trim());
    }

    public void validateOnlineMethodAvailability(String canonicalMethod) {
        if (!isOnlineMethod(canonicalMethod)) {
            return;
        }
        if (!properties.isOnlinePaymentAvailable()) {
            throw new IllegalStateException(
                    "Thanh toán chuyển khoản trực tuyến tạm thời chưa sẵn sàng. Vui lòng chọn tiền mặt (COD).");
        }
    }

    /**
     * Creates initial Payment record inside the same DB transaction as Invoice creation.
     */
    @Transactional(rollbackFor = Exception.class)
    public Payment createInitialPayment(Invoice invoice, String canonicalMethod, String actorId) {
        if (!isOnlineMethod(canonicalMethod)) {
            Payment codPayment = new Payment();
            codPayment.setInvoiceId(invoice.getId());
            codPayment.setUserId(invoice.getUser().getId());
            codPayment.setPaymentCode(buildPaymentCode(invoice.getId(), 1));
            codPayment.setProvider("COD");
            codPayment.setMethod("COD");
            codPayment.setAmount(normalizeMoney(invoice.getTotalAmount()));
            codPayment.setCurrency("VND");
            codPayment.setStatus(PaymentStatus.PENDING);
            codPayment.setExpiresAt(null);
            Payment saved = paymentDAO.save(codPayment);
            recordEvent(saved.getId(), invoice.getId(), "COD", null, "CREATED",
                    null, PaymentStatus.PENDING.name(), saved.getAmount(), null,
                    "Khởi tạo thanh toán khi nhận hàng (COD).", actorId);
            return saved;
        }

        validateOnlineMethodAvailability(canonicalMethod);
        return createOnlineAttemptLocked(invoice, canonicalMethod, 1, actorId);
    }

    /**
     * Retries online payment for an unpaid PENDING invoice without creating duplicate orders.
     */
    @Transactional(rollbackFor = Exception.class)
    public PaymentSummaryDTO retryPayment(Integer invoiceId, String actorId, boolean isStaffOrAdmin) {
        Invoice invoice = invoiceDAO.findByIdForUpdate(invoiceId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy đơn hàng #" + invoiceId + "."));
        assertInvoiceAccess(invoice, actorId, isStaffOrAdmin);

        if ("PAID".equalsIgnoreCase(invoice.getPrimaryPaymentStatus())
                || "REFUNDED".equalsIgnoreCase(invoice.getPrimaryPaymentStatus())) {
            throw new IllegalStateException("Đơn hàng này đã được thanh toán hoặc hoàn tiền.");
        }
        if (invoice.getStatus() == InvoiceStatus.CANCELLED || invoice.getStatus() == InvoiceStatus.RETURNED) {
            throw new IllegalStateException("Đơn hàng đã bị hủy hoặc hoàn trả, không thể thanh toán lại.");
        }
        if (!isOnlineMethod(invoice.getPrimaryPaymentMethod())) {
            throw new IllegalStateException("Đơn hàng COD không cần tạo lại mã thanh toán trực tuyến.");
        }

        validateOnlineMethodAvailability(invoice.getPrimaryPaymentMethod());

        List<Payment> existingAttempts = paymentDAO.findByInvoiceIdOrderByCreatedAtDescIdDesc(invoiceId);
        // Reuse currently active unpaid attempt if not expired yet
        LocalDateTime now = LocalDateTime.now();
        for (Payment p : existingAttempts) {
            if (p.getStatus() == PaymentStatus.PENDING
                    && p.getExpiresAt() != null
                    && p.getExpiresAt().isAfter(now)) {
                return toSummaryDTO(p, invoice);
            }
            if (p.getStatus() == PaymentStatus.PROCESSING) {
                throw new IllegalStateException(
                        "Giao dịch trước đang được đối soát. Vui lòng chờ hoặc liên hệ CSKH trước khi thanh toán lại.");
            }
            if (p.getStatus() == PaymentStatus.PAID) {
                throw new IllegalStateException("Đơn hàng này đã được thanh toán thành công.");
            }
        }

        if (existingAttempts.size() >= MAX_PAYMENT_ATTEMPTS) {
            throw new IllegalStateException(
                    "Đơn hàng đã vượt quá số lần tạo lại mã thanh toán (" + MAX_PAYMENT_ATTEMPTS + " lần). Vui lòng liên hệ CSKH.");
        }

        // Cancel any stale PENDING attempts cleanly before issuing a fresh code
        List<Payment> openPending = paymentDAO.findByInvoiceIdAndStatusInForUpdate(
                invoiceId, List.of(PaymentStatus.PENDING));
        for (Payment p : openPending) {
            PaymentStatus old = p.getStatus();
            p.setStatus(PaymentStatus.CANCELLED);
            p.setFailureReason("Đã hết hạn hoặc được thay thế bởi mã thanh toán mới.");
            paymentDAO.save(p);
            recordEvent(p.getId(), invoiceId, p.getProvider(), null, "CANCELLED",
                    old.name(), PaymentStatus.CANCELLED.name(), p.getAmount(), null,
                    "Hủy mã thanh toán cũ để tạo mã mới.", actorId);
        }

        Payment fresh = createOnlineAttemptLocked(invoice, invoice.getPrimaryPaymentMethod(),
                existingAttempts.size() + 1, actorId);
        invoice.setPaymentStatus("PENDING");
        invoice.setUpdatedAt(now);
        invoiceDAO.save(invoice);

        return toSummaryDTO(fresh, invoice);
    }

    /**
     * Cancels an active unpaid payment attempt (used when cancelling order or abandoning attempt).
     */
    @Transactional(rollbackFor = Exception.class)
    public void cancelOpenPaymentsForInvoice(Integer invoiceId, String reason, String actorId) {
        List<Payment> open = paymentDAO.findByInvoiceIdAndStatusInForUpdate(
                invoiceId, List.of(PaymentStatus.PENDING, PaymentStatus.PROCESSING));
        for (Payment p : open) {
            if (p.getStatus() == PaymentStatus.PROCESSING) {
                // Keep PROCESSING flagged for admin reconciliation instead of silently hiding possible received money
                recordEvent(p.getId(), invoiceId, p.getProvider(), null, "ORDER_CANCELLED_REVIEW",
                        p.getStatus().name(), p.getStatus().name(), p.getAmount(), null,
                        "Đơn hàng bị hủy trong khi giao dịch đang ở trạng thái PROCESSING: " + reason, actorId);
                continue;
            }
            PaymentStatus old = p.getStatus();
            p.setStatus(PaymentStatus.CANCELLED);
            p.setFailureReason(truncate(reason, 280));
            paymentDAO.save(p);
            recordEvent(p.getId(), invoiceId, p.getProvider(), null, "CANCELLED",
                    old.name(), PaymentStatus.CANCELLED.name(), p.getAmount(), null,
                    reason, actorId);
        }
    }

    @Transactional(rollbackFor = Exception.class)
    public PaymentSummaryDTO cancelPaymentByCode(String paymentCode, String actorId, boolean isStaffOrAdmin) {
        // Lock Invoice -> Payment (same order as OrderCheckoutService to prevent SQL Server deadlocks)
        Payment snapshot = paymentDAO.findByPaymentCodeIgnoreCase(paymentCode)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy giao dịch thanh toán."));
        Invoice invoice = invoiceDAO.findByIdForUpdate(snapshot.getInvoiceId())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy đơn hàng liên quan."));
        Payment payment = paymentDAO.findByPaymentCodeForUpdate(paymentCode)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy giao dịch thanh toán."));
        assertInvoiceAccess(invoice, actorId, isStaffOrAdmin);

        if (payment.getStatus() == PaymentStatus.PAID || payment.getStatus() == PaymentStatus.REFUNDED) {
            throw new IllegalStateException("Không thể hủy giao dịch đã thanh toán hoặc đã hoàn tiền.");
        }
        if (payment.getStatus() == PaymentStatus.PROCESSING) {
            throw new IllegalStateException("Giao dịch đang chờ đối soát, không thể tự hủy. Vui lòng liên hệ CSKH.");
        }
        if (payment.getStatus().canTransitionTo(PaymentStatus.CANCELLED)) {
            PaymentStatus old = payment.getStatus();
            payment.setStatus(PaymentStatus.CANCELLED);
            payment.setFailureReason("Người dùng đã hủy phiên thanh toán.");
            paymentDAO.save(payment);
            recordEvent(payment.getId(), invoice.getId(), payment.getProvider(), null, "CANCELLED",
                    old.name(), PaymentStatus.CANCELLED.name(), payment.getAmount(), null,
                    "Hủy phiên thanh toán theo yêu cầu.", actorId);
            if (!"COD".equalsIgnoreCase(invoice.getPrimaryPaymentMethod())
                    && "PENDING".equalsIgnoreCase(invoice.getPrimaryPaymentStatus())) {
                invoice.setPaymentStatus("FAILED");
                invoiceDAO.save(invoice);
            }
        }
        return toSummaryDTO(payment, invoice);
    }

    /**
     * Authoritative payment status lookup for an invoice (strict owner or staff/admin check).
     */
    @Transactional(readOnly = true)
    public PaymentSummaryDTO getLatestPaymentForInvoice(Integer invoiceId, String actorId, boolean isStaffOrAdmin) {
        Invoice invoice = invoiceDAO.findById(invoiceId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy đơn hàng #" + invoiceId + "."));
        assertInvoiceAccess(invoice, actorId, isStaffOrAdmin);

        Payment latest = paymentDAO.findTopByInvoiceIdOrderByCreatedAtDescIdDesc(invoiceId)
                .orElseGet(() -> buildTransientLegacySummary(invoice));
        return toSummaryDTO(latest, invoice);
    }

    @Transactional(readOnly = true)
    public PaymentSummaryDTO getPaymentByCode(String paymentCode, String actorId, boolean isStaffOrAdmin) {
        Payment payment = paymentDAO.findByPaymentCodeIgnoreCase(paymentCode)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy giao dịch thanh toán."));
        Invoice invoice = invoiceDAO.findById(payment.getInvoiceId())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy đơn hàng liên quan."));
        assertInvoiceAccess(invoice, actorId, isStaffOrAdmin);
        return toSummaryDTO(payment, invoice);
    }

    public PaymentSummaryDTO getLatestSummaryOptional(Integer invoiceId) {
        if (invoiceId == null) return null;
        return paymentDAO.findTopByInvoiceIdOrderByCreatedAtDescIdDesc(invoiceId)
                .map(p -> toSummaryDTO(p, null))
                .orElse(null);
    }

    /**
     * Handles real SePay webhook POST with fail-closed HMAC-SHA256 / API Key verification,
     * DB-level idempotency deduplication, pessimistic locking, exact amount verification,
     * and late-payment / mismatch safety.
     */
    public WebhookOutcome handleSePayWebhook(String rawBody, Map<String, String> headers) {
        PaymentProvider provider = providerRegistry.getProvider(SePayPaymentProvider.PROVIDER_CODE);
        PaymentProvider.WebhookParseResult parsed = provider.verifyAndParseWebhook(rawBody, headers);
        if (!parsed.signatureValid()) {
            log.warn("Rejected SePay webhook: {}", parsed.rejectionReason());
            recordEventSafe(null, null, SePayPaymentProvider.PROVIDER_CODE, null, "WEBHOOK_REJECTED",
                    null, null, null, false, parsed.rejectionReason(), "SYSTEM_WEBHOOK");
            return WebhookOutcome.unauthorized(parsed.rejectionReason());
        }
        return processVerifiedWebhook(SePayPaymentProvider.PROVIDER_CODE, parsed, "SYSTEM_WEBHOOK");
    }

    /**
     * Handles SePay Payment Gateway IPN (POST /api/payments/webhook/sepay-pg/ipn).
     * Fail-closed X-Secret-Key verification inside SePayPgPaymentProvider.
     */
    public WebhookOutcome handleSePayPgIpn(String rawBody, Map<String, String> headers) {
        PaymentProvider provider = providerRegistry.getProvider(SePayPgPaymentProvider.PROVIDER_CODE);
        PaymentProvider.WebhookParseResult parsed = provider.verifyAndParseWebhook(rawBody, headers);
        if (!parsed.signatureValid()) {
            log.warn("Rejected SePay PG IPN: {}", parsed.rejectionReason());
            recordEventSafe(null, null, SePayPgPaymentProvider.PROVIDER_CODE, null, "WEBHOOK_REJECTED",
                    null, null, null, false, parsed.rejectionReason(), "SYSTEM_WEBHOOK");
            return WebhookOutcome.unauthorized(parsed.rejectionReason());
        }
        return processVerifiedWebhook(SePayPgPaymentProvider.PROVIDER_CODE, parsed, "SYSTEM_WEBHOOK");
    }

    /**
     * Generates a backend-signed HTML POST form payload for redirecting to SePay PG hosted checkout.
     */
    @Transactional(readOnly = true)
    public Map<String, Object> buildSePayPgCheckoutForm(String paymentCode, String actorId, boolean isStaffOrAdmin) {
        Payment payment = paymentDAO.findByPaymentCodeIgnoreCase(paymentCode)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy giao dịch thanh toán."));
        Invoice invoice = invoiceDAO.findById(payment.getInvoiceId())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy đơn hàng liên quan."));
        assertInvoiceAccess(invoice, actorId, isStaffOrAdmin);
        if (payment.getStatus() != PaymentStatus.PENDING) {
            throw new IllegalStateException("Giao dịch không ở trạng thái chờ thanh toán (" + payment.getStatus() + ").");
        }
        if (!SePayPgPaymentProvider.PROVIDER_CODE.equalsIgnoreCase(payment.getProvider())) {
            throw new IllegalStateException("Giao dịch này không sử dụng cổng SePay PG.");
        }
        SePayPgPaymentProvider pg = (SePayPgPaymentProvider) providerRegistry.getProvider(SePayPgPaymentProvider.PROVIDER_CODE);
        return pg.buildSignedCheckoutForm(payment);
    }

    /**
     * Shared verified webhook state machine used by both real SePay webhooks and guarded local sandbox simulations.
     */
    public WebhookOutcome processVerifiedWebhook(
            String providerCode,
            PaymentProvider.WebhookParseResult parsed,
            String actorId) {
        try {
            WebhookOutcome outcome = transactionTemplate.execute(
                    status -> processVerifiedWebhookTx(providerCode, parsed, actorId));
            return outcome != null ? outcome : WebhookOutcome.ignored("Không có kết quả xử lý.");
        } catch (DataIntegrityViolationException dupEx) {
            // Concurrent duplicate webhook hit UX_PaymentEvents_ProviderEvent or UX_Payments_ProviderTx
            log.info("Duplicate webhook caught by DB unique constraint ({} / {})",
                    providerCode, parsed.providerEventId());
            return WebhookOutcome.duplicate("Giao dịch trùng lặp đã được bỏ qua an toàn.");
        }
    }

    protected WebhookOutcome processVerifiedWebhookTx(
            String providerCode,
            PaymentProvider.WebhookParseResult parsed,
            String actorId) {
        // 1. Check webhook event idempotency first
        if (!isBlank(parsed.providerEventId())
                && paymentEventDAO.existsByProviderAndProviderEventId(providerCode, parsed.providerEventId())) {
            log.info("Idempotent webhook skip: event {} already processed for {}", parsed.providerEventId(), providerCode);
            return WebhookOutcome.duplicate("Webhook trùng lặp — đã xử lý trước đó.");
        }

        // 2. Ignore outbound transfers cleanly (still ACK 200 so provider doesn't retry); handle explicit "failed" IPN safely
        if ("failed".equalsIgnoreCase(parsed.transferType())) {
            if (!isBlank(parsed.paymentCode())) {
                Optional<Payment> failedSnapOpt = paymentDAO.findByPaymentCodeIgnoreCase(parsed.paymentCode());
                if (failedSnapOpt.isPresent()) {
                    Invoice inv = invoiceDAO.findByIdForUpdate(failedSnapOpt.get().getInvoiceId()).orElse(null);
                    Payment p = paymentDAO.findByPaymentCodeForUpdate(parsed.paymentCode()).orElse(null);
                    if (p != null && p.getStatus() == PaymentStatus.PENDING) {
                        p.setStatus(PaymentStatus.FAILED);
                        p.setFailureReason(truncate(parsed.description(), 280));
                        if (parsed.sanitizedPayload() != null) {
                            p.setRawPayload(parsed.sanitizedPayload());
                        }
                        paymentDAO.save(p);
                        if (inv != null && "PENDING".equalsIgnoreCase(inv.getPrimaryPaymentStatus())) {
                            inv.setPaymentStatus("FAILED");
                            inv.setUpdatedAt(LocalDateTime.now());
                            invoiceDAO.save(inv);
                        }
                        recordEvent(p.getId(), p.getInvoiceId(), providerCode, parsed.providerEventId(), "FAILED",
                                PaymentStatus.PENDING.name(), PaymentStatus.FAILED.name(), parsed.amount(), true,
                                truncate(parsed.description(), 400), actorId);
                        return WebhookOutcome.ignored("Đã ghi nhận giao dịch thất bại từ cổng thanh toán.");
                    }
                }
            }
            recordEvent(null, null, providerCode, parsed.providerEventId(), "FAILED_IGNORED",
                    null, null, parsed.amount(), true,
                    truncate(parsed.description(), 400), actorId);
            return WebhookOutcome.ignored("Đã ghi nhận thông báo thất bại.");
        }
        if (!isBlank(parsed.transferType()) && !"in".equalsIgnoreCase(parsed.transferType())) {
            recordEvent(null, null, providerCode, parsed.providerEventId(), "IGNORED_OUTBOUND",
                    null, null, parsed.amount(), true,
                    "Bỏ qua giao dịch tiền ra (" + parsed.transferType() + ").", actorId);
            return WebhookOutcome.ignored("Đã ghi nhận và bỏ qua giao dịch tiền ra.");
        }

        // 3. Enforce VND currency when supplied
        if (!isBlank(parsed.currency()) && !"VND".equalsIgnoreCase(parsed.currency())) {
            recordEvent(null, null, providerCode, parsed.providerEventId(), "CURRENCY_MISMATCH",
                    null, null, parsed.amount(), true,
                    "Loại tiền tệ không được hỗ trợ: " + parsed.currency(), actorId);
            return WebhookOutcome.ignored("Loại tiền tệ không khớp VND — cần kiểm tra thủ công.");
        }

        // 4. Require extractable payment code
        if (isBlank(parsed.paymentCode())) {
            recordEvent(null, null, providerCode, parsed.providerEventId(), "UNMATCHED_CODE",
                    null, null, parsed.amount(), true,
                    "Không tìm thấy mã thanh toán StyleStore trong nội dung: " + truncate(parsed.description(), 180),
                    actorId);
            return WebhookOutcome.ignored("Không khớp mã thanh toán nào trong hệ thống.");
        }

        // 5. Lock Invoice -> Payment (fixed lock order matching OrderCheckoutService prevents deadlocks)
        Optional<Payment> snapOpt = paymentDAO.findByPaymentCodeIgnoreCase(parsed.paymentCode());
        if (snapOpt.isEmpty()) {
            recordEvent(null, null, providerCode, parsed.providerEventId(), "UNKNOWN_PAYMENT",
                    null, null, parsed.amount(), true,
                    "Mã thanh toán không tồn tại: " + parsed.paymentCode(), actorId);
            return WebhookOutcome.ignored("Không tìm thấy mã thanh toán " + parsed.paymentCode());
        }
        Invoice invoice = invoiceDAO.findByIdForUpdate(snapOpt.get().getInvoiceId())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy hóa đơn #" + snapOpt.get().getInvoiceId()));
        Payment payment = paymentDAO.findByPaymentCodeForUpdate(parsed.paymentCode())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy mã thanh toán " + parsed.paymentCode()));

        // 6. Check duplicate providerTxId on payment table
        if (!isBlank(parsed.providerTxId())
                && paymentDAO.existsByProviderAndProviderTxId(payment.getProvider(), parsed.providerTxId())
                && !parsed.providerTxId().equals(payment.getProviderTxId())) {
            recordEvent(payment.getId(), invoice.getId(), providerCode, parsed.providerEventId(), "DUPLICATE_TX_IGNORED",
                    payment.getStatus().name(), payment.getStatus().name(), parsed.amount(), true,
                    "Mã giao dịch ngân hàng " + parsed.providerTxId() + " đã được gắn với đơn khác.", actorId);
            return WebhookOutcome.duplicate("Mã giao dịch đã được ghi nhận trước đó.");
        }

        // 7. Already paid / refunded -> safe idempotent 200 ACK
        if (payment.getStatus() == PaymentStatus.PAID || payment.getStatus() == PaymentStatus.REFUNDED) {
            recordEvent(payment.getId(), invoice.getId(), providerCode, parsed.providerEventId(), "DUPLICATE_IGNORED",
                    payment.getStatus().name(), payment.getStatus().name(), parsed.amount(), true,
                    "Giao dịch đã ở trạng thái " + payment.getStatus() + " — bỏ qua callback lặp.", actorId);
            return WebhookOutcome.duplicate("Đơn hàng đã thanh toán trước đó.");
        }

        BigDecimal receivedAmount = normalizeMoney(parsed.amount());
        BigDecimal expectedAmount = normalizeMoney(payment.getAmount());

        // 8. Validate exact amount match (strict — never silently accept underpayment or overpayment!)
        if (receivedAmount.compareTo(expectedAmount) != 0) {
            PaymentStatus old = payment.getStatus();
            if (old == PaymentStatus.PENDING) {
                payment.setStatus(PaymentStatus.PROCESSING);
            }
            payment.setFailureReason(String.format(
                    "Số tiền không khớp: nhận %s₫, cần %s₫. Đang chờ đối soát thủ công.",
                    receivedAmount.toPlainString(), expectedAmount.toPlainString()));
            payment.setRawPayload(parsed.sanitizedPayload());
            if (isBlank(payment.getProviderReference())) {
                payment.setProviderReference(parsed.providerReference());
            }
            paymentDAO.save(payment);

            recordEvent(payment.getId(), invoice.getId(), providerCode, parsed.providerEventId(), "AMOUNT_MISMATCH",
                    old.name(), payment.getStatus().name(), receivedAmount, true,
                    payment.getFailureReason(), actorId);
            log.warn("Payment amount mismatch for {} (invoice #{}): expected={}, received={}",
                    payment.getPaymentCode(), invoice.getId(), expectedAmount, receivedAmount);
            return WebhookOutcome.mismatch(payment.getFailureReason());
        }

        // 9. Late payment received for already CANCELLED/EXPIRED payment or order -> flag for review!
        if (payment.getStatus() == PaymentStatus.EXPIRED
                || payment.getStatus() == PaymentStatus.CANCELLED
                || payment.getStatus() == PaymentStatus.FAILED
                || invoice.getStatus() == InvoiceStatus.CANCELLED
                || invoice.getStatus() == InvoiceStatus.RETURNED) {
            payment.setProviderReference(parsed.providerReference());
            payment.setRawPayload(parsed.sanitizedPayload());
            payment.setFailureReason("Nhận tiền hợp lệ SAU KHI đơn/mã đã " + payment.getStatus()
                    + " (ref=" + parsed.providerReference() + "). Cần CSKH kiểm tra hoàn tiền hoặc cấp lại đơn.");
            paymentDAO.save(payment);

            recordEvent(payment.getId(), invoice.getId(), providerCode, parsed.providerEventId(), "LATE_PAYMENT_REVIEW",
                    payment.getStatus().name(), payment.getStatus().name(), receivedAmount, true,
                    payment.getFailureReason(), actorId);
            log.warn("LATE PAYMENT NEEDS REVIEW: payment={}, invoice=#{}, tx={}",
                    payment.getPaymentCode(), invoice.getId(), parsed.providerTxId());
            return WebhookOutcome.needsReview(payment.getFailureReason());
        }

        // 10. Verified happy path: mark Payment PAID + Invoice PAID + auto-confirm PENDING -> CONFIRMED
        markPaymentAndInvoicePaid(payment, invoice, providerCode, parsed.providerEventId(),
                parsed.providerTxId(), parsed.providerReference(), receivedAmount, parsed.sanitizedPayload(),
                "Xác nhận thanh toán tự động thành công.", actorId, true);

        return WebhookOutcome.paid("Xác nhận thanh toán thành công cho đơn #" + invoice.getId() + ".");
    }

    /**
     * Strictly gated local sandbox simulator (returns 403 when app.payment.mock-enabled=false).
     * Routes PAID / AMOUNT_MISMATCH / DUPLICATE through the exact same verified webhook state machine.
     */
    public PaymentSummaryDTO simulateSandbox(
            String paymentCode,
            String outcome,
            String actorId,
            boolean isStaffOrAdmin) {
        if (!properties.isMockEnabled()) {
            throw new AccessDeniedException("Chế độ mô phỏng Sandbox đang tắt trong môi trường này.");
        }
        Payment snapshot = paymentDAO.findByPaymentCodeIgnoreCase(paymentCode)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy giao dịch thanh toán."));
        Invoice invSnapshot = invoiceDAO.findById(snapshot.getInvoiceId())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy đơn hàng liên quan."));
        assertInvoiceAccess(invSnapshot, actorId, isStaffOrAdmin);

        String normalized = outcome == null ? "PAID" : outcome.trim().toUpperCase(Locale.ROOT);
        switch (normalized) {
            case "PAID" -> {
                String txId = "SBX-" + System.currentTimeMillis();
                PaymentProvider.WebhookParseResult parsed = new PaymentProvider.WebhookParseResult(
                        true, null, txId, txId, "REF-" + txId,
                        snapshot.getPaymentCode(), "in", snapshot.getAmount(), "VND",
                        "{\"sandbox\":true,\"outcome\":\"PAID\",\"paymentCode\":\"" + snapshot.getPaymentCode() + "\"}",
                        snapshot.getPaymentCode());
                processVerifiedWebhook("MOCK_SANDBOX", parsed, actorId);
            }
            case "DUPLICATE" -> {
                String existingEvent = snapshot.getProviderTxId() != null
                        ? snapshot.getProviderTxId()
                        : "SBX-DUP-" + snapshot.getPaymentCode();
                PaymentProvider.WebhookParseResult parsed = new PaymentProvider.WebhookParseResult(
                        true, null, existingEvent, existingEvent, "REF-" + existingEvent,
                        snapshot.getPaymentCode(), "in", snapshot.getAmount(), "VND",
                        "{\"sandbox\":true,\"outcome\":\"DUPLICATE\"}",
                        snapshot.getPaymentCode());
                processVerifiedWebhook("MOCK_SANDBOX", parsed, actorId);
            }
            case "AMOUNT_MISMATCH" -> {
                BigDecimal wrong = snapshot.getAmount().subtract(new BigDecimal("10000")).max(new BigDecimal("1000"));
                String txId = "SBX-MIS-" + System.currentTimeMillis();
                PaymentProvider.WebhookParseResult parsed = new PaymentProvider.WebhookParseResult(
                        true, null, txId, txId, "REF-" + txId,
                        snapshot.getPaymentCode(), "in", wrong, "VND",
                        "{\"sandbox\":true,\"outcome\":\"AMOUNT_MISMATCH\"}",
                        snapshot.getPaymentCode());
                processVerifiedWebhook("MOCK_SANDBOX", parsed, actorId);
            }
            case "FAILED" -> transactionTemplate.executeWithoutResult(st -> {
                Invoice inv = invoiceDAO.findByIdForUpdate(snapshot.getInvoiceId()).orElseThrow();
                Payment locked = paymentDAO.findByPaymentCodeForUpdate(paymentCode).orElseThrow();
                if (!locked.getStatus().canTransitionTo(PaymentStatus.FAILED)) {
                    throw new IllegalStateException("Không thể chuyển giao dịch " + locked.getStatus() + " sang FAILED.");
                }
                PaymentStatus old = locked.getStatus();
                locked.setStatus(PaymentStatus.FAILED);
                locked.setFailureReason("Mô phỏng giao dịch thất bại trong môi trường Sandbox.");
                paymentDAO.save(locked);
                inv.setPaymentStatus("FAILED");
                invoiceDAO.save(inv);
                recordEvent(locked.getId(), inv.getId(), "MOCK_SANDBOX", null, "SANDBOX_FAILED",
                        old.name(), PaymentStatus.FAILED.name(), locked.getAmount(), true,
                        locked.getFailureReason(), actorId);
            });
            case "EXPIRED" -> transactionTemplate.executeWithoutResult(st -> {
                Invoice inv = invoiceDAO.findByIdForUpdate(snapshot.getInvoiceId()).orElseThrow();
                Payment locked = paymentDAO.findByPaymentCodeForUpdate(paymentCode).orElseThrow();
                if (!locked.getStatus().canTransitionTo(PaymentStatus.EXPIRED)) {
                    throw new IllegalStateException("Không thể chuyển giao dịch " + locked.getStatus() + " sang EXPIRED.");
                }
                PaymentStatus old = locked.getStatus();
                locked.setStatus(PaymentStatus.EXPIRED);
                locked.setExpiresAt(LocalDateTime.now().minusSeconds(1));
                locked.setFailureReason("Mô phỏng hết hạn thanh toán trong môi trường Sandbox.");
                paymentDAO.save(locked);
                inv.setPaymentStatus("EXPIRED");
                invoiceDAO.save(inv);
                recordEvent(locked.getId(), inv.getId(), "MOCK_SANDBOX", null, "SANDBOX_EXPIRED",
                        old.name(), PaymentStatus.EXPIRED.name(), locked.getAmount(), true,
                        locked.getFailureReason(), actorId);
            });
            default -> throw new IllegalArgumentException(
                    "Kịch bản mô phỏng không hợp lệ (hỗ trợ: PAID, FAILED, EXPIRED, AMOUNT_MISMATCH, DUPLICATE).");
        }

        Payment updated = paymentDAO.findByPaymentCodeIgnoreCase(paymentCode).orElseThrow();
        Invoice updatedInv = invoiceDAO.findById(updated.getInvoiceId()).orElseThrow();
        return toSummaryDTO(updated, updatedInv);
    }

    /**
     * Admin reconciliation via provider API (performed outside DB lock to avoid holding connections during HTTP calls).
     */
    public PaymentSummaryDTO reconcilePayment(Long paymentId, String actorId) {
        Payment snapshot = paymentDAO.findById(paymentId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy giao dịch #" + paymentId));
        if (snapshot.getStatus() == PaymentStatus.PAID || snapshot.getStatus() == PaymentStatus.REFUNDED) {
            Invoice inv = invoiceDAO.findById(snapshot.getInvoiceId()).orElse(null);
            return toSummaryDTO(snapshot, inv);
        }
        if ("COD".equalsIgnoreCase(snapshot.getProvider())) {
            throw new IllegalStateException("Giao dịch COD được đối soát khi giao hàng thành công.");
        }

        PaymentProvider provider = providerRegistry.getProvider(snapshot.getProvider());
        PaymentProvider.ReconcileResult result = provider.queryTransaction(snapshot);

        transactionTemplate.executeWithoutResult(st -> {
            Invoice inv = invoiceDAO.findByIdForUpdate(snapshot.getInvoiceId()).orElseThrow();
            Payment locked = paymentDAO.findByIdForUpdate(paymentId).orElseThrow();

            if (result.status() == PaymentProvider.ReconcileStatus.PAID) {
                BigDecimal amt = normalizeMoney(result.amount());
                if (amt.compareTo(normalizeMoney(locked.getAmount())) != 0) {
                    locked.setStatus(PaymentStatus.PROCESSING);
                    locked.setFailureReason("Đối soát phát hiện lệch số tiền: " + amt.toPlainString() + "₫.");
                    paymentDAO.save(locked);
                    recordEvent(locked.getId(), inv.getId(), locked.getProvider(), result.providerTxId(),
                            "AMOUNT_MISMATCH", snapshot.getStatus().name(), locked.getStatus().name(),
                            amt, true, result.message(), actorId);
                } else if (locked.getStatus() == PaymentStatus.PENDING || locked.getStatus() == PaymentStatus.PROCESSING) {
                    markPaymentAndInvoicePaid(locked, inv, locked.getProvider(), result.providerTxId(),
                            result.providerTxId(), result.providerReference(), amt, null,
                            "Đối soát API thành công: " + result.message(), actorId, true);
                } else {
                    recordEvent(locked.getId(), inv.getId(), locked.getProvider(), result.providerTxId(),
                            "LATE_PAYMENT_REVIEW", locked.getStatus().name(), locked.getStatus().name(),
                            amt, true, "Đối soát thấy tiền đã vào sau khi giao dịch " + locked.getStatus(), actorId);
                }
            } else {
                recordEvent(locked.getId(), inv.getId(), locked.getProvider(), null,
                        "RECONCILED", locked.getStatus().name(), locked.getStatus().name(),
                        locked.getAmount(), null, result.message(), actorId);
            }
        });

        Payment updated = paymentDAO.findById(paymentId).orElseThrow();
        Invoice updatedInv = invoiceDAO.findById(updated.getInvoiceId()).orElse(null);
        return toSummaryDTO(updated, updatedInv);
    }

    /**
     * Marks a PAID payment as REFUNDED (ADMIN / MANAGER only).
     */
    @Transactional(rollbackFor = Exception.class)
    public PaymentSummaryDTO markRefunded(Long paymentId, String note, String actorId) {
        Payment snapshot = paymentDAO.findById(paymentId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy giao dịch #" + paymentId));
        Invoice invoice = invoiceDAO.findByIdForUpdate(snapshot.getInvoiceId())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy đơn hàng liên quan."));
        Payment payment = paymentDAO.findByIdForUpdate(paymentId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy giao dịch #" + paymentId));

        if (!payment.getStatus().canTransitionTo(PaymentStatus.REFUNDED)) {
            throw new IllegalStateException("Chỉ có thể đánh dấu hoàn tiền cho giao dịch đã thanh toán (PAID).");
        }
        PaymentStatus old = payment.getStatus();
        payment.setStatus(PaymentStatus.REFUNDED);
        payment.setFailureReason(note != null && !note.isBlank() ? truncate(note.trim(), 280) : "Đã hoàn tiền cho khách hàng.");
        paymentDAO.save(payment);

        invoice.setPaymentStatus("REFUNDED");
        invoice.setUpdatedAt(LocalDateTime.now());
        invoiceDAO.save(invoice);

        recordEvent(payment.getId(), invoice.getId(), payment.getProvider(), null, "REFUNDED",
                old.name(), PaymentStatus.REFUNDED.name(), payment.getAmount(), null,
                payment.getFailureReason(), actorId);

        final String refundCode = payment.getPaymentCode();
        final Integer refundInvoiceId = invoice.getId();
        final BigDecimal refundAmount = payment.getAmount();
        final String refundReason = payment.getFailureReason();
        final String oldStatusName = old.name();
        runAfterCommit(() -> AuditLogBuilder.logSafely(
                userHistoryService,
                actorId,
                null,
                UserActionType.PAYMENT_REFUNDED,
                String.format("Đánh dấu hoàn tiền giao dịch %s (đơn #%d) — %s",
                        refundCode, refundInvoiceId, AuditLogBuilder.formatMoney(refundAmount)),
                "Quản lý đơn hàng",
                "Hoàn tiền thanh toán",
                "Đơn hàng #" + refundInvoiceId,
                List.of(
                        AuditLogBuilder.kv("Mã thanh toán", refundCode),
                        AuditLogBuilder.kv("Số tiền", AuditLogBuilder.formatMoney(refundAmount)),
                        AuditLogBuilder.kv("Ghi chú", refundReason)),
                List.of(AuditLogBuilder.diff("Trạng thái thanh toán", oldStatusName, PaymentStatus.REFUNDED.name())),
                1));

        return toSummaryDTO(payment, invoice);
    }

    /**
     * Releases overdue unpaid online payments safely (reconciles provider API first if available).
     */
    public int expireOverduePayments() {
        List<Payment> overdue = paymentDAO.findOverdueOnlinePayments(LocalDateTime.now(), PageRequest.of(0, 30));
        int processed = 0;
        for (Payment p : overdue) {
            try {
                // Step 1: check provider API outside DB transaction to avoid losing late transfers
                PaymentProvider.ReconcileResult remote = null;
                if (!"MOCK_SANDBOX".equalsIgnoreCase(p.getProvider())) {
                    try {
                        PaymentProvider provider = providerRegistry.getProvider(p.getProvider());
                        if (provider.canReconcile()) {
                            remote = provider.queryTransaction(p);
                        }
                    } catch (Exception ignored) {
                        // Fall through — if remote error, do NOT expire prematurely!
                        remote = new PaymentProvider.ReconcileResult(
                                PaymentProvider.ReconcileStatus.ERROR, null, null, null, "Lỗi kết nối đối soát.");
                    }
                }
                if (remote != null && remote.status() == PaymentProvider.ReconcileStatus.ERROR) {
                    log.debug("Skipping expiration for {} due to reconciliation error; will retry next cycle.",
                            p.getPaymentCode());
                    continue;
                }

                final PaymentProvider.ReconcileResult finalRemote = remote;
                Boolean changed = transactionTemplate.execute(st -> {
                    Invoice inv = invoiceDAO.findByIdForUpdate(p.getInvoiceId()).orElse(null);
                    if (inv == null) {
                        return false;
                    }
                    Payment locked = paymentDAO.findByIdForUpdate(p.getId()).orElse(null);
                    if (locked == null || locked.getStatus() != PaymentStatus.PENDING) {
                        return false;
                    }
                    // If remote API confirmed paid, settle immediately instead of expiring!
                    if (finalRemote != null && finalRemote.status() == PaymentProvider.ReconcileStatus.PAID
                            && normalizeMoney(finalRemote.amount()).compareTo(normalizeMoney(locked.getAmount())) == 0) {
                        markPaymentAndInvoicePaid(locked, inv, locked.getProvider(), finalRemote.providerTxId(),
                                finalRemote.providerTxId(), finalRemote.providerReference(),
                                normalizeMoney(finalRemote.amount()), null,
                                "Tự động đối soát thấy đã thanh toán trước khi hết hạn.", "SYSTEM_SCHEDULER", true);
                        return true;
                    }
                    if (locked.getExpiresAt() == null || locked.getExpiresAt().isAfter(LocalDateTime.now())) {
                        return false;
                    }

                    locked.setStatus(PaymentStatus.EXPIRED);
                    locked.setFailureReason("Quá thời hạn thanh toán (" + properties.getExpiryMinutes() + " phút).");
                    paymentDAO.save(locked);
                    recordEvent(locked.getId(), inv.getId(), locked.getProvider(), null, "EXPIRED",
                            PaymentStatus.PENDING.name(), PaymentStatus.EXPIRED.name(), locked.getAmount(), null,
                            locked.getFailureReason(), "SYSTEM_SCHEDULER");

                    // Update invoice payment status to EXPIRED and release held stock if order is still PENDING
                    if (inv.getStatus() == InvoiceStatus.PENDING
                            && !"PAID".equalsIgnoreCase(inv.getPrimaryPaymentStatus())) {
                        inv.setPaymentStatus("EXPIRED");
                        inv.setStatus(InvoiceStatus.CANCELLED);
                        inv.setNote(truncate(appendNote(inv.getNote(), "Tự động hủy do quá hạn thanh toán."), 200));
                        inv.setUpdatedAt(LocalDateTime.now());
                        invoiceDAO.save(inv);
                        restoreInventoryAndVoucher(inv, "CANCEL");
                        if (statusHistoryDAO != null) {
                            InvoiceStatusHistory hist = new InvoiceStatusHistory();
                            hist.setInvoiceId(inv.getId());
                            hist.setStatus(InvoiceStatus.CANCELLED.name());
                            hist.setChangedBy(null);
                            hist.setChangedAt(LocalDateTime.now());
                            statusHistoryDAO.save(hist);
                        }
                        if (catalogCacheService != null) {
                            catalogCacheService.evict();
                        }
                    }
                    return true;
                });
                if (Boolean.TRUE.equals(changed)) {
                    processed++;
                }
            } catch (Exception ex) {
                log.warn("Error expiring payment {}: {}", p.getPaymentCode(), ex.getMessage());
            }
        }
        return processed;
    }

    @Transactional(readOnly = true)
    public ResponseDTO<PaymentSummaryDTO> listAdminPayments(
            String statusStr, String providerStr, String search, int page, int limit) {
        int safePage = Math.max(1, page);
        int safeLimit = Math.min(Math.max(1, limit), 100);
        PaymentStatus statusFilter = null;
        if (!isBlank(statusStr) && !"ALL".equalsIgnoreCase(statusStr)) {
            statusFilter = PaymentStatus.valueOf(statusStr.trim().toUpperCase(Locale.ROOT));
        }
        String providerFilter = (!isBlank(providerStr) && !"ALL".equalsIgnoreCase(providerStr))
                ? providerStr.trim().toUpperCase(Locale.ROOT)
                : null;

        Page<Payment> rows = paymentDAO.findAdminFiltered(
                statusFilter, providerFilter, PageRequest.of(0, 5000));
        // Batch-load invoices in 1 query instead of N+1 findById calls per payment row
        List<Integer> invoiceIds = rows.getContent().stream()
                .map(Payment::getInvoiceId)
                .filter(id -> id != null)
                .distinct()
                .toList();
        Map<Integer, Invoice> invoiceMap = invoiceIds.isEmpty()
                ? Map.of()
                : invoiceDAO.findAllById(invoiceIds).stream()
                        .collect(Collectors.toMap(Invoice::getId, inv -> inv, (a, b) -> a));
        List<PaymentSummaryDTO> mapped = rows.getContent().stream()
                .map(p -> toSummaryDTO(p, invoiceMap.get(p.getInvoiceId())))
                .filter(dto -> {
                    if (isBlank(search)) return true;
                    return VietnameseSearchUtil.matchesAny(
                            search.trim(),
                            dto.getPaymentCode(),
                            String.valueOf(dto.getInvoiceId()),
                            dto.getOrderCode(),
                            dto.getProviderTxId(),
                            dto.getProviderReference(),
                            dto.getRecipientName(),
                            dto.getUserId());
                })
                .collect(Collectors.toList());

        Pageable pageable = PageRequest.of(safePage - 1, safeLimit);
        Page<PaymentSummaryDTO> paged = VietnameseSearchUtil.toPage(mapped, pageable);
        ResponseDTO<PaymentSummaryDTO> res = new ResponseDTO<>();
        res.setData(paged.getContent());
        res.setTotalItems(paged.getTotalElements());
        res.setTotalPages(paged.getTotalPages());
        return res;
    }

    @Transactional(readOnly = true)
    public List<PaymentEventDTO> getEventsForPayment(Long paymentId) {
        return paymentEventDAO.findByPaymentIdOrderByCreatedAtDescIdDesc(paymentId).stream()
                .map(this::toEventDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<PaymentEventDTO> getEventsForInvoice(Integer invoiceId, String actorId, boolean isStaffOrAdmin) {
        Invoice invoice = invoiceDAO.findById(invoiceId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy đơn hàng #" + invoiceId));
        assertInvoiceAccess(invoice, actorId, isStaffOrAdmin);
        return paymentEventDAO.findByInvoiceIdOrderByCreatedAtDescIdDesc(invoiceId).stream()
                .map(this::toEventDTO)
                .collect(Collectors.toList());
    }

    private Payment createOnlineAttemptLocked(Invoice invoice, String canonicalMethod, int attemptNo, String actorId) {
        String activeCode = properties.resolveActiveOnlineProvider();
        String providerLookup = SePayPgPaymentProvider.PROVIDER_CODE.equals(activeCode)
                ? SePayPgPaymentProvider.PROVIDER_CODE
                : SePayPaymentProvider.PROVIDER_CODE;
        PaymentProvider provider = providerRegistry.getProvider(providerLookup);
        LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(Math.max(5, properties.getExpiryMinutes()));
        String paymentCode = buildPaymentCode(invoice.getId(), attemptNo);
        BigDecimal amount = normalizeMoney(invoice.getTotalAmount());

        PaymentProvider.PaymentInstruction instruction = provider.createInstruction(
                new PaymentProvider.PaymentInstructionRequest(
                        invoice.getId(),
                        paymentCode,
                        amount,
                        "StyleStore " + paymentCode,
                        expiresAt));

        Payment payment = new Payment();
        payment.setInvoiceId(invoice.getId());
        payment.setUserId(invoice.getUser().getId());
        payment.setPaymentCode(paymentCode);
        payment.setProvider(instruction.provider());
        payment.setMethod(canonicalMethod);
        payment.setAmount(amount);
        payment.setCurrency("VND");
        payment.setStatus(PaymentStatus.PENDING);
        payment.setQrUrl(instruction.qrUrl());
        payment.setPaymentUrl(instruction.paymentUrl());
        payment.setBankCode(instruction.bankCode());
        payment.setAccountNumber(instruction.accountNumber());
        payment.setAccountName(instruction.accountName());
        payment.setTransferContent(instruction.transferContent());
        payment.setExpiresAt(expiresAt);

        Payment saved = paymentDAO.save(payment);
        String createdMsg = SePayPgPaymentProvider.PROVIDER_CODE.equals(saved.getProvider())
                ? "Tạo phiên thanh toán trên cổng SePay PG (" + (instruction.sandbox() ? "Sandbox" : "Production") + ")."
                : instruction.sandbox()
                        ? "Tạo mã thanh toán ở chế độ Sandbox kiểm thử."
                        : "Tạo mã VietQR động qua SePay (" + instruction.bankCode() + ").";
        recordEvent(saved.getId(), invoice.getId(), saved.getProvider(), null, "CREATED",
                null, PaymentStatus.PENDING.name(), amount, null, createdMsg, actorId);
        return saved;
    }

    private void markPaymentAndInvoicePaid(
            Payment payment,
            Invoice invoice,
            String eventProvider,
            String providerEventId,
            String providerTxId,
            String providerReference,
            BigDecimal amount,
            String sanitizedPayload,
            String message,
            String actorId,
            boolean signatureValid) {
        PaymentStatus oldPayStatus = payment.getStatus();
        LocalDateTime now = LocalDateTime.now();

        payment.setStatus(PaymentStatus.PAID);
        payment.setProviderTxId(truncate(providerTxId, 120));
        payment.setProviderReference(truncate(providerReference, 120));
        payment.setPaidAt(now);
        payment.setFailureReason(null);
        if (sanitizedPayload != null) {
            payment.setRawPayload(sanitizedPayload);
        }
        paymentDAO.save(payment);

        invoice.setPaymentStatus("PAID");
        invoice.setPaidAt(now);
        if (invoice.getStatus() == InvoiceStatus.PENDING) {
            invoice.setStatus(InvoiceStatus.CONFIRMED);
            if (statusHistoryDAO != null) {
                InvoiceStatusHistory hist = new InvoiceStatusHistory();
                hist.setInvoiceId(invoice.getId());
                hist.setStatus(InvoiceStatus.CONFIRMED.name());
                hist.setChangedBy(null);
                hist.setChangedAt(now);
                statusHistoryDAO.save(hist);
            }
        }
        invoice.setUpdatedAt(now);
        invoiceDAO.save(invoice);

        recordEvent(payment.getId(), invoice.getId(), eventProvider, providerEventId, "PAID",
                oldPayStatus.name(), PaymentStatus.PAID.name(), amount, signatureValid,
                message, actorId);

        final String paidActorId = invoice.getUser() != null ? invoice.getUser().getId() : actorId;
        final Integer paidInvoiceId = invoice.getId();
        final String paidCode = payment.getPaymentCode();
        final String paidRef = providerReference != null ? providerReference : providerTxId;
        final String paidOldStatus = oldPayStatus.name();
        runAfterCommit(() -> AuditLogBuilder.logSafely(
                userHistoryService,
                paidActorId,
                null,
                UserActionType.PAYMENT_CONFIRMED,
                String.format("Xác nhận thanh toán đơn hàng #%d (%s) — %s",
                        paidInvoiceId, paidCode, AuditLogBuilder.formatMoney(amount)),
                "Thanh toán",
                "Xác nhận thanh toán",
                "Đơn hàng #" + paidInvoiceId,
                List.of(
                        AuditLogBuilder.kv("Mã thanh toán", paidCode),
                        AuditLogBuilder.kv("Cổng", eventProvider),
                        AuditLogBuilder.kv("Mã tham chiếu", paidRef),
                        AuditLogBuilder.kv("Số tiền", AuditLogBuilder.formatMoney(amount))),
                List.of(AuditLogBuilder.diff("Trạng thái thanh toán", paidOldStatus, PaymentStatus.PAID.name())),
                1));

        // Dispatch payment confirmed email strictly AFTER DB commit succeeds
        if (emailUtil != null && invoice.getUser() != null && !isBlank(invoice.getUser().getEmail())) {
            String email = invoice.getUser().getEmail().trim();
            InvoiceAllDTO snapshot = buildMinimalEmailDTO(invoice, payment);
            runAfterCommit(() -> CompletableFuture.runAsync(() -> {
                try {
                    emailUtil.sendPaymentConfirmedEmail(email, snapshot, paidCode, paidRef);
                } catch (Exception ex) {
                    log.warn("Failed to send payment confirmed email for invoice #{}: {}", paidInvoiceId, ex.getMessage());
                }
            }));
        }
    }

    private void runAfterCommit(Runnable action) {
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    action.run();
                }
            });
        } else {
            action.run();
        }
    }

    private void restoreInventoryAndVoucher(Invoice invoice, String reason) {
        List<DetailedInvoices> details = new ArrayList<>(detailedInvoicesDAO.findByInvoiceId(invoice.getId()));
        details.sort((a, b) -> Integer.compare(
                a.getVariant() != null && a.getVariant().getId() != null ? a.getVariant().getId() : Integer.MAX_VALUE,
                b.getVariant() != null && b.getVariant().getId() != null ? b.getVariant().getId() : Integer.MAX_VALUE));
        for (DetailedInvoices d : details) {
            ProductSize variant = d.getVariant();
            if (variant == null) continue;
            ProductSize locked = productSizeDAO.findByIdForUpdate(variant.getId()).orElse(variant);
            locked.setQuantity(Math.addExact(locked.getQuantity(), d.getQuantity()));
            productSizeDAO.save(locked);
            if (inventoryTransactionDAO != null) {
                InventoryTransaction tx = new InventoryTransaction();
                tx.setVariant(locked);
                tx.setChangeQty(d.getQuantity());
                tx.setReason(reason);
                tx.setInvoice(invoice);
                tx.setCreatedAt(LocalDateTime.now());
                inventoryTransactionDAO.save(tx);
            }
        }
        if (invoice.getVoucher() != null && voucherDAO != null) {
            voucherDAO.findByCodeForUpdate(invoice.getVoucher().getCode()).ifPresent(v -> {
                if (v.getUsedCount() != null && v.getUsedCount() > 0) {
                    v.setUsedCount(v.getUsedCount() - 1);
                    voucherDAO.save(v);
                }
            });
        }
    }

    private void assertInvoiceAccess(Invoice invoice, String actorId, boolean isStaffOrAdmin) {
        if (isStaffOrAdmin) {
            return;
        }
        boolean isOwner = actorId != null
                && invoice.getUser() != null
                && actorId.equals(invoice.getUser().getId());
        if (!isOwner) {
            throw new AccessDeniedException("Bạn không có quyền truy cập thông tin thanh toán của đơn hàng này.");
        }
    }

    private Payment buildTransientLegacySummary(Invoice invoice) {
        Payment p = new Payment();
        p.setInvoiceId(invoice.getId());
        p.setUserId(invoice.getUser() != null ? invoice.getUser().getId() : null);
        p.setPaymentCode("INV" + String.format("%05d", invoice.getId()));
        p.setProvider(isOnlineMethod(invoice.getPrimaryPaymentMethod()) ? invoice.getPrimaryPaymentMethod() : "COD");
        p.setMethod(invoice.getPrimaryPaymentMethod());
        p.setAmount(normalizeMoney(invoice.getTotalAmount()));
        p.setCurrency("VND");
        p.setStatus(mapLegacyStatus(invoice.getPrimaryPaymentStatus()));
        p.setPaidAt(invoice.getPaidAt());
        p.setCreatedAt(invoice.getOrderDate());
        return p;
    }

    private PaymentStatus mapLegacyStatus(String raw) {
        if (raw == null) return PaymentStatus.PENDING;
        return switch (raw.trim().toUpperCase(Locale.ROOT)) {
            case "PAID" -> PaymentStatus.PAID;
            case "FAILED" -> PaymentStatus.FAILED;
            case "EXPIRED" -> PaymentStatus.EXPIRED;
            case "REFUNDED" -> PaymentStatus.REFUNDED;
            default -> PaymentStatus.PENDING;
        };
    }

    public PaymentSummaryDTO toSummaryDTO(Payment p, Invoice invoice) {
        boolean isMock = "MOCK_SANDBOX".equalsIgnoreCase(p.getProvider());
        boolean isPgSandbox = SePayPgPaymentProvider.PROVIDER_CODE.equalsIgnoreCase(p.getProvider())
                && properties.getSepayPg().isSandboxEnv();
        boolean isSandbox = isMock || isPgSandbox;
        boolean retryable = isOnlineMethod(p.getMethod())
                && p.getStatus().isRetryable()
                && (invoice == null
                        || (invoice.getStatus() != InvoiceStatus.CANCELLED
                                && invoice.getStatus() != InvoiceStatus.RETURNED
                                && !"PAID".equalsIgnoreCase(invoice.getPrimaryPaymentStatus())));
        boolean reconcileAvail = false;
        if (!"COD".equalsIgnoreCase(p.getProvider()) && !isSandbox) {
            try {
                reconcileAvail = providerRegistry.getProvider(p.getProvider()).canReconcile();
            } catch (Exception ignored) {
                reconcileAvail = false;
            }
        }
        return PaymentSummaryDTO.builder()
                .id(p.getId())
                .invoiceId(p.getInvoiceId())
                .orderCode(p.getInvoiceId() != null ? String.format("#INV-%05d", p.getInvoiceId()) : null)
                .invoiceStatus(invoice != null && invoice.getStatus() != null ? invoice.getStatus().name() : null)
                .invoicePaymentStatus(invoice != null ? invoice.getPrimaryPaymentStatus() : null)
                .paymentCode(p.getPaymentCode())
                .provider(p.getProvider())
                .method(p.getMethod())
                .amount(p.getAmount())
                .currency(p.getCurrency())
                .status(p.getStatus().name())
                .providerTxId(p.getProviderTxId())
                .providerReference(p.getProviderReference())
                .paymentUrl(p.getPaymentUrl())
                .qrUrl(p.getQrUrl())
                .bankCode(p.getBankCode())
                .accountNumber(p.getAccountNumber())
                .accountName(p.getAccountName())
                .transferContent(p.getTransferContent())
                .failureReason(p.getFailureReason())
                .expiresAt(p.getExpiresAt())
                .paidAt(p.getPaidAt())
                .createdAt(p.getCreatedAt())
                .serverTime(LocalDateTime.now())
                .sandbox(isSandbox)
                .retryable(retryable)
                .reconcileAvailable(reconcileAvail)
                .recipientName(invoice != null ? invoice.getRecipientName() : null)
                .userId(p.getUserId())
                .build();
    }

    private PaymentEventDTO toEventDTO(PaymentEvent ev) {
        return PaymentEventDTO.builder()
                .id(ev.getId())
                .paymentId(ev.getPaymentId())
                .invoiceId(ev.getInvoiceId())
                .provider(ev.getProvider())
                .providerEventId(ev.getProviderEventId())
                .eventType(ev.getEventType())
                .oldStatus(ev.getOldStatus())
                .newStatus(ev.getNewStatus())
                .amount(ev.getAmount())
                .signatureValid(ev.getSignatureValid())
                .message(ev.getMessage())
                .actorId(ev.getActorId())
                .createdAt(ev.getCreatedAt())
                .build();
    }

    private InvoiceAllDTO buildMinimalEmailDTO(Invoice invoice, Payment payment) {
        InvoiceAllDTO dto = new InvoiceAllDTO();
        dto.setId(invoice.getId());
        dto.setOrderDate(invoice.getOrderDate());
        dto.setRecipientName(invoice.getRecipientName());
        dto.setRecipientPhone(invoice.getRecipientPhone());
        dto.setAddress(invoice.getAddress());
        dto.setSubtotal(invoice.getSubtotal());
        dto.setDiscountAmount(invoice.getDiscountAmount());
        dto.setShippingFee(invoice.getShippingFee());
        dto.setTotalAmount(payment.getAmount());
        dto.setPaymentMethod(payment.getMethod());
        dto.setPaymentStatus(PaymentStatus.PAID.name());
        dto.setPaidAt(payment.getPaidAt());
        dto.setStatus(invoice.getStatus().name());
        return dto;
    }

    private void recordEvent(
            Long paymentId,
            Integer invoiceId,
            String provider,
            String providerEventId,
            String eventType,
            String oldStatus,
            String newStatus,
            BigDecimal amount,
            Boolean signatureValid,
            String message,
            String actorId) {
        PaymentEvent ev = new PaymentEvent();
        ev.setPaymentId(paymentId);
        ev.setInvoiceId(invoiceId);
        ev.setProvider(provider != null ? provider : "UNKNOWN");
        ev.setProviderEventId(truncate(providerEventId, 120));
        ev.setEventType(truncate(eventType, 40));
        ev.setOldStatus(oldStatus);
        ev.setNewStatus(newStatus);
        ev.setAmount(amount);
        ev.setSignatureValid(signatureValid);
        ev.setMessage(truncate(message, 480));
        ev.setActorId(truncate(actorId, 100));
        paymentEventDAO.save(ev);
    }

    private void recordEventSafe(
            Long paymentId,
            Integer invoiceId,
            String provider,
            String providerEventId,
            String eventType,
            String oldStatus,
            String newStatus,
            BigDecimal amount,
            Boolean signatureValid,
            String message,
            String actorId) {
        try {
            recordEvent(paymentId, invoiceId, provider, providerEventId, eventType,
                    oldStatus, newStatus, amount, signatureValid, message, actorId);
        } catch (Exception ex) {
            log.debug("Could not persist rejected webhook event: {}", ex.getMessage());
        }
    }

    public static String buildPaymentCode(Integer invoiceId, int attemptNo) {
        int safeId = invoiceId != null ? Math.abs(invoiceId) : 0;
        int safeAttempt = Math.max(1, Math.min(99, attemptNo));
        return String.format("SS%05d%02d", safeId, safeAttempt);
    }

    private String resolveBankDisplayName() {
        PaymentProperties.SePayProperties sp = properties.getSepay();
        if (!isBlank(sp.getBankDisplayName())) return sp.getBankDisplayName().trim();
        if (!isBlank(sp.getBankCode())) return sp.getBankCode().trim();
        return null;
    }

    private static BigDecimal normalizeMoney(BigDecimal val) {
        if (val == null) return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        return val.setScale(2, RoundingMode.HALF_UP);
    }

    private static String appendNote(String existing, String extra) {
        if (isBlank(existing)) return extra;
        return existing.trim() + " | " + extra;
    }

    private static String truncate(String val, int maxLen) {
        if (val == null) return null;
        return val.length() <= maxLen ? val : val.substring(0, maxLen);
    }

    private static boolean isBlank(String val) {
        return val == null || val.trim().isEmpty();
    }

    public record WebhookOutcome(int httpStatus, boolean success, String status, String message) {
        public static WebhookOutcome paid(String msg) {
            return new WebhookOutcome(200, true, "PAID", msg);
        }
        public static WebhookOutcome duplicate(String msg) {
            return new WebhookOutcome(200, true, "DUPLICATE_IGNORED", msg);
        }
        public static WebhookOutcome mismatch(String msg) {
            return new WebhookOutcome(200, false, "AMOUNT_MISMATCH", msg);
        }
        public static WebhookOutcome needsReview(String msg) {
            return new WebhookOutcome(200, false, "LATE_PAYMENT_REVIEW", msg);
        }
        public static WebhookOutcome ignored(String msg) {
            return new WebhookOutcome(200, true, "IGNORED", msg);
        }
        public static WebhookOutcome unauthorized(String msg) {
            return new WebhookOutcome(401, false, "UNAUTHORIZED", msg);
        }
    }
}
