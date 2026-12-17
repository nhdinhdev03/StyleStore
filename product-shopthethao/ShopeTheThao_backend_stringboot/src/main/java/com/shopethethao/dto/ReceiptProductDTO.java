package com.shopethethao.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class ReceiptProductDTO {
    private Integer variantId;
    private Integer productId;
    private String productName;
    private String sku;
    private Integer sizeId;
    private String sizeName;
    private String colorName;
    private String brandName;
    private Integer quantity;
    private BigDecimal price;
    private BigDecimal totalAmount;
}
