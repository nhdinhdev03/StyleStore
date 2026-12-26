package com.shopethethao.modules.payments;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import lombok.Data;

/**
 * Payment gateway configuration bound strictly from environment variables / application.properties.
 * Never hardcode API secrets, webhook keys, or merchant tokens here.
 */
@Data
@Component
@ConfigurationProperties(prefix = "app.payment")
public class PaymentProperties {

    /** Active online provider code: SEPAY (default), MOCK_SANDBOX (dev only). */
    private String provider = "SEPAY";

    /** Enables local sandbox simulation endpoint strictly for dev/QA testing. MUST be false in production. */
    private boolean mockEnabled = false;

    /** Default unpaid online payment expiration window in minutes. */
    private int expiryMinutes = 15;

    /** Max timestamp drift allowed for HMAC-SHA256 webhook replay protection (seconds). */
    private long webhookMaxDriftSeconds = 300;

    /** Whether automated expiration scheduler runs (releases stock/voucher of overdue unpaid online orders). */
    private boolean expiryJobEnabled = true;

    private SePayProperties sepay = new SePayProperties();
    private SePayPgProperties sepayPg = new SePayPgProperties();

    @Data
    public static class SePayPgProperties {
        private boolean enabled = false;
        private String env = "sandbox";
        private String merchantId = "";
        private String secretKey = "";
        private String ipnSecretKey = "";
        private String checkoutUrl = "";
        private String apiBaseUrl = "";
        private String paymentMethod = "";

        public boolean isSandboxEnv() {
            return !"production".equalsIgnoreCase(env != null ? env.trim() : "sandbox");
        }

        public String resolveCheckoutUrl() {
            if (!isBlank(checkoutUrl)) return checkoutUrl.trim();
            return isSandboxEnv()
                    ? "https://pay-sandbox.sepay.vn/v1/checkout/init"
                    : "https://pay.sepay.vn/v1/checkout/init";
        }

        public String resolveApiBaseUrl() {
            if (!isBlank(apiBaseUrl)) return apiBaseUrl.trim().replaceAll("/+$", "");
            return isSandboxEnv()
                    ? "https://pgapi-sandbox.sepay.vn"
                    : "https://pgapi.sepay.vn";
        }

        public String resolveIpnSecret() {
            if (!isBlank(ipnSecretKey)) return ipnSecretKey.trim();
            return !isBlank(secretKey) ? secretKey.trim() : "";
        }
    }

    public boolean isSePayPgReady() {
        return sepayPg.isEnabled()
                && !isBlank(sepayPg.getMerchantId())
                && !isBlank(sepayPg.getSecretKey());
    }

    @Data
    public static class SePayProperties {
        private boolean enabled = false;
        private String bankCode = "";
        private String bankDisplayName = "";
        private String accountNumber = "";
        private String accountName = "";
        private String qrBaseUrl = "https://qr.sepay.vn/img";
        private String qrTemplate = "compact";
        private String webhookSecret = "";
        private String webhookApiKey = "";
        private String apiBaseUrl = "https://userapi.sepay.vn/v2";
        private String apiToken = "";
    }

    public boolean isSePayQrConfigured() {
        return sepay.isEnabled()
                && !isBlank(sepay.getBankCode())
                && !isBlank(sepay.getAccountNumber())
                && !isBlank(sepay.getAccountName());
    }

    public boolean isSePayWebhookConfigured() {
        return !isBlank(sepay.getWebhookSecret()) || !isBlank(sepay.getWebhookApiKey());
    }

    public boolean isSePayLiveReady() {
        return isSePayQrConfigured() && isSePayWebhookConfigured();
    }

    public boolean isSePayReconcileConfigured() {
        return !isBlank(sepay.getApiBaseUrl()) && !isBlank(sepay.getApiToken());
    }

    public String resolveActiveOnlineProvider() {
        if (isSePayPgReady()) {
            return "SEPAY_PG";
        }
        if (isSePayLiveReady()) {
            return "SEPAY";
        }
        if (mockEnabled) {
            return "MOCK_SANDBOX";
        }
        return "UNAVAILABLE";
    }

    public boolean isOnlinePaymentAvailable() {
        return !"UNAVAILABLE".equals(resolveActiveOnlineProvider());
    }

    private static boolean isBlank(String val) {
        return val == null || val.trim().isEmpty();
    }
}
