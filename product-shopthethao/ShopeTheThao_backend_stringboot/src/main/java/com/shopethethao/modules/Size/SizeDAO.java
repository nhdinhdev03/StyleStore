package com.shopethethao.modules.size;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SizeDAO extends JpaRepository<Size, Integer> {
    Optional<Size> findByName(String name);

    Optional<Size> findByNameIgnoreCase(String name);

    Page<Size> findByNameContainingIgnoreCase(String name, Pageable pageable);

    List<Size> findByDeletedAtIsNull(Sort sort);

    Page<Size> findByDeletedAtIsNull(Pageable pageable);

    List<Size> findByDeletedAtIsNotNullOrderByDeletedAtDesc();
}
