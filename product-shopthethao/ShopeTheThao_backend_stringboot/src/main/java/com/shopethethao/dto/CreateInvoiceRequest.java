package com.shopethethao.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

@Data
public class CreateInvoiceRequest {

    private Integer addressId;

    private String recipientName;

    private String recipientPhone;

    private String recipientEmail;

    private String address;

    private String note;

    private String paymentMethod;

    private String couponCode;

    @NotEmpty(message = "Danh sách sản phẩm không được để trống")
    @Valid
    private List<OrderItemRequest> items;

    @Data
    public static class OrderItemRequest {
        private Integer variantId;

        private Integer productId;

        private Integer sizeId;

        private String sizeName;

        private Integer colorId;

        @Min(value = 1, message = "Số lượng sản phẩm phải lớn hơn hoặc bằng 1")
        private int quantity;
    }
}
