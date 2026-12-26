package com.shopethethao.modules.invoices;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;

@Repository
public interface InvoiceDAO extends JpaRepository<Invoice, Integer> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM Invoice i WHERE i.id = :id")
    Optional<Invoice> findByIdForUpdate(@Param("id") Integer id);

    @Query("SELECT i FROM Invoice i WHERE i.status = :status")
    Page<Invoice> findByStatus(@Param("status") InvoiceStatus status, Pageable pageable);

    @Query("SELECT i FROM Invoice i WHERE i.status IN :statuses")
    Page<Invoice> findByStatusIn(@Param("statuses") List<InvoiceStatus> statuses, Pageable pageable);

    List<Invoice> findByUser_IdOrderByOrderDateDesc(String userId);

    long countByUser_IdAndStatus(String userId, InvoiceStatus status);

    Optional<Invoice> findByUser_IdAndIdempotencyKey(String userId, UUID idempotencyKey);

    boolean existsByUser_IdAndVoucher_IdAndStatusNotIn(
            String userId,
            Integer voucherId,
            Collection<InvoiceStatus> excludedStatuses);

    @Query("SELECT i.status, COUNT(i), COALESCE(SUM(i.totalAmount), 0) FROM Invoice i GROUP BY i.status")
    List<Object[]> aggregateSummaryByStatus();

    @Query(value = """
            SELECT TOP (12)
                CONVERT(varchar(10), CAST(order_date AS date), 23) AS dayKey,
                COALESCE(SUM(total_amount), 0) AS revenue,
                COUNT(*) AS orderCount
            FROM dbo.Invoices
            WHERE status NOT IN ('CANCELLED', 'RETURNED')
            GROUP BY CAST(order_date AS date)
            ORDER BY CAST(order_date AS date) DESC
            """, nativeQuery = true)
    List<Object[]> aggregateRecentDailyRevenue();
}
