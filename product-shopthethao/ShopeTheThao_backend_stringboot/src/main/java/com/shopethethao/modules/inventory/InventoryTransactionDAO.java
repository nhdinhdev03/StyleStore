package com.shopethethao.modules.inventory;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface InventoryTransactionDAO extends JpaRepository<InventoryTransaction, Long> {

    List<InventoryTransaction> findByVariant_IdOrderByCreatedAtDesc(Integer variantId);

    boolean existsByVariant_Id(Integer variantId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM InventoryTransaction it WHERE it.receipt.id = :receiptId")
    void deleteByReceiptId(@Param("receiptId") Integer receiptId);
}
