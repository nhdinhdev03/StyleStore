package com.shopethethao.modules.receipt_Products;

import java.io.Serializable;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Embeddable
public class ReceiptProductPK implements Serializable {

    @Column(name = "receipt_id")
    private Integer receiptId;

    @Column(name = "variant_id")
    private Integer variantId;
}
