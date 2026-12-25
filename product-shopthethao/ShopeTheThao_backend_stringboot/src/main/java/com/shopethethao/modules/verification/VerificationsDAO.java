package com.shopethethao.modules.verification;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;

@Repository
public interface VerificationsDAO extends JpaRepository<Verifications, Long> {

    List<Verifications> findByAccountIdOrderByCreatedAtDesc(String accountId);

    List<Verifications> findByAccountIdAndPurposeOrderByCreatedAtDesc(String accountId, String purpose);

    Optional<Verifications> findFirstByAccountIdAndPurposeAndUsedAtIsNullOrderByCreatedAtDesc(
            String accountId,
            String purpose);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT v FROM Verifications v WHERE v.id = :id")
    Optional<Verifications> findByIdForUpdate(@Param("id") Long id);

    @Modifying
    @Query("UPDATE Verifications v SET v.usedAt = :now WHERE v.account.id = :accountId AND v.purpose = :purpose AND v.usedAt IS NULL")
    int invalidateUnusedByAccountAndPurpose(
            @Param("accountId") String accountId,
            @Param("purpose") String purpose,
            @Param("now") LocalDateTime now);

    @Modifying
    @Query("UPDATE Verifications v SET v.attemptCount = COALESCE(v.attemptCount, 0) + 1 WHERE v.id = :id")
    int incrementAttemptCount(@Param("id") Long id);

    Optional<Verifications> findFirstByCodeHashAndPurposeAndUsedAtIsNullOrderByCreatedAtDesc(
            byte[] codeHash,
            String purpose);

    long countByUsedAtIsNotNull();

    long countByUsedAtIsNull();

    long countByUsedAtIsNullAndExpiresAtAfter(LocalDateTime now);

    long countByUsedAtIsNullAndExpiresAtLessThanEqual(LocalDateTime now);
}
