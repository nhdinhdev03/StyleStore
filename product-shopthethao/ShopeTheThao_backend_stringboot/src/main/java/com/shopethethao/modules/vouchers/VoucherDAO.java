package com.shopethethao.modules.vouchers;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;

@Repository
public interface VoucherDAO extends JpaRepository<Voucher, Integer> {

    Optional<Voucher> findByCodeIgnoreCase(String code);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT v FROM Voucher v WHERE UPPER(v.code) = UPPER(:code)")
    Optional<Voucher> findByCodeForUpdate(@Param("code") String code);

    @Query("SELECT v FROM Voucher v WHERE v.startsAt <= :now AND v.endsAt > :now AND (v.usageLimit IS NULL OR v.usedCount < v.usageLimit) ORDER BY v.minOrderAmount ASC")
    List<Voucher> findActiveVouchers(@Param("now") LocalDateTime now);
}
