package com.shopethethao.modules.heroslides;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface HeroSlideDAO extends JpaRepository<HeroSlide, Integer> {

    @Query("SELECT s FROM HeroSlide s "
            + "WHERE s.isActive = true "
            + "AND (s.startsAt IS NULL OR s.startsAt <= :now) "
            + "AND (s.endsAt IS NULL OR s.endsAt > :now) "
            + "ORDER BY s.sortOrder ASC, s.id ASC")
    List<HeroSlide> findActiveSlides(@Param("now") LocalDateTime now);

    List<HeroSlide> findAllByOrderBySortOrderAscIdAsc();
}
