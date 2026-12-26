package com.shopethethao.modules.payments;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * SePay Payment Gateway (PG) adapter supporting hosted Sandbox & Production checkout
 * (VietQR, NAPAS QR, and international cards Visa/Master/JCB), IPN (X-Secret-Key),
 * and REST API v1 order reconciliation (Basic Auth).
 */
@Component
public class SePayPgPaymentProvider implements PaymentProvider {

    public static final String PROVIDER_CODE = "SEPAY_PG";

    private static final Logger log = LoggerFactory.getLogger(SePayPgPaymentProvider.class);
    private static final int MAX_SANITIZED_PAYLOAD_LEN = 3800;

    /** Exact official SePay PG signing field order (empty, 0, and "0" values must be skipped). */
    private static final List<String> SIGNED_FIELD_ORDER = List.of(
            "order_amount",
            "merchant",
            "currency",
            "operation",
            "order_description",
            "order_invoice_number",
            "customer_id",
            "payment_method",
            "success_url",
            "error_url",
            "cancel_url");

    private final PaymentProperties properties;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    @Value("${app.frontend.url:http://localhost:3000}")
    private String frontendUrl = "http://localhost:3000";

    public SePayPgPaymentProvider(PaymentProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
    }

    public void setFrontendUrl(String frontendUrl) {
        this.frontendUrl = frontendUrl;
    }

    @Override
    public String getProviderCode() {
        return PROVIDER_CODE;
    }

    @Override
    public boolean isConfigured() {
        return properties.isSePayPgReady();
    }

    @Override
    public boolean canReconcile() {
        return isConfigured();
    }

    @Override
    public PaymentInstruction createInstruction(PaymentInstructionRequest request) {
        PaymentProperties.SePayPgProperties pg = properties.getSepayPg();
        return new PaymentInstruction(
                PROVIDER_CODE,
                null,
                pg.resolveCheckoutUrl(),
                pg.isSandboxEnv() ? "SePay PG (Sandbox)" : "SePay Payment Gateway",
                pg.getMerchantId().trim(),
                "StyleStore VN",
                request.paymentCode(),
                pg.isSandboxEnv());
    }

    /**
     * Generates the backend-signed HTML POST form payload for SePay PG checkout/init.
     * Secret key never leaves the backend.
     */
    public Map<String, Object> buildSignedCheckoutForm(Payment payment) {
        if (!isConfigured()) {
            throw new IllegalStateException("SePay Payment Gateway chưa được cấu hình trên máy chủ.");
        }
        PaymentProperties.SePayPgProperties pg = properties.getSepayPg();
        String baseFrontend = (frontendUrl != null && !frontendUrl.isBlank())
                ? frontendUrl.trim().replaceAll("/+$", "")
                : "http://localhost:3000";
        String returnUrl = baseFrontend + "/payment/" + payment.getInvoiceId();
        String amountStr = payment.getAmount() != null
                ? String.valueOf(payment.getAmount().longValueExact())
                : "0";

        Map<String, String> fields = new LinkedHashMap<>();
        fields.put("merchant", pg.getMerchantId().trim());
        fields.put("currency", "VND");
        fields.put("order_amount", amountStr);
        fields.put("operation", "PURCHASE");
        fields.put("order_description", "Thanh toan don hang " + payment.getPaymentCode());
        fields.put("order_invoice_number", payment.getPaymentCode());
        if (payment.getUserId() != null && !payment.getUserId().isBlank()) {
            fields.put("customer_id", payment.getUserId().trim());
        }
        if (pg.getPaymentMethod() != null && !pg.getPaymentMethod().isBlank()) {
            fields.put("payment_method", pg.getPaymentMethod().trim().toUpperCase(Locale.ROOT));
        }
        fields.put("success_url", returnUrl);
        fields.put("error_url", returnUrl);
        fields.put("cancel_url", returnUrl);

        String signature = computeCheckoutSignature(fields, pg.getSecretKey().trim());
        fields.put("signature", signature);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("actionUrl", pg.resolveCheckoutUrl());
        result.put("sandbox", pg.isSandboxEnv());
        result.put("fields", fields);
        return result;
    }

    /**
     * Computes Base64(HMAC-SHA256(signedString, secretKey)) using exact SePay PG field order.
     * Skips empty, null, 0, and "0" values per official specification.
     */
    public static String computeCheckoutSignature(Map<String, String> fields, String secretKey) {
        List<String> parts = new ArrayList<>();
        for (String key : SIGNED_FIELD_ORDER) {
            String val = fields.get(key);
            if (val == null) continue;
            String trimmed = val.trim();
            if (trimmed.isEmpty() || "0".equals(trimmed)) continue;
            parts.add(key + "=" + trimmed);
        }
        String signedString = String.join(",", parts);
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretKey.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] rawHmac = mac.doFinal(signedString.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(rawHmac);
        } catch (Exception ex) {
            throw new IllegalStateException("Cannot compute SePay PG checkout signature.", ex);
        }
    }

    @Override
    public WebhookParseResult verifyAndParseWebhook(String rawBody, Map<String, String> headers) {
        if (rawBody == null || rawBody.isBlank()) {
            return WebhookParseResult.rejected("Payload IPN trống.", null);
        }
        String expectedSecret = properties.getSepayPg().resolveIpnSecret();
        if (expectedSecret.isEmpty()) {
            return WebhookParseResult.rejected("Chưa cấu hình SEPAY_PG_SECRET_KEY / SEPAY_PG_IPN_SECRET_KEY trên máy chủ.", null);
        }
        String providedKey = getHeaderIgnoreCase(headers, "x-secret-key");
        if (providedKey == null || !PaymentSignatureUtil.constantTimeEquals(expectedSecret, providedKey.trim())) {
            return WebhookParseResult.rejected("Header X-Secret-Key không hợp lệ.", null);
        }

        try {
            JsonNode root = objectMapper.readTree(rawBody);
            String notificationType = readText(root, "notification_type");
            JsonNode orderNode = root.get("order");
            JsonNode txNode = root.get("transaction");

            String orderInvoiceNumber = readText(orderNode, "order_invoice_number");
            String orderStatus = readText(orderNode, "order_status");
            String orderCurrency = readText(orderNode, "order_currency");
            if (isBlank(orderCurrency)) orderCurrency = "VND";

            BigDecimal amount = null;
            if (orderNode != null && orderNode.has("order_amount") && !orderNode.get("order_amount").isNull()) {
                amount = new BigDecimal(orderNode.get("order_amount").asText("0").trim());
            }

            String txId = readText(txNode, "id");
            String refCode = readText(txNode, "reference_code");
            if (isBlank(refCode)) refCode = readText(orderNode, "order_id");

            boolean isPaidNotification = "ORDER_PAID".equalsIgnoreCase(notificationType)
                    || "CAPTURED".equalsIgnoreCase(orderStatus);

            Map<String, Object> safe = new LinkedHashMap<>();
            safe.put("notification_type", notificationType);
            safe.put("order_invoice_number", orderInvoiceNumber);
            safe.put("order_status", orderStatus);
            safe.put("order_amount", amount);
            safe.put("order_currency", orderCurrency);
            safe.put("transaction_id", txId);
            safe.put("reference_code", refCode);
            safe.put("timestamp", readText(root, "timestamp"));
            String sanitized = truncate(objectMapper.writeValueAsString(safe), MAX_SANITIZED_PAYLOAD_LEN);

            String eventId = !isBlank(txId)
                    ? txId
                    : (!isBlank(refCode) ? refCode + "-" + notificationType : null);

            return new WebhookParseResult(
                    true,
                    null,
                    eventId,
                    !isBlank(txId) ? txId : refCode,
                    refCode,
                    orderInvoiceNumber != null ? orderInvoiceNumber.toUpperCase(Locale.ROOT) : null,
                    isPaidNotification ? "in" : "ignored",
                    amount,
                    orderCurrency.toUpperCase(Locale.ROOT),
                    sanitized,
                    "SePay PG IPN: " + (notificationType != null ? notificationType : "EVENT"));
        } catch (Exception ex) {
            log.warn("Failed to parse SePay PG IPN JSON: {}", ex.getMessage());
            return WebhookParseResult.rejected("Nội dung JSON IPN không hợp lệ.", null);
        }
    }

    @Override
    public ReconcileResult queryTransaction(Payment payment) {
        if (!canReconcile()) {
            return new ReconcileResult(ReconcileStatus.UNSUPPORTED, null, null, null,
                    "Chưa cấu hình SePay PG Merchant ID / Secret Key.");
        }
        PaymentProperties.SePayPgProperties pg = properties.getSepayPg();
        try {
            String url = pg.resolveApiBaseUrl() + "/v1/order/detail/" + payment.getPaymentCode();
            String basicToken = Base64.getEncoder().encodeToString(
                    (pg.getMerchantId().trim() + ":" + pg.getSecretKey().trim()).getBytes(StandardCharsets.UTF_8));
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(8))
                    .header("Authorization", "Basic " + basicToken)
                    .header("Accept", "application/json")
                    .GET()
                    .build();

            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (resp.statusCode() == 404) {
                return new ReconcileResult(ReconcileStatus.NOT_FOUND, null, null, null,
                        "Đơn hàng chưa khởi tạo thanh toán trên SePay PG.");
            }
            if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
                return new ReconcileResult(ReconcileStatus.ERROR, null, null, null,
                        "SePay PG API phản hồi HTTP " + resp.statusCode() + ".");
            }

            JsonNode root = objectMapper.readTree(resp.body());
            JsonNode data = root.has("data") ? root.get("data") : root;
            String status = readText(data, "order_status");
            String orderId = readText(data, "order_id");
            BigDecimal amount = null;
            if (data.has("order_amount") && !data.get("order_amount").isNull()) {
                amount = new BigDecimal(data.get("order_amount").asText("0").trim());
            }

            if ("CAPTURED".equalsIgnoreCase(status)) {
                String txId = orderId;
                JsonNode txs = data.get("transactions");
                if (txs != null && txs.isArray() && txs.size() > 0) {
                    String firstTxId = readText(txs.get(0), "id");
                    if (!isBlank(firstTxId)) txId = firstTxId;
                }
                return new ReconcileResult(ReconcileStatus.PAID, txId, orderId, amount,
                        "Đã đối soát CAPTURED thành công từ SePay PG API.");
            }
            return new ReconcileResult(ReconcileStatus.NOT_FOUND, null, orderId, amount,
                    "Trạng thái hiện tại trên SePay PG: " + (status != null ? status : "CHƯA THANH TOÁN"));
        } catch (Exception ex) {
            log.warn("SePay PG reconciliation failed for {}: {}", payment.getPaymentCode(), ex.getMessage());
            return new ReconcileResult(ReconcileStatus.ERROR, null, null, null,
                    "Không thể kết nối SePay PG API lúc này.");
        }
    }

    private static String getHeaderIgnoreCase(Map<String, String> headers, String target) {
        if (headers == null || target == null) return null;
        for (Map.Entry<String, String> entry : headers.entrySet()) {
            if (entry.getKey() != null && entry.getKey().equalsIgnoreCase(target)) {
                return entry.getValue();
            }
        }
        return null;
    }

    private static String readText(JsonNode node, String field) {
        if (node == null || !node.has(field) || node.get(field).isNull()) return null;
        String val = node.get(field).asText();
        return val != null && !val.isBlank() ? val.trim() : null;
    }

    private static String truncate(String val, int maxLen) {
        if (val == null) return null;
        return val.length() <= maxLen ? val : val.substring(0, maxLen);
    }

    private static boolean isBlank(String val) {
        return val == null || val.trim().isEmpty();
    }
}
