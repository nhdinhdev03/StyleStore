package com.shopethethao.modules.verification;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface VerificationsDAO extends JpaRepository<Verifications, Long> {

    List<Verifications> findByAccountIdOrderByCreatedAtDesc(String accountId);

    List<Verifications> findByAccountIdAndPurposeOrderByCreatedAtDesc(String accountId, String purpose);

    Optional<Verifications> findFirstByCodeHashAndPurposeAndUsedAtIsNullOrderByCreatedAtDesc(
            byte[] codeHash,
            String purpose);

    long countByUsedAtIsNotNull();

    long countByUsedAtIsNull();

    long countByUsedAtIsNullAndExpiresAtAfter(LocalDateTime now);

    long countByUsedAtIsNullAndExpiresAtLessThanEqual(LocalDateTime now);
}
