package com.shopethethao.modules.product_Attribute_Mappings;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.shopethethao.modules.product_Attributes.ProductAttributes;
import com.shopethethao.modules.products.Product;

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
@Table(name = "Product_Attribute_Mappings")
@Data
@AllArgsConstructor
@NoArgsConstructor
public class ProductAttributeMappings {

    @EmbeddedId
    private ProductAttributeMappingsPK id = new ProductAttributeMappingsPK();

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("productId")
    @JoinColumn(name = "product_id", nullable = false, foreignKey = @ForeignKey(name = "FK_ProductAttributes_Product_New"))
    @JsonBackReference("product-attributes")
    private Product product;

    @ManyToOne
    @MapsId("attributeId")
    @JoinColumn(name = "attribute_id", referencedColumnName = "id", nullable = false, foreignKey = @ForeignKey(name = "FK_ProductAttributes_Attribute_New"))
    private ProductAttributes attribute;

    @Column(name = "value", nullable = false, length = 255)
    private String value = "";

    @JsonProperty("name")
    public String getAttributeName() {
        return attribute != null ? attribute.getName() : null;
    }
}
