package com.shopethethao.modules.payments;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentEventDTO {
    private Long id;
    private Long paymentId;
    private Integer invoiceId;
    private String provider;
    private String providerEventId;
    private String eventType;
    private String oldStatus;
    private String newStatus;
    private BigDecimal amount;
    private Boolean signatureValid;
    private String message;
    private String actorId;
    private LocalDateTime createdAt;
}
