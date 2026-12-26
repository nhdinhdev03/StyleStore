package com.shopethethao.modules.products;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonManagedReference;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.shopethethao.modules.brands.Brand;
import com.shopethethao.modules.categories.Categorie;
import com.shopethethao.modules.comments.Comment;
import com.shopethethao.modules.productSizes.ProductSize;
import com.shopethethao.modules.product_Attribute_Mappings.ProductAttributeMappings;
import com.shopethethao.modules.product_Images.ProductImages;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Entity
@Table(name = "Products")
@Getter
@Setter
@EqualsAndHashCode(of = "id")
@ToString(exclude = {"categorie", "brand", "attributeMappings", "sizes", "images", "comments"})
@AllArgsConstructor
@NoArgsConstructor
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "name", nullable = false, length = 255)
    private String name;

    @Column(name = "slug", nullable = false, unique = true, length = 280)
    private String slug;

    @Column(name = "description", columnDefinition = "NVARCHAR(MAX)")
    private String description;

    @Column(name = "status", nullable = false, length = 20)
    private String productStatus = "ACTIVE";

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    @Column(name = "deleted_by", length = 100)
    private String deletedBy;

    @Column(name = "previous_status", length = 30)
    private String previousStatus;

    @ManyToOne
    @JoinColumn(name = "category_id", nullable = false, referencedColumnName = "id",
                foreignKey = @ForeignKey(name = "FK_Products_Category"))
    private Categorie categorie;

    @ManyToOne
    @JoinColumn(name = "brand_id", referencedColumnName = "id",
                foreignKey = @ForeignKey(name = "FK_Products_Brand"))
    private Brand brand;

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnore
    private List<ProductAttributeMappings> attributeMappings = new ArrayList<>();

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference("product-sizes")
    private List<ProductSize> sizes = new ArrayList<>();

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("isPrimary DESC, sortOrder ASC, id ASC")
    @JsonManagedReference("product-images")
    private List<ProductImages> images = new ArrayList<>();

    @JsonIgnore
    @OneToMany(mappedBy = "product", fetch = FetchType.LAZY)
    private List<Comment> comments = new ArrayList<>();

    @Transient
    private BigDecimal transientFallbackPrice;

    @Transient
    @JsonIgnore
    private Integer transientFallbackQuantity;

    @Transient
    @JsonIgnore
    private Double transientRating;

    @Transient
    @JsonIgnore
    private Long transientReviewCount;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) createdAt = now;
        updatedAt = now;
        if (productStatus == null || productStatus.trim().isEmpty()) {
            productStatus = "ACTIVE";
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    // Derived authoritative pricing & stock directly from Product_Variants (single source of truth)
    @JsonProperty("price")
    public BigDecimal getPrice() {
        List<ProductSize> active = activeVariants();
        if (!active.isEmpty()) {
            List<ProductSize> inStock = active.stream().filter(v -> v.getQuantity() > 0).toList();
            List<ProductSize> pool = inStock.isEmpty() ? active : inStock;
            return pool.stream()
                    .map(ProductSize::getPrice)
                    .filter(Objects::nonNull)
                    .filter(p -> p.compareTo(BigDecimal.ZERO) > 0)
                    .min(BigDecimal::compareTo)
                    .orElse(transientFallbackPrice != null ? transientFallbackPrice : BigDecimal.ZERO);
        }
        return transientFallbackPrice != null ? transientFallbackPrice : BigDecimal.ZERO;
    }

    @JsonProperty("price")
    public void setPrice(BigDecimal fallbackPrice) {
        this.transientFallbackPrice = fallbackPrice;
    }

    @JsonProperty("maxPrice")
    public BigDecimal getMaxPrice() {
        List<ProductSize> active = activeVariants();
        if (!active.isEmpty()) {
            return active.stream()
                    .map(ProductSize::getPrice)
                    .filter(Objects::nonNull)
                    .max(BigDecimal::compareTo)
                    .orElse(getPrice());
        }
        return getPrice();
    }

    @JsonProperty("compareAtPrice")
    public BigDecimal getCompareAtPrice() {
        ProductSize primaryVariant = primaryPricingVariant();
        if (primaryVariant != null && primaryVariant.getCompareAtPrice() != null
                && primaryVariant.getPrice() != null
                && primaryVariant.getCompareAtPrice().compareTo(primaryVariant.getPrice()) > 0) {
            return primaryVariant.getCompareAtPrice();
        }
        return null;
    }

    @JsonProperty("discountPercentage")
    public int getDiscountPercentage() {
        BigDecimal compare = getCompareAtPrice();
        BigDecimal current = getPrice();
        if (compare != null && current != null && compare.compareTo(current) > 0 && compare.compareTo(BigDecimal.ZERO) > 0) {
            return compare.subtract(current)
                    .multiply(BigDecimal.valueOf(100))
                    .divide(compare, 0, RoundingMode.HALF_UP)
                    .intValue();
        }
        return 0;
    }

    @JsonProperty("quantity")
    public int getQuantity() {
        List<ProductSize> active = activeVariants();
        if (!active.isEmpty()) {
            return active.stream().mapToInt(v -> Math.max(0, v.getQuantity())).sum();
        }
        return transientFallbackQuantity != null ? transientFallbackQuantity : 0;
    }

    @JsonProperty("quantity")
    public void setQuantity(int fallbackQty) {
        this.transientFallbackQuantity = fallbackQty;
    }

    @JsonProperty("totalQuantity")
    public int getTotalQuantity() {
        return getQuantity();
    }

    @JsonProperty("status")
    public Boolean getStatus() {
        return "ACTIVE".equalsIgnoreCase(productStatus);
    }

    @JsonProperty("status")
    public void setStatus(Object statusVal) {
        if (statusVal == null) {
            return;
        }
        if (statusVal instanceof Boolean b) {
            this.productStatus = b ? "ACTIVE" : "ARCHIVED";
        } else {
            String s = String.valueOf(statusVal).trim().toUpperCase();
            if ("TRUE".equals(s) || "1".equals(s)) {
                this.productStatus = "ACTIVE";
            } else if ("FALSE".equals(s) || "0".equals(s)) {
                this.productStatus = "ARCHIVED";
            } else if ("ACTIVE".equals(s) || "DRAFT".equals(s) || "ARCHIVED".equals(s)) {
                this.productStatus = s;
            }
        }
    }

    @JsonProperty("statusText")
    public String getStatusText() {
        return productStatus;
    }

    @JsonProperty("statusText")
    public void setStatusText(String statusText) {
        if (statusText != null) {
            setStatus(statusText);
        }
    }

    @JsonProperty("attributes")
    public List<ProductAttributeMappings> getAttributes() {
        return attributeMappings;
    }

    @JsonProperty("rating")
    public double getRating() {
        if (transientRating != null) return transientRating;
        if (comments == null || comments.isEmpty()) return 0.0;
        return comments.stream()
                .filter(c -> !Boolean.TRUE.equals(c.getIsHidden()) && c.getRating() != null)
                .mapToInt(Comment::getRating)
                .average()
                .orElse(0.0);
    }

    @JsonProperty("reviewCount")
    public long getReviewCount() {
        if (transientReviewCount != null) return transientReviewCount;
        if (comments == null || comments.isEmpty()) return 0L;
        return comments.stream()
                .filter(c -> !Boolean.TRUE.equals(c.getIsHidden()))
                .count();
    }

    private List<ProductSize> activeVariants() {
        if (sizes == null || sizes.isEmpty()) return List.of();
        List<ProductSize> active = sizes.stream()
                .filter(s -> s.getDeletedAt() == null && !Boolean.FALSE.equals(s.getIsActive()))
                .toList();
        return active.isEmpty() ? sizes.stream().filter(s -> s.getDeletedAt() == null).toList() : active;
    }

    private ProductSize primaryPricingVariant() {
        List<ProductSize> active = activeVariants();
        if (active.isEmpty()) return null;
        List<ProductSize> inStock = active.stream()
                .filter(v -> v.getQuantity() > 0 && v.getPrice() != null && v.getPrice().compareTo(BigDecimal.ZERO) > 0)
                .toList();
        List<ProductSize> pool = inStock.isEmpty() ? active : inStock;
        return pool.stream()
                .filter(v -> v.getPrice() != null)
                .min(Comparator.comparing(ProductSize::getPrice))
                .orElse(null);
    }

    public void addSize(ProductSize size) {
        sizes.add(size);
        size.setProduct(this);
    }

    public void removeSize(ProductSize size) {
        sizes.remove(size);
        size.setProduct(null);
    }

    public void clearSizes() {
        for (ProductSize size : new ArrayList<>(sizes)) {
            removeSize(size);
        }
    }
}
