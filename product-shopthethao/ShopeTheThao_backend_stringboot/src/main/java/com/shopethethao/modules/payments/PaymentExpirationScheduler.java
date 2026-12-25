package com.shopethethao.modules.payments;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Periodically reconciles and expires overdue unpaid online payment attempts,
 * releasing held inventory and voucher counts atomically.
 */
@Component
public class PaymentExpirationScheduler {

    private static final Logger log = LoggerFactory.getLogger(PaymentExpirationScheduler.class);

    private final PaymentProperties properties;
    private final PaymentService paymentService;

    public PaymentExpirationScheduler(PaymentProperties properties, PaymentService paymentService) {
        this.properties = properties;
        this.paymentService = paymentService;
    }

    @Scheduled(fixedDelay = 60_000L, initialDelay = 45_000L)
    public void runExpirationSweep() {
        if (!properties.isExpiryJobEnabled()) {
            return;
        }
        try {
            int count = paymentService.expireOverduePayments();
            if (count > 0) {
                log.info("Payment expiration sweep processed {} overdue online payment(s).", count);
            }
        } catch (Exception ex) {
            log.warn("Payment expiration sweep error: {}", ex.getMessage());
        }
    }
}
