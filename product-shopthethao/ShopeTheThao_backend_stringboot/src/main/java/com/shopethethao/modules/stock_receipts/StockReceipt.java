package com.shopethethao.modules.stock_receipts;

import java.time.LocalDateTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonManagedReference;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.receipt_Products.ReceiptProduct;
import com.shopethethao.modules.suppliers.Supplier;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "Stock_Receipts")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class StockReceipt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne
    @JoinColumn(name = "supplier_id", nullable = false)
    private Supplier supplier;

    @ManyToOne
    @JoinColumn(name = "created_by", nullable = false)
    private Account createdBy;

    @Column(name = "order_date", nullable = false)
    private LocalDateTime order_date;

    @Column(name = "note", length = 200)
    private String note;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    @Column(name = "deleted_by", length = 100)
    private String deletedBy;

    @Column(name = "previous_status", length = 30)
    private String previousStatus;

    @OneToMany(mappedBy = "stockReceipt", orphanRemoval = true)
    @JsonManagedReference
    private List<ReceiptProduct> receiptProducts;

    @PrePersist
    protected void onCreate() {
        if (order_date == null) {
            order_date = LocalDateTime.now();
        }
    }
}
