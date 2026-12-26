package com.shopethethao.modules.products;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.shopethethao.dto.ProductDetailDTO;

import jakarta.persistence.LockModeType;

@Repository
public interface ProductsDAO extends JpaRepository<Product, Integer> {

    boolean existsByCategorieId(Integer categorieId);

    boolean existsByBrandId(Integer brandId);

    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, Integer id);

    Optional<Product> findBySlug(String slug);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p WHERE p.id = :id")
    Optional<Product> findByIdForUpdate(@Param("id") Integer id);

    @Query("SELECT p FROM Product p LEFT JOIN FETCH p.sizes WHERE p.id = :id")
    Optional<Product> findByIdWithSizes(@Param("id") Integer id);

    @Query("SELECT new com.shopethethao.dto.ProductDetailDTO(" +
            "p.id, p.name, a.name, s.name, ps.quantity, ps.price) " +
            "FROM Product p " +
            "JOIN p.attributeMappings pam " +
            "JOIN pam.attribute a " +
            "JOIN p.sizes ps " +
            "JOIN ps.size s " +
            "WHERE p.id = :productId AND p.deletedAt IS NULL AND p.productStatus = 'ACTIVE'")
    List<ProductDetailDTO> findProductDetailsById(@Param("productId") Integer productId);

    @Query("SELECT p FROM Product p WHERE LOWER(p.name) = LOWER(?1)")
    Optional<Product> findByNameIgnoreCase(String name);

    @Query("SELECT p FROM Product p LEFT JOIN p.categorie c LEFT JOIN p.brand b " +
            "WHERE LOWER(p.name) LIKE LOWER(CONCAT('%', :kw, '%')) " +
            "OR LOWER(p.description) LIKE LOWER(CONCAT('%', :kw, '%')) " +
            "OR LOWER(p.slug) LIKE LOWER(CONCAT('%', :kw, '%')) " +
            "OR LOWER(c.name) LIKE LOWER(CONCAT('%', :kw, '%')) " +
            "OR LOWER(b.name) LIKE LOWER(CONCAT('%', :kw, '%'))")
    Page<Product> searchProducts(@Param("kw") String keyword, Pageable pageable);

    @Query("SELECT p FROM Product p WHERE p.productStatus = 'ACTIVE' AND p.deletedAt IS NULL AND p.id = :productId")
    Optional<Product> findActiveProductById(@Param("productId") Integer productId);

    List<Product> findByDeletedAtIsNull(Sort sort);

    Page<Product> findByDeletedAtIsNull(Pageable pageable);

    List<Product> findByDeletedAtIsNotNullOrderByDeletedAtDesc();

    @Query("SELECT DISTINCT p FROM Product p LEFT JOIN FETCH p.categorie LEFT JOIN FETCH p.brand WHERE p.deletedAt IS NULL ORDER BY p.id DESC")
    List<Product> findAllActiveBase();

    @Query("SELECT DISTINCT p FROM Product p LEFT JOIN FETCH p.sizes s LEFT JOIN FETCH s.size LEFT JOIN FETCH s.color WHERE p.deletedAt IS NULL")
    List<Product> fetchActiveWithSizes();

    @Query("SELECT DISTINCT p FROM Product p LEFT JOIN FETCH p.images i LEFT JOIN FETCH i.color WHERE p.deletedAt IS NULL")
    List<Product> fetchActiveWithImages();

    @Query("SELECT DISTINCT p FROM Product p LEFT JOIN FETCH p.attributeMappings am LEFT JOIN FETCH am.attribute WHERE p.deletedAt IS NULL")
    List<Product> fetchActiveWithAttributes();

    @Query("SELECT DISTINCT p FROM Product p LEFT JOIN FETCH p.comments WHERE p.deletedAt IS NULL")
    List<Product> fetchActiveWithComments();

    @Query("""
            SELECT c.product.id,
                   AVG(CASE WHEN c.rating IS NOT NULL THEN CAST(c.rating AS double) ELSE NULL END),
                   COUNT(c)
            FROM Comment c
            WHERE c.product.deletedAt IS NULL
              AND (c.isHidden IS NULL OR c.isHidden = false)
            GROUP BY c.product.id
            """)
    List<Object[]> aggregateRatingStatsByProduct();
}
