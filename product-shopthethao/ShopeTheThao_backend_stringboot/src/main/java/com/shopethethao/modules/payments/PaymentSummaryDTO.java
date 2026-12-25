package com.shopethethao.modules.payments;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonInclude;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class PaymentSummaryDTO {
    private Long id;
    private Integer invoiceId;
    private String orderCode;
    private String invoiceStatus;
    private String invoicePaymentStatus;
    private String paymentCode;
    private String provider;
    private String method;
    private BigDecimal amount;
    private String currency;
    private String status;
    private String providerTxId;
    private String providerReference;
    private String paymentUrl;
    private String qrUrl;
    private String bankCode;
    private String accountNumber;
    private String accountName;
    private String transferContent;
    private String failureReason;
    private LocalDateTime expiresAt;
    private LocalDateTime paidAt;
    private LocalDateTime createdAt;
    private LocalDateTime serverTime;
    private boolean sandbox;
    private boolean retryable;
    private boolean reconcileAvailable;
    private String recipientName;
    private String userId;
}
