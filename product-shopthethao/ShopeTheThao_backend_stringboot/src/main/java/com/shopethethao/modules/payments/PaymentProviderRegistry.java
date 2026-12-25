package com.shopethethao.modules.payments;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

/**
 * Registry resolving PaymentProvider adapters by code.
 * Adding a new gateway (e.g., payOS, VNPay, MoMo) only requires declaring a Spring @Component implementing PaymentProvider.
 */
@Component
public class PaymentProviderRegistry {

    private final Map<String, PaymentProvider> providers = new ConcurrentHashMap<>();

    public PaymentProviderRegistry(List<PaymentProvider> providerBeans) {
        if (providerBeans != null) {
            for (PaymentProvider p : providerBeans) {
                providers.put(p.getProviderCode().toUpperCase(Locale.ROOT), p);
            }
        }
    }

    public PaymentProvider getProvider(String code) {
        if (code == null || code.isBlank()) {
            throw new IllegalArgumentException("Mã cổng thanh toán không được để trống.");
        }
        String normalized = code.trim().toUpperCase(Locale.ROOT);
        if ("MOCK_SANDBOX".equals(normalized)) {
            normalized = SePayPaymentProvider.PROVIDER_CODE;
        }
        PaymentProvider provider = providers.get(normalized);
        if (provider == null) {
            throw new IllegalArgumentException("Cổng thanh toán '" + code + "' chưa được hỗ trợ.");
        }
        return provider;
    }
}
