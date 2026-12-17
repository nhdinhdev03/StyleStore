package com.shopethethao.modules.productSizes;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.shopethethao.modules.colors.Color;
import com.shopethethao.modules.products.Product;
import com.shopethethao.modules.size.Size;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Entity
@Table(name = "Product_Variants")
@Getter
@Setter
@EqualsAndHashCode(of = "id")
@ToString(exclude = {"size", "color", "product"})
@NoArgsConstructor
@AllArgsConstructor
public class ProductSize {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "sku", nullable = false, unique = true, length = 64)
    private String sku;

    @Column(name = "stock_quantity", nullable = false)
    private int quantity;

    @Column(name = "price", nullable = false, precision = 18, scale = 2)
    private BigDecimal price;

    @Column(name = "compare_at_price", precision = 18, scale = 2)
    private BigDecimal compareAtPrice;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    @Column(name = "deleted_by", length = 100)
    private String deletedBy;

    @Column(name = "previous_status", length = 30)
    private String previousStatus;

    @ManyToOne
    @JoinColumn(name = "size_id", referencedColumnName = "id", nullable = false,
                foreignKey = @ForeignKey(name = "FK_ProductVariants_Size"))
    private Size size;

    @ManyToOne
    @JoinColumn(name = "color_id", referencedColumnName = "id",
                foreignKey = @ForeignKey(name = "FK_ProductVariants_Color"))
    private Color color;

    @ManyToOne
    @JsonBackReference("product-sizes")
    @JoinColumn(name = "product_id", referencedColumnName = "id", nullable = false,
                foreignKey = @ForeignKey(name = "FK_ProductVariants_Product"))
    private Product product;

    @JsonProperty("stockQuantity")
    public int getStockQuantity() {
        return quantity;
    }

    @JsonProperty("stockQuantity")
    public void setStockQuantity(Integer stockQty) {
        if (stockQty != null) {
            this.quantity = stockQty;
        }
    }
}
