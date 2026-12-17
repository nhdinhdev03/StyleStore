package com.shopethethao.modules.receipt_Products;

import java.math.BigDecimal;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.shopethethao.modules.productSizes.ProductSize;
import com.shopethethao.modules.stock_receipts.StockReceipt;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "Receipt_Products")
@Data
@AllArgsConstructor
@NoArgsConstructor
public class ReceiptProduct {

    @EmbeddedId
    private ReceiptProductPK id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("receiptId")
    @JoinColumn(name = "receipt_id", referencedColumnName = "id",
                foreignKey = @ForeignKey(name = "FK_ReceiptProducts_Receipt"))
    @JsonBackReference
    private StockReceipt stockReceipt;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("variantId")
    @JoinColumn(name = "variant_id", referencedColumnName = "id",
                foreignKey = @ForeignKey(name = "FK_ReceiptProducts_Variant"))
    @JsonIgnore
    private ProductSize variant;

    @Column(name = "quantity", nullable = false)
    private int quantity;

    @Column(name = "price", nullable = false, precision = 18, scale = 2)
    private BigDecimal price;

    @Column(name = "total_amount", insertable = false, updatable = false, precision = 18, scale = 2)
    private BigDecimal total_amount;
}
