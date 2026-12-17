package com.shopethethao.dto;

import java.time.LocalDate;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonFormat;

import lombok.Data;

@Data
public class StockReceiptDTO {
    private Integer id;
    private Integer supplierId;
    private String supplierName;
    private Integer brandId;
    private String brandName;
    private String createdById;
    private String createdByName;
    private String note;

    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate orderDate;

    private List<ReceiptProductDTO> receiptProducts;
}
