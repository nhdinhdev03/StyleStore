package com.shopethethao.modules.detailed_invoices;

import java.math.BigDecimal;
import java.util.Map;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.shopethethao.modules.invoices.Invoice;
import com.shopethethao.modules.productSizes.ProductSize;
import com.shopethethao.modules.products.Product;
import com.shopethethao.modules.size.Size;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Min;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Entity
@Table(name = "Detailed_Invoices")
@Getter
@Setter
@EqualsAndHashCode(of = "id")
@ToString(exclude = {"invoice", "variant"})
@AllArgsConstructor
@NoArgsConstructor
public class DetailedInvoices {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "invoice_id", referencedColumnName = "id", nullable = false,
                foreignKey = @ForeignKey(name = "FK_DetailedInvoices_Invoice_New"))
    @JsonBackReference("invoice-details")
    private Invoice invoice;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "variant_id", referencedColumnName = "id", nullable = false,
                foreignKey = @ForeignKey(name = "FK_DetailedInvoices_Variant"))
    private ProductSize variant;

    @Column(name = "product_name", nullable = false, length = 255)
    private String productName;

    @Column(name = "sku", nullable = false, length = 64)
    private String sku;

    @Column(name = "size_name", nullable = false, length = 50)
    private String sizeName;

    @Column(name = "color_name", length = 50)
    private String colorName;

    @Min(value = 1, message = "Quantity must be greater than or equal to 1")
    @Column(name = "quantity", nullable = false)
    private int quantity;

    @Column(name = "unit_price", nullable = false, precision = 18, scale = 2)
    private BigDecimal unitPrice;

    @Column(name = "line_total", insertable = false, updatable = false, precision = 18, scale = 2)
    private BigDecimal lineTotal;

    @JsonProperty("lineTotal")
    public BigDecimal getLineTotal() {
        if (lineTotal != null) {
            return lineTotal;
        }
        return unitPrice != null ? unitPrice.multiply(BigDecimal.valueOf(quantity)) : BigDecimal.ZERO;
    }

    @JsonProperty("product")
    public Product getProduct() {
        return variant != null ? variant.getProduct() : null;
    }

    @JsonProperty("size")
    public Object getSize() {
        if (variant != null && variant.getSize() != null) {
            return variant.getSize();
        }
        return sizeName != null ? Map.of("name", sizeName) : null;
    }

    @JsonProperty("paymentMethod")
    public String getPaymentMethod() {
        return invoice != null ? invoice.getPrimaryPaymentMethod() : "COD";
    }

    @JsonProperty("invoiceId")
    public Integer resolveInvoiceId() {
        return invoice != null ? invoice.getId() : null;
    }

    @JsonProperty("orderDate")
    public java.time.LocalDateTime resolveOrderDate() {
        return invoice != null ? invoice.getOrderDate() : null;
    }

    @JsonProperty("orderStatus")
    public String resolveOrderStatus() {
        return invoice != null && invoice.getStatus() != null ? invoice.getStatus().name() : null;
    }

    @JsonProperty("customerName")
    public String resolveCustomerName() {
        if (invoice == null) return null;
        if (invoice.getRecipientName() != null && !invoice.getRecipientName().isBlank()) {
            return invoice.getRecipientName();
        }
        return invoice.getUser() != null ? invoice.getUser().getFullname() : null;
    }

    @JsonProperty("customerPhone")
    public String resolveCustomerPhone() {
        if (invoice == null) return null;
        if (invoice.getRecipientPhone() != null && !invoice.getRecipientPhone().isBlank()) {
            return invoice.getRecipientPhone();
        }
        return invoice.getUser() != null ? invoice.getUser().getPhone() : null;
    }

    @JsonProperty("productSku")
    public String resolveProductSku() {
        return sku;
    }
}
