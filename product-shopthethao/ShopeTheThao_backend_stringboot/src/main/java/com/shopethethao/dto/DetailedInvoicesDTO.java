package com.shopethethao.dto;

import java.math.BigDecimal;
import java.util.List;

import lombok.Data;

@Data
public class DetailedInvoicesDTO {
    private Integer id;
    private Integer invoiceId;
    private Integer variantId;
    private Integer productId;
    private String productName;
    private String sku;
    private String colorName;
    private int quantity;
    private BigDecimal unitPrice;
    private BigDecimal lineTotal;
    private String paymentMethod;
    private List<String> productImages;
    private List<SizeDTO> productSizes;
    private String selectedSize;
}
