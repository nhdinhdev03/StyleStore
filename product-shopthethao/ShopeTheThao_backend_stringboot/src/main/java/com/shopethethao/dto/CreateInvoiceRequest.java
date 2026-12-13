package com.shopethethao.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateInvoiceRequest {

    @NotBlank(message = "Địa chỉ giao hàng không được để trống")
    private String address;

    private String note;

    @NotBlank(message = "Phương thức thanh toán không được để trống")
    private String paymentMethod;

    private String couponCode;

    @NotEmpty(message = "Danh sách sản phẩm không được để trống")
    @Valid
    private List<OrderItemRequest> items;

    @Data
    public static class OrderItemRequest {
        @NotNull(message = "Mã sản phẩm không được để trống")
        private Integer productId;

        private Integer sizeId;

        private String sizeName;

        @Min(value = 1, message = "Số lượng sản phẩm phải lớn hơn hoặc bằng 1")
        private int quantity;
    }
}
