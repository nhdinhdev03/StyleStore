package com.shopethethao.modules.role;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoleDAO extends JpaRepository<Role, Long> {
    Optional<Role> findByName(ERole name);

    boolean existsByName(ERole name);

    List<Role> findAllByOrderByIdDesc();

    List<Role> findByNameNotOrderByIdDesc(ERole name);

    Page<Role> findByNameNot(ERole name, Pageable pageable);
}