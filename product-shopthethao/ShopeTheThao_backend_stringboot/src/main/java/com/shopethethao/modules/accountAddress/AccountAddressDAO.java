package com.shopethethao.modules.accountAddress;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface AccountAddressDAO extends JpaRepository<AccountAddress, Integer> {

    List<AccountAddress> findByAccount_IdOrderByIsDefaultDescIdDesc(String accountId);

    Optional<AccountAddress> findByIdAndAccount_Id(Integer id, String accountId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE AccountAddress a SET a.isDefault = false WHERE a.account.id = :accountId")
    void clearDefaultForAccount(@Param("accountId") String accountId);
}
