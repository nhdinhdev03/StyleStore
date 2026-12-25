package com.shopethethao.modules.payments;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Safe public payment capability metadata returned to Storefront Checkout UI.
 * Contains zero API keys, secrets, tokens, or bank account credentials.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentConfigDTO {
    private String activeOnlineProvider;
    private boolean onlineAvailable;
    private boolean sandboxMode;
    private int expiryMinutes;
    private String bankDisplayName;
    private List<PaymentMethodOption> methods;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PaymentMethodOption {
        private String code;
        private String label;
        private String description;
        private boolean enabled;
        private boolean sandbox;
        private String provider;
        private String unavailableReason;
    }
}
