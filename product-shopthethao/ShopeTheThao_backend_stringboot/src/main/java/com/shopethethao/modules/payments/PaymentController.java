package com.shopethethao.modules.payments;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.auth.payload.response.MessageResponse;
import com.shopethethao.auth.security.AuthRateLimitService;
import com.shopethethao.dto.ResponseDTO;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    @Autowired(required = false)
    private AuthRateLimitService rateLimitService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    /** Public non-secret payment capabilities for Storefront Checkout UI. */
    @GetMapping("/config")
    public ResponseEntity<PaymentConfigDTO> getConfig() {
        return ResponseEntity.ok(paymentService.getPublicConfig());
    }

    /** Latest payment status and VietQR instruction for an invoice (owner or staff/admin). */
    @GetMapping("/invoice/{invoiceId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<PaymentSummaryDTO> getByInvoice(@PathVariable Integer invoiceId) {
        return ResponseEntity.ok(paymentService.getLatestPaymentForInvoice(
                invoiceId, getAuthenticatedUserId(), isStaffOrAdmin()));
    }

    /** Payment event audit trail for an invoice (owner or staff/admin). */
    @GetMapping("/invoice/{invoiceId}/events")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<PaymentEventDTO>> getInvoiceEvents(@PathVariable Integer invoiceId) {
        return ResponseEntity.ok(paymentService.getEventsForInvoice(
                invoiceId, getAuthenticatedUserId(), isStaffOrAdmin()));
    }

    /** Creates a new online payment attempt for an unpaid order (prevents duplicate orders). */
    @PostMapping("/invoice/{invoiceId}/retry")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> retryPayment(@PathVariable Integer invoiceId) {
        String userId = getAuthenticatedUserId();
        if (rateLimitService != null && !isStaffOrAdmin()
                && !rateLimitService.allowRequest("payment-retry", userId, 8, 5 * 60_000L)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Bạn thao tác tạo lại mã thanh toán quá nhanh. Vui lòng thử lại sau ít phút."));
        }
        return ResponseEntity.ok(paymentService.retryPayment(invoiceId, userId, isStaffOrAdmin()));
    }

    /** Lookup payment by payment code (owner or staff/admin). */
    @GetMapping("/{paymentCode}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<PaymentSummaryDTO> getByCode(@PathVariable String paymentCode) {
        return ResponseEntity.ok(paymentService.getPaymentByCode(
                paymentCode, getAuthenticatedUserId(), isStaffOrAdmin()));
    }

    /** Cancels an active unpaid payment session (owner or staff/admin). */
    @PostMapping("/{paymentCode}/cancel")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<PaymentSummaryDTO> cancelPayment(@PathVariable String paymentCode) {
        return ResponseEntity.ok(paymentService.cancelPaymentByCode(
                paymentCode, getAuthenticatedUserId(), isStaffOrAdmin()));
    }

    /**
     * Strictly gated local sandbox simulator.
     * Disabled (HTTP 403) unless app.payment.mock-enabled=true.
     */
    @PostMapping("/{paymentCode}/sandbox-simulate")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> simulateSandbox(
            @PathVariable String paymentCode,
            @RequestBody(required = false) Map<String, String> body) {
        String outcome = body != null ? body.getOrDefault("outcome", "PAID") : "PAID";
        return ResponseEntity.ok(paymentService.simulateSandbox(
                paymentCode, outcome, getAuthenticatedUserId(), isStaffOrAdmin()));
    }

    /** Signed POST form fields to redirect browser straight to SePay PG hosted checkout. */
    @GetMapping("/{paymentCode}/checkout-form")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> getCheckoutForm(@PathVariable String paymentCode) {
        return ResponseEntity.ok(paymentService.buildSePayPgCheckoutForm(
                paymentCode, getAuthenticatedUserId(), isStaffOrAdmin()));
    }

    /**
     * SePay Payment Gateway IPN endpoint (VietQR / NAPAS QR / International Cards).
     * Publicly reachable by SePay, fail-closed X-Secret-Key verified inside SePayPgPaymentProvider.
     */
    @PostMapping("/webhook/sepay-pg/ipn")
    public ResponseEntity<Map<String, Object>> sepayPgIpn(
            @RequestBody String rawBody,
            @RequestHeader Map<String, String> headers) {
        PaymentService.WebhookOutcome outcome = paymentService.handleSePayPgIpn(rawBody, headers);
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("success", outcome.success());
        body.put("status", outcome.status());
        body.put("message", outcome.message());
        return ResponseEntity.status(outcome.httpStatus()).body(body);
    }

    /**
     * SePay server-to-server Webhook endpoint.
     * Publicly reachable by SePay, fail-closed HMAC-SHA256 / API Key verified inside SePayPaymentProvider.
     */
    @PostMapping("/webhook/sepay")
    public ResponseEntity<Map<String, Object>> sepayWebhook(
            @RequestBody String rawBody,
            @RequestHeader Map<String, String> headers) {
        PaymentService.WebhookOutcome outcome = paymentService.handleSePayWebhook(rawBody, headers);
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("success", outcome.success());
        body.put("status", outcome.status());
        body.put("message", outcome.message());
        return ResponseEntity.status(outcome.httpStatus()).body(body);
    }

    /** Admin / Staff transaction ledger list with filtering. */
    @GetMapping("/admin")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<ResponseDTO<PaymentSummaryDTO>> adminList(
            @RequestParam(value = "status", required = false, defaultValue = "ALL") String status,
            @RequestParam(value = "provider", required = false, defaultValue = "ALL") String provider,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "page", defaultValue = "1") int page,
            @RequestParam(value = "limit", defaultValue = "20") int limit) {
        return ResponseEntity.ok(paymentService.listAdminPayments(status, provider, search, page, limit));
    }

    @GetMapping("/admin/{paymentId}/events")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<List<PaymentEventDTO>> adminEvents(@PathVariable Long paymentId) {
        return ResponseEntity.ok(paymentService.getEventsForPayment(paymentId));
    }

    @PostMapping("/admin/{paymentId}/reconcile")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<PaymentSummaryDTO> adminReconcile(@PathVariable Long paymentId) {
        return ResponseEntity.ok(paymentService.reconcilePayment(paymentId, getAuthenticatedUserId()));
    }

    @PostMapping("/admin/{paymentId}/refund")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<PaymentSummaryDTO> adminRefund(
            @PathVariable Long paymentId,
            @RequestBody(required = false) Map<String, String> body) {
        String note = body != null ? body.get("note") : null;
        return ResponseEntity.ok(paymentService.markRefunded(paymentId, note, getAuthenticatedUserId()));
    }

    private String getAuthenticatedUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            return null;
        }
        return auth.getName();
    }

    private boolean isStaffOrAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getAuthorities() == null) {
            return false;
        }
        return auth.getAuthorities().stream().anyMatch(a -> {
            String role = a.getAuthority();
            return "ROLE_ADMIN".equals(role)
                    || "ROLE_MANAGER".equals(role)
                    || "ROLE_STAFF".equals(role);
        });
    }
}
