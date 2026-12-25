package com.shopethethao.modules.payments;

import java.util.Set;

/**
 * Payment lifecycle states supporting COD, VietQR/SePay bank transfer, and future gateways.
 * Terminal states (REFUNDED) cannot transition further; PAID can only transition to REFUNDED.
 */
public enum PaymentStatus {
    PENDING,
    PROCESSING,
    PAID,
    FAILED,
    EXPIRED,
    CANCELLED,
    REFUNDED;

    private static final Set<PaymentStatus> TERMINAL_UNPAID = Set.of(FAILED, EXPIRED, CANCELLED);

    public boolean isTerminal() {
        return this == PAID || this == REFUNDED || TERMINAL_UNPAID.contains(this);
    }

    public boolean isRetryable() {
        return TERMINAL_UNPAID.contains(this);
    }

    public boolean canTransitionTo(PaymentStatus target) {
        if (target == null || target == this) {
            return false;
        }
        return switch (this) {
            case PENDING -> target == PROCESSING
                    || target == PAID
                    || target == FAILED
                    || target == EXPIRED
                    || target == CANCELLED;
            case PROCESSING -> target == PAID
                    || target == FAILED
                    || target == EXPIRED
                    || target == CANCELLED;
            case PAID -> target == REFUNDED;
            case FAILED, EXPIRED, CANCELLED, REFUNDED -> false;
        };
    }

    /**
     * Maps PaymentStatus into the existing CHECK-constrained dbo.Invoices.payment_status column:
     * ('UNPAID', 'PENDING', 'PAID', 'FAILED', 'EXPIRED', 'REFUNDED').
     */
    public String toInvoicePaymentStatus(boolean isCod) {
        return switch (this) {
            case PENDING, PROCESSING -> isCod ? "UNPAID" : "PENDING";
            case PAID -> "PAID";
            case FAILED, CANCELLED -> "FAILED";
            case EXPIRED -> "EXPIRED";
            case REFUNDED -> "REFUNDED";
        };
    }
}
