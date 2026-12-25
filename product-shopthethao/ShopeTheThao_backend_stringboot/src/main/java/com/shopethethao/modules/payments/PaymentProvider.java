package com.shopethethao.modules.payments;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;

/**
 * Extensible Payment Provider Adapter contract.
 * Currently implemented by SePayPaymentProvider (VietQR + HMAC-SHA256 webhook).
 * Future gateways (payOS, VNPay, MoMo, ZaloPay) plug in cleanly via PaymentProviderRegistry
 * without altering Invoice or OrderCheckoutService business logic.
 */
public interface PaymentProvider {

    String getProviderCode();

    boolean isConfigured();

    boolean canReconcile();

    PaymentInstruction createInstruction(PaymentInstructionRequest request);

    WebhookParseResult verifyAndParseWebhook(String rawBody, Map<String, String> headers);

    ReconcileResult queryTransaction(Payment payment);

    record PaymentInstructionRequest(
            Integer invoiceId,
            String paymentCode,
            BigDecimal amount,
            String description,
            LocalDateTime expiresAt) {
    }

    record PaymentInstruction(
            String provider,
            String qrUrl,
            String paymentUrl,
            String bankCode,
            String accountNumber,
            String accountName,
            String transferContent,
            boolean sandbox) {
    }

    record WebhookParseResult(
            boolean signatureValid,
            String rejectionReason,
            String providerEventId,
            String providerTxId,
            String providerReference,
            String paymentCode,
            String transferType,
            BigDecimal amount,
            String currency,
            String sanitizedPayload,
            String description) {

        public static WebhookParseResult rejected(String reason, String sanitizedPayload) {
            return new WebhookParseResult(false, reason, null, null, null, null, null, null, "VND", sanitizedPayload, null);
        }
    }

    enum ReconcileStatus {
        PAID,
        NOT_FOUND,
        UNSUPPORTED,
        ERROR
    }

    record ReconcileResult(
            ReconcileStatus status,
            String providerTxId,
            String providerReference,
            BigDecimal amount,
            String message) {
    }
}
