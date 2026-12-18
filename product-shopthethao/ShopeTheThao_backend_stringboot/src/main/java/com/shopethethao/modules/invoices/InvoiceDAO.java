package com.shopethethao.modules.invoices;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface InvoiceDAO extends JpaRepository<Invoice, Integer> {

    @Query("SELECT i FROM Invoice i WHERE i.status = :status ORDER BY i.orderDate DESC")
    Page<Invoice> findByStatus(@Param("status") InvoiceStatus status, Pageable pageable);

    @Query("SELECT i FROM Invoice i WHERE i.status IN :statuses ORDER BY i.orderDate DESC")
    Page<Invoice> findByStatusIn(@Param("statuses") List<InvoiceStatus> statuses, Pageable pageable);

    List<Invoice> findByUser_IdOrderByOrderDateDesc(String userId);

    Optional<Invoice> findByUser_IdAndIdempotencyKey(String userId, UUID idempotencyKey);

    boolean existsByUser_IdAndVoucher_IdAndStatusNotIn(
            String userId,
            Integer voucherId,
            Collection<InvoiceStatus> excludedStatuses);
}
