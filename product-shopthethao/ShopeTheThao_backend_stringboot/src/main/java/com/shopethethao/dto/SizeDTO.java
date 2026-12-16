package com.shopethethao.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class SizeDTO {
    private Integer id;
    private String name;
    private int quantity;
    private BigDecimal price;
}
