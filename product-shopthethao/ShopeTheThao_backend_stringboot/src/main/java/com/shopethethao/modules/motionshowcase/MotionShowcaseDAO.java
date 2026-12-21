package com.shopethethao.modules.motionshowcase;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface MotionShowcaseDAO extends JpaRepository<MotionShowcaseItem, Integer> {

    List<MotionShowcaseItem> findByIsActiveTrueOrderBySortOrderAscIdAsc();

    List<MotionShowcaseItem> findAllByOrderBySortOrderAscIdAsc();

    Optional<MotionShowcaseItem> findByProductId(Integer productId);

    boolean existsByProductId(Integer productId);
}
