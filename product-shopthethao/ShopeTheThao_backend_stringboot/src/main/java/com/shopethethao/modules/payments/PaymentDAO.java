package com.shopethethao.modules.payments;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;

@Repository
public interface PaymentDAO extends JpaRepository<Payment, Long> {

    Optional<Payment> findByPaymentCodeIgnoreCase(String paymentCode);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Payment p WHERE UPPER(p.paymentCode) = UPPER(:code)")
    Optional<Payment> findByPaymentCodeForUpdate(@Param("code") String code);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Payment p WHERE p.id = :id")
    Optional<Payment> findByIdForUpdate(@Param("id") Long id);

    Optional<Payment> findTopByInvoiceIdOrderByCreatedAtDescIdDesc(Integer invoiceId);

    List<Payment> findByInvoiceIdOrderByCreatedAtDescIdDesc(Integer invoiceId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Payment p WHERE p.invoiceId = :invoiceId AND p.status IN :statuses ORDER BY p.id DESC")
    List<Payment> findByInvoiceIdAndStatusInForUpdate(
            @Param("invoiceId") Integer invoiceId,
            @Param("statuses") Collection<PaymentStatus> statuses);

    boolean existsByProviderAndProviderTxId(String provider, String providerTxId);

    @Query("SELECT p FROM Payment p WHERE p.status IN ('PENDING', 'PROCESSING') AND p.expiresAt IS NOT NULL AND p.expiresAt <= :now AND p.provider <> 'COD' ORDER BY p.expiresAt ASC")
    List<Payment> findOverdueOnlinePayments(@Param("now") LocalDateTime now, Pageable pageable);

    @Query("SELECT p FROM Payment p WHERE (:status IS NULL OR p.status = :status) AND (:provider IS NULL OR UPPER(p.provider) = UPPER(:provider)) ORDER BY p.createdAt DESC, p.id DESC")
    Page<Payment> findAdminFiltered(
            @Param("status") PaymentStatus status,
            @Param("provider") String provider,
            Pageable pageable);

    long countByStatus(PaymentStatus status);
}
