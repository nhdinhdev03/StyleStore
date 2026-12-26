package com.shopethethao.modules.payments;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * SePay VietQR + Webhook (HMAC-SHA256 / API Key) provider adapter.
 * Supports SePay-connected Vietnamese banks via Napas 24/7 dynamic VietQR
 * (MBBank, TPBank, ACB, VPBank, Sacombank, KienLongBank; SePay Bank Webhook does not support Techcombank).
 */
@Component
public class SePayPaymentProvider implements PaymentProvider {

    public static final String PROVIDER_CODE = "SEPAY";

    private static final Logger log = LoggerFactory.getLogger(SePayPaymentProvider.class);
    private static final Pattern PAYMENT_CODE_PATTERN = Pattern.compile("(?<![A-Z0-9])(SS\\d{7,16})(?![A-Z0-9])",
            Pattern.CASE_INSENSITIVE);
    private static final int MAX_SANITIZED_PAYLOAD_LEN = 3800;

    private final PaymentProperties properties;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public SePayPaymentProvider(PaymentProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
    }

    @Override
    public String getProviderCode() {
        return PROVIDER_CODE;
    }

    @Override
    public boolean isConfigured() {
        return properties.isSePayLiveReady();
    }

    @Override
    public boolean canReconcile() {
        return properties.isSePayReconcileConfigured();
    }

    @Override
    public PaymentInstruction createInstruction(PaymentInstructionRequest request) {
        PaymentProperties.SePayProperties sp = properties.getSepay();
        long vndAmount = request.amount() != null
                ? request.amount().longValueExact()
                : 0L;
        String transferContent = request.paymentCode();

        if (isConfigured()) {
            String qrBase = isBlank(sp.getQrBaseUrl()) ? "https://qr.sepay.vn/img" : sp.getQrBaseUrl().trim();
            UriComponentsBuilder builder = UriComponentsBuilder.fromUriString(qrBase)
                    .queryParam("acc", sp.getAccountNumber().trim())
                    .queryParam("bank", sp.getBankCode().trim())
                    .queryParam("amount", vndAmount)
                    .queryParam("des", transferContent);
            if (!isBlank(sp.getQrTemplate())) {
                builder.queryParam("template", sp.getQrTemplate().trim());
            }
            String qrUrl = builder.encode(StandardCharsets.UTF_8).toUriString();
            return new PaymentInstruction(
                    PROVIDER_CODE,
                    qrUrl,
                    null,
                    sp.getBankCode().trim(),
                    sp.getAccountNumber().trim(),
                    sp.getAccountName().trim(),
                    transferContent,
                    false);
        }

        // Dev/QA local sandbox placeholder (only reachable when app.payment.mock-enabled=true)
        String demoBank = isBlank(sp.getBankCode()) ? "Ngân hàng Sandbox" : sp.getBankCode().trim();
        String demoAcc = isBlank(sp.getAccountNumber()) ? "SANDBOX-00000000" : sp.getAccountNumber().trim();
        String demoName = isBlank(sp.getAccountName()) ? "STYLESTORE SANDBOX" : sp.getAccountName().trim();
        return new PaymentInstruction(
                "MOCK_SANDBOX",
                null,
                null,
                demoBank,
                demoAcc,
                demoName,
                transferContent,
                true);
    }

    @Override
    public WebhookParseResult verifyAndParseWebhook(String rawBody, Map<String, String> headers) {
        if (rawBody == null || rawBody.isBlank()) {
            return WebhookParseResult.rejected("Payload webhook trống.", null);
        }

        PaymentProperties.SePayProperties sp = properties.getSepay();
        String webhookSecret = sp.getWebhookSecret();
        String webhookApiKey = sp.getWebhookApiKey();

        // Fail-closed: reject everything if neither HMAC secret nor API key is configured
        boolean hasSecret = !isBlank(webhookSecret);
        boolean hasApiKey = !isBlank(webhookApiKey);
        if (!hasSecret && !hasApiKey) {
            return WebhookParseResult.rejected("Webhook chưa được cấu hình khóa xác thực trên máy chủ.", null);
        }

        boolean signatureValid;
        if (hasSecret) {
            String sigHeader = getHeaderIgnoreCase(headers, "x-sepay-signature");
            String tsHeader = getHeaderIgnoreCase(headers, "x-sepay-timestamp");
            signatureValid = PaymentSignatureUtil.verifySePayHmac(
                    rawBody,
                    tsHeader,
                    sigHeader,
                    webhookSecret,
                    Instant.now().getEpochSecond(),
                    properties.getWebhookMaxDriftSeconds());
            if (!signatureValid) {
                return WebhookParseResult.rejected("Chữ ký HMAC-SHA256 hoặc timestamp không hợp lệ.", null);
            }
        } else {
            String authHeader = getHeaderIgnoreCase(headers, "authorization");
            signatureValid = PaymentSignatureUtil.verifySePayApiKey(authHeader, webhookApiKey);
            if (!signatureValid) {
                return WebhookParseResult.rejected("API Key xác thực webhook không hợp lệ.", null);
            }
        }

        return parseVerifiedPayload(rawBody, true);
    }

    public WebhookParseResult parseVerifiedPayload(String rawBody, boolean signatureValid) {
        try {
            JsonNode root = objectMapper.readTree(rawBody);
            String txId = readText(root, "id");
            String gateway = readText(root, "gateway");
            String transactionDate = readText(root, "transactionDate");
            String accountNumber = readText(root, "accountNumber");
            String rawCode = readText(root, "code");
            String content = readText(root, "content");
            String transferType = readText(root, "transferType");
            String description = readText(root, "description");
            String referenceCode = readText(root, "referenceCode");
            String currency = readText(root, "currency");
            if (isBlank(currency)) {
                currency = "VND";
            }

            BigDecimal amount = null;
            JsonNode amountNode = root.get("transferAmount");
            if (amountNode != null && !amountNode.isNull()) {
                if (amountNode.isNumber()) {
                    amount = amountNode.decimalValue();
                } else {
                    String numStr = amountNode.asText().trim();
                    if (!numStr.isEmpty()) {
                        amount = new BigDecimal(numStr);
                    }
                }
            }

            String paymentCode = extractPaymentCode(rawCode, content, description);

            // Build sanitized JSON (strict allowlist — never store raw auth headers or unexpected secrets)
            Map<String, Object> safe = new LinkedHashMap<>();
            safe.put("id", txId);
            safe.put("gateway", gateway);
            safe.put("transactionDate", transactionDate);
            safe.put("accountNumber", maskAccount(accountNumber));
            safe.put("code", rawCode);
            safe.put("paymentCode", paymentCode);
            safe.put("transferType", transferType);
            safe.put("transferAmount", amount);
            safe.put("currency", currency);
            safe.put("referenceCode", referenceCode);
            safe.put("content", truncate(content, 200));
            String sanitized = truncate(objectMapper.writeValueAsString(safe), MAX_SANITIZED_PAYLOAD_LEN);

            String providerEventId = !isBlank(txId)
                    ? txId
                    : (!isBlank(referenceCode) ? referenceCode : null);

            return new WebhookParseResult(
                    signatureValid,
                    null,
                    providerEventId,
                    txId,
                    referenceCode,
                    paymentCode,
                    transferType,
                    amount,
                    currency.toUpperCase(Locale.ROOT),
                    sanitized,
                    truncate(content != null ? content : description, 200));
        } catch (Exception ex) {
            log.warn("Failed to parse SePay webhook JSON payload: {}", ex.getMessage());
            return WebhookParseResult.rejected("Nội dung JSON webhook không hợp lệ.", null);
        }
    }

    @Override
    public ReconcileResult queryTransaction(Payment payment) {
        if (!canReconcile()) {
            return new ReconcileResult(
                    ReconcileStatus.UNSUPPORTED,
                    null,
                    null,
                    null,
                    "Chưa cấu hình SEPAY_API_TOKEN để đối soát tự động qua API v2.");
        }
        try {
            String base = properties.getSepay().getApiBaseUrl().trim().replaceAll("/+$", "");
            String url = UriComponentsBuilder.fromUriString(base + "/transactions")
                    .queryParam("per_page", 30)
                    .encode(StandardCharsets.UTF_8)
                    .toUriString();

            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(8))
                    .header("Authorization", "Bearer " + properties.getSepay().getApiToken().trim())
                    .header("Accept", "application/json")
                    .GET()
                    .build();

            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
                return new ReconcileResult(
                        ReconcileStatus.ERROR,
                        null,
                        null,
                        null,
                        "SePay API phản hồi mã HTTP " + resp.statusCode() + ".");
            }

            JsonNode root = objectMapper.readTree(resp.body());
            JsonNode rows = root.has("transactions") ? root.get("transactions")
                    : (root.has("data") ? root.get("data") : root);
            if (rows == null || !rows.isArray()) {
                return new ReconcileResult(ReconcileStatus.NOT_FOUND, null, null, null,
                        "Không có dữ liệu giao dịch phù hợp từ SePay API.");
            }

            String targetCode = payment.getPaymentCode().toUpperCase(Locale.ROOT);
            for (JsonNode row : rows) {
                String type = readText(row, "transferType");
                if (isBlank(type)) type = readText(row, "transaction_type");
                String code = readText(row, "code");
                String content = readText(row, "transaction_content");
                if (isBlank(content)) content = readText(row, "content");
                String extracted = extractPaymentCode(code, content, null);
                if (extracted == null || !extracted.equalsIgnoreCase(targetCode)) {
                    continue;
                }
                BigDecimal amountIn = null;
                if (row.has("amount_in") && !row.get("amount_in").isNull()) {
                    amountIn = new BigDecimal(row.get("amount_in").asText("0"));
                } else if (row.has("transferAmount") && !row.get("transferAmount").isNull()) {
                    amountIn = new BigDecimal(row.get("transferAmount").asText("0"));
                }
                boolean isInbound = isBlank(type)
                        ? (amountIn != null && amountIn.compareTo(BigDecimal.ZERO) > 0)
                        : "in".equalsIgnoreCase(type);
                if (!isInbound || amountIn == null || amountIn.compareTo(BigDecimal.ZERO) <= 0) {
                    continue;
                }
                String txId = readText(row, "id");
                String ref = readText(row, "reference_number");
                if (isBlank(ref)) ref = readText(row, "referenceCode");
                return new ReconcileResult(
                        ReconcileStatus.PAID,
                        txId,
                        ref,
                        amountIn,
                        "Đã đối soát thấy giao dịch khớp mã thanh toán trên SePay API.");
            }

            return new ReconcileResult(
                    ReconcileStatus.NOT_FOUND,
                    null,
                    null,
                    null,
                    "Chưa ghi nhận giao dịch tiền vào khớp mã " + payment.getPaymentCode() + " trên SePay API.");
        } catch (Exception ex) {
            log.warn("SePay reconciliation API call failed for {}: {}", payment.getPaymentCode(), ex.getMessage());
            return new ReconcileResult(
                    ReconcileStatus.ERROR,
                    null,
                    null,
                    null,
                    "Không thể kết nối SePay API để đối soát lúc này.");
        }
    }

    public static String extractPaymentCode(String rawCode, String content, String description) {
        if (!isBlank(rawCode)) {
            Matcher m = PAYMENT_CODE_PATTERN.matcher(rawCode.trim());
            if (m.find()) {
                return m.group(1).toUpperCase(Locale.ROOT);
            }
            String cleaned = rawCode.trim().toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]", "");
            if (cleaned.startsWith("SS") && cleaned.length() >= 7 && cleaned.length() <= 32) {
                return cleaned;
            }
        }
        for (String text : new String[] { content, description }) {
            if (isBlank(text)) continue;
            Matcher m = PAYMENT_CODE_PATTERN.matcher(text);
            if (m.find()) {
                return m.group(1).toUpperCase(Locale.ROOT);
            }
        }
        return null;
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
        if (node == null || !node.has(field) || node.get(field).isNull()) {
            return null;
        }
        String val = node.get(field).asText();
        return val != null && !val.isBlank() ? val.trim() : null;
    }

    private static String maskAccount(String acc) {
        if (isBlank(acc)) return null;
        String trimmed = acc.trim();
        if (trimmed.length() <= 4) return "****";
        return "****" + trimmed.substring(trimmed.length() - 4);
    }

    private static String truncate(String val, int maxLen) {
        if (val == null) return null;
        return val.length() <= maxLen ? val : val.substring(0, maxLen);
    }

    private static boolean isBlank(String val) {
        return val == null || val.trim().isEmpty();
    }
}
