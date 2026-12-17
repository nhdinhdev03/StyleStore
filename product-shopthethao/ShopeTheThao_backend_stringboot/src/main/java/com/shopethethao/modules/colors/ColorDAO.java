package com.shopethethao.modules.colors;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ColorDAO extends JpaRepository<Color, Integer> {
    Optional<Color> findByNameIgnoreCase(String name);
}
