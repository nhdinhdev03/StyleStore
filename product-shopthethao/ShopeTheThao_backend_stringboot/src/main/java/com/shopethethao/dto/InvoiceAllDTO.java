package com.shopethethao.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.shopethethao.modules.payments.PaymentSummaryDTO;
import lombok.Data;

@Data
public class InvoiceAllDTO {
    private Integer id;
    private LocalDateTime orderDate;
    private String address;
    private String recipientName;
    private String recipientPhone;
    private String status;
    private String note;
    private String voucherCode;
    private BigDecimal subtotal;
    private BigDecimal discountAmount;
    private BigDecimal shippingFee;
    private BigDecimal totalAmount;
    private String paymentMethod;
    private String paymentStatus;
    private LocalDateTime paidAt;
    private PaymentSummaryDTO payment;
    private String userId;
    private String Fullnames;
    private String cancelReason;
    private List<DetailedInvoicesDTO> detailedInvoices;
}
