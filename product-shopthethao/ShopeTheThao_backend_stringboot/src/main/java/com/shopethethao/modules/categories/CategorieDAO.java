package com.shopethethao.modules.categories;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface CategorieDAO extends JpaRepository<Categorie, Integer> {

    Optional<Categorie> findByName(String name);

    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, Integer id);

    @Query("SELECT c FROM Categorie c WHERE LOWER(c.name) = LOWER(?1)")
    Optional<Categorie> findByNameIgnoreCase(String name);

    @Query("SELECT c FROM Categorie c WHERE c.deletedAt IS NULL AND (LOWER(c.name) LIKE LOWER(CONCAT('%', ?1, '%')) OR LOWER(c.slug) LIKE LOWER(CONCAT('%', ?1, '%')))")
    Page<Categorie> searchByName(String name, Pageable pageable);

    List<Categorie> findByDeletedAtIsNull();

    List<Categorie> findByDeletedAtIsNull(Sort sort);

    Page<Categorie> findByDeletedAtIsNull(Pageable pageable);

    List<Categorie> findByDeletedAtIsNotNullOrderByDeletedAtDesc();
}
