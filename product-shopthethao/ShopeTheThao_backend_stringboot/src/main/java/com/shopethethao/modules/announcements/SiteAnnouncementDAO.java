package com.shopethethao.modules.announcements;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface SiteAnnouncementDAO extends JpaRepository<SiteAnnouncement, Integer> {

    @Query("SELECT a FROM SiteAnnouncement a "
            + "WHERE a.isActive = true "
            + "AND (a.displayType = 'POPUP' OR a.displayType IS NULL) "
            + "AND (a.startsAt IS NULL OR a.startsAt <= :now) "
            + "AND (a.endsAt IS NULL OR a.endsAt > :now) "
            + "ORDER BY a.priority DESC, a.id DESC")
    List<SiteAnnouncement> findActiveAnnouncements(@Param("now") LocalDateTime now);

    @Query("SELECT a FROM SiteAnnouncement a "
            + "WHERE a.isActive = true "
            + "AND a.displayType = :displayType "
            + "AND (a.startsAt IS NULL OR a.startsAt <= :now) "
            + "AND (a.endsAt IS NULL OR a.endsAt > :now) "
            + "ORDER BY a.priority DESC, a.id DESC")
    List<SiteAnnouncement> findActiveByDisplayType(
            @Param("displayType") String displayType,
            @Param("now") LocalDateTime now);

    List<SiteAnnouncement> findAllByOrderByIsActiveDescPriorityDescIdDesc();
}
