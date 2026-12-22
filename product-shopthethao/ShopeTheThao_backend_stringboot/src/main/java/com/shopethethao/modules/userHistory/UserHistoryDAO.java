package com.shopethethao.modules.userHistory;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface UserHistoryDAO extends JpaRepository<UserHistory, Long>, JpaSpecificationExecutor<UserHistory> {

    @Query("SELECT h.idHistory FROM UserHistory h ORDER BY h.historyDateTime DESC, h.idHistory DESC")
    List<Long> findLatestIds(Pageable pageable);

    @Query("SELECT h.idHistory FROM UserHistory h " +
           "WHERE h.actionType IN :actionTypes " +
           "ORDER BY h.historyDateTime DESC, h.idHistory DESC")
    List<Long> findLatestIdsByActionTypeIn(
            @Param("actionTypes") List<UserActionType> actionTypes,
            Pageable pageable);

    @Query("SELECT h.idHistory FROM UserHistory h " +
           "WHERE h.actionType NOT IN :actionTypes " +
           "ORDER BY h.historyDateTime DESC, h.idHistory DESC")
    List<Long> findLatestIdsByActionTypeNotIn(
            @Param("actionTypes") List<UserActionType> actionTypes,
            Pageable pageable);

    @Query("SELECT DISTINCT h FROM UserHistory h " +
           "LEFT JOIN FETCH h.account a " +
           "LEFT JOIN FETCH a.roles " +
           "WHERE h.idHistory IN :ids " +
           "ORDER BY h.historyDateTime DESC, h.idHistory DESC")
    List<UserHistory> findByIdsWithAccountOrderByDateDesc(@Param("ids") List<Long> ids);

    @Query("SELECT DISTINCT h FROM UserHistory h " +
           "LEFT JOIN FETCH h.account a " +
           "LEFT JOIN FETCH a.roles " +
           "ORDER BY h.historyDateTime DESC")
    List<UserHistory> findAllWithAccountOrderByDateDesc();

    @Query("SELECT DISTINCT h FROM UserHistory h " +
           "LEFT JOIN FETCH h.account a " +
           "LEFT JOIN FETCH a.roles " +
           "WHERE h.actionType IN :actionTypes " +
           "ORDER BY h.historyDateTime DESC")
    List<UserHistory> findByActionTypeInWithAccountOrderByDateDesc(
            @Param("actionTypes") List<UserActionType> actionTypes);

    @Query("SELECT DISTINCT h FROM UserHistory h " +
           "LEFT JOIN FETCH h.account a " +
           "LEFT JOIN FETCH a.roles " +
           "WHERE h.actionType NOT IN :actionTypes " +
           "ORDER BY h.historyDateTime DESC")
    List<UserHistory> findByActionTypeNotInWithAccountOrderByDateDesc(
            @Param("actionTypes") List<UserActionType> actionTypes);

    @Query("SELECT DISTINCT h FROM UserHistory h " +
           "LEFT JOIN FETCH h.account a " +
           "LEFT JOIN FETCH a.roles " +
           "WHERE h.actionType IN :actionTypes AND h.readStatus = :readStatus " +
           "ORDER BY h.historyDateTime DESC")
    List<UserHistory> findByActionTypeInAndReadStatusWithAccount(
            @Param("actionTypes") List<UserActionType> actionTypes,
            @Param("readStatus") Integer readStatus);

    @Query("SELECT DISTINCT h FROM UserHistory h " +
           "LEFT JOIN FETCH h.account a " +
           "LEFT JOIN FETCH a.roles " +
           "WHERE h.actionType NOT IN :actionTypes AND h.readStatus = :readStatus " +
           "ORDER BY h.historyDateTime DESC")
    List<UserHistory> findByActionTypeNotInAndReadStatusWithAccount(
            @Param("actionTypes") List<UserActionType> actionTypes,
            @Param("readStatus") Integer readStatus);

    @Query("SELECT DISTINCT h FROM UserHistory h " +
           "LEFT JOIN FETCH h.account a " +
           "LEFT JOIN FETCH a.roles " +
           "WHERE h.idHistory = :id")
    Optional<UserHistory> findByIdWithAccount(@Param("id") Long id);

    @Query("SELECT h FROM UserHistory h WHERE " +
           "(:actionType is null OR h.actionType = :actionType) AND " +
           "(:startDate is null OR h.historyDateTime >= :startDate) AND " +
           "(:endDate is null OR h.historyDateTime <= :endDate) AND " +
           "(:userId is null OR h.account.id = :userId) " +
           "ORDER BY h.historyDateTime DESC")
    Page<UserHistory> findWithFilters(
        @Param("actionType") UserActionType actionType,
        @Param("startDate") LocalDateTime startDate,
        @Param("endDate") LocalDateTime endDate,
        @Param("userId") String userId,
        Pageable pageable
    );

    @Query("SELECT h FROM UserHistory h " +
           "WHERE h.historyDateTime BETWEEN :startDate AND :endDate " +
           "ORDER BY h.historyDateTime DESC")
    List<UserHistory> findByDateRange(
        @Param("startDate") LocalDateTime startDate,
        @Param("endDate") LocalDateTime endDate
    );

    List<UserHistory> findByActionTypeIn(List<UserActionType> actionTypes);

    List<UserHistory> findByActionTypeIn(List<UserActionType> actionTypes, Pageable pageable);

    List<UserHistory> findByActionTypeNotIn(List<UserActionType> actionTypes);

    List<UserHistory> findByActionTypeNotIn(List<UserActionType> actionTypes, Pageable pageable);

    @Query("SELECT h FROM UserHistory h WHERE h.account.id = :userId AND h.readStatus = :readStatus")
    List<UserHistory> findByUserIdAndReadStatus(
        @Param("userId") String userId,
        @Param("readStatus") Integer readStatus
    );

    List<UserHistory> findByActionTypeInAndReadStatus(List<UserActionType> actionTypes, Integer readStatus);

    List<UserHistory> findByActionTypeNotInAndReadStatus(List<UserActionType> actionTypes, Integer readStatus);

    int countByActionTypeInAndReadStatus(List<UserActionType> actionTypes, Integer readStatus);

    int countByActionTypeNotInAndReadStatus(List<UserActionType> actionTypes, Integer readStatus);

    @Query("SELECT COUNT(h) FROM UserHistory h WHERE h.readStatus = 0")
    int countAllUnread();
}
