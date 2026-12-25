package com.shopethethao.modules.stock_receipts;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;

@Repository
public interface StockReceiptsDAO extends JpaRepository<StockReceipt, Integer> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM StockReceipt s WHERE s.id = :id")
    Optional<StockReceipt> findByIdForUpdate(@Param("id") Integer id);

    List<StockReceipt> findBySupplierId(int supplierId);

    @Query("SELECT DISTINCT s FROM StockReceipt s " +
           "LEFT JOIN s.supplier sup " +
           "LEFT JOIN s.createdBy cb " +
           "LEFT JOIN s.receiptProducts rp " +
           "LEFT JOIN rp.variant v " +
           "LEFT JOIN v.product p " +
           "LEFT JOIN p.brand b " +
           "WHERE (:searchText IS NULL OR " +
           "LOWER(sup.name) LIKE LOWER(CONCAT('%', :searchText, '%')) OR " +
           "LOWER(b.name) LIKE LOWER(CONCAT('%', :searchText, '%')) OR " +
           "LOWER(p.name) LIKE LOWER(CONCAT('%', :searchText, '%')) OR " +
           "LOWER(v.sku) LIKE LOWER(CONCAT('%', :searchText, '%')) OR " +
           "LOWER(s.note) LIKE LOWER(CONCAT('%', :searchText, '%')) OR " +
           "LOWER(cb.fullname) LIKE LOWER(CONCAT('%', :searchText, '%')) OR " +
           "CAST(s.id AS string) LIKE CONCAT('%', :searchText, '%') OR " +
           "FORMAT(s.order_date, 'dd/MM/yyyy') LIKE CONCAT('%', :searchText, '%'))")
    Page<StockReceipt> searchStockReceipts(@Param("searchText") String searchText, Pageable pageable);

    List<StockReceipt> findByDeletedAtIsNull(Sort sort);

    Page<StockReceipt> findByDeletedAtIsNull(Pageable pageable);

    List<StockReceipt> findByDeletedAtIsNotNullOrderByDeletedAtDesc();
}
