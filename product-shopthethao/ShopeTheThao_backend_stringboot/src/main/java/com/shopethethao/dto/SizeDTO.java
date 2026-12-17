package com.shopethethao.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class SizeDTO {
    private Integer id;
    private Integer variantId;
    private String sku;
    private String name;
    private String colorName;
    private int quantity;
    private BigDecimal price;
    private BigDecimal compareAtPrice;
}
