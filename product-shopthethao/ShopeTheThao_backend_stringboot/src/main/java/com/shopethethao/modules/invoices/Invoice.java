package com.shopethethao.modules.invoices;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonManagedReference;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.cancelReason.CancelReason;
import com.shopethethao.modules.detailed_invoices.DetailedInvoices;
import com.shopethethao.modules.vouchers.Voucher;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Entity
@Table(name = "Invoices")
@Getter
@Setter
@EqualsAndHashCode(of = "id")
@ToString(exclude = {"cancelReason", "detailedInvoices", "voucher", "user"})
@NoArgsConstructor
@AllArgsConstructor
public class Invoice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "idempotency_key", nullable = false)
    private UUID idempotencyKey;

    @Column(name = "order_date", nullable = false)
    private LocalDateTime orderDate;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "recipient_name", nullable = false, length = 100)
    private String recipientName;

    @Column(name = "recipient_phone", nullable = false, length = 15)
    private String recipientPhone;

    @Column(name = "shipping_address", nullable = false, length = 500)
    private String shippingAddress;

    @Column(name = "status", nullable = false, length = 20)
    @Enumerated(EnumType.STRING)
    private InvoiceStatus status = InvoiceStatus.PENDING;

    @Column(name = "note", length = 200)
    private String note;

    @Column(name = "subtotal", nullable = false, precision = 18, scale = 2)
    private BigDecimal subtotal = BigDecimal.ZERO;

    @Column(name = "discount_amount", nullable = false, precision = 18, scale = 2)
    private BigDecimal discountAmount = BigDecimal.ZERO;

    @Column(name = "shipping_fee", nullable = false, precision = 18, scale = 2)
    private BigDecimal shippingFee = BigDecimal.ZERO;

    @Column(name = "total_amount", insertable = false, updatable = false, precision = 18, scale = 2)
    private BigDecimal totalAmount;

    @Column(name = "payment_method", nullable = false, length = 30)
    private String paymentMethod = "COD";

    @Column(name = "payment_status", nullable = false, length = 20)
    private String paymentStatus = "UNPAID";

    @Column(name = "paid_at")
    private LocalDateTime paidAt;

    @JsonIgnore
    @Column(name = "row_version", insertable = false, updatable = false)
    private byte[] rowVersion;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "voucher_id", foreignKey = @ForeignKey(name = "FK_Invoices_Voucher"))
    private Voucher voucher;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "cancel_reason_id", foreignKey = @ForeignKey(name = "FK_Invoices_CancelReason"))
    private CancelReason cancelReason;

    @OneToMany(mappedBy = "invoice", fetch = FetchType.LAZY, cascade = CascadeType.PERSIST)
    @JsonManagedReference("invoice-details")
    private List<DetailedInvoices> detailedInvoices = new ArrayList<>();

    @ManyToOne(optional = false)
    @JoinColumn(name = "user_id", nullable = false,
                foreignKey = @ForeignKey(name = "FK_Invoices_User"),
                columnDefinition = "NVARCHAR(100)")
    private Account user;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (orderDate == null) orderDate = now;
        updatedAt = now;
        if (idempotencyKey == null) idempotencyKey = UUID.randomUUID();
        if (recipientName == null || recipientName.trim().isEmpty()) {
            recipientName = user != null && user.getFullname() != null ? user.getFullname() : "Khách hàng";
        }
        if (recipientPhone == null || recipientPhone.trim().isEmpty()) {
            recipientPhone = user != null && user.getPhone() != null ? user.getPhone() : "0900000000";
        }
        if (shippingAddress == null) shippingAddress = "";
        if (paymentMethod == null || paymentMethod.trim().isEmpty()) paymentMethod = "COD";
        if (paymentStatus == null || paymentStatus.trim().isEmpty()) paymentStatus = "UNPAID";
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    @JsonProperty("address")
    public String getAddress() {
        return shippingAddress;
    }

    @JsonProperty("address")
    public void setAddress(String address) {
        this.shippingAddress = address;
    }

    @JsonProperty("totalAmount")
    public BigDecimal getTotalAmount() {
        if (totalAmount != null) {
            return totalAmount;
        }
        BigDecimal sub = subtotal != null ? subtotal : BigDecimal.ZERO;
        BigDecimal disc = discountAmount != null ? discountAmount : BigDecimal.ZERO;
        BigDecimal ship = shippingFee != null ? shippingFee : BigDecimal.ZERO;
        return sub.subtract(disc).add(ship).max(BigDecimal.ZERO);
    }

    @JsonIgnore
    public String getPrimaryPaymentMethod() {
        return paymentMethod != null && !paymentMethod.trim().isEmpty() ? paymentMethod : "COD";
    }

    @JsonIgnore
    public String getPrimaryPaymentStatus() {
        return paymentStatus != null && !paymentStatus.trim().isEmpty() ? paymentStatus : "UNPAID";
    }
}
