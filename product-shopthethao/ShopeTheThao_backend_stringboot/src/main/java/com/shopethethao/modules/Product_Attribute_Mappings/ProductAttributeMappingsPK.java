package com.shopethethao.modules.product_Attribute_Mappings;

import java.io.Serializable;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Embeddable
public class ProductAttributeMappingsPK implements Serializable {

    @Column(name = "product_id")
    private Integer productId;

    @Column(name = "attribute_id")
    private Integer attributeId;
}
