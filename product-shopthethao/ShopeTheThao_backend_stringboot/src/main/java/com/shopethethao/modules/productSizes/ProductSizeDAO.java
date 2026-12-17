package com.shopethethao.modules.productSizes;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

public interface ProductSizeDAO extends JpaRepository<ProductSize, Integer> {

    void deleteByProductId(Integer productId);

    boolean existsBySku(String sku);

    boolean existsBySkuAndIdNot(String sku, Integer id);

    Optional<ProductSize> findBySku(String sku);

    List<ProductSize> findByProductIdAndSizeId(Integer productId, Integer sizeId);

    List<ProductSize> findByProductId(Integer productId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT ps FROM ProductSize ps WHERE ps.id = :variantId")
    Optional<ProductSize> findByIdForUpdate(@Param("variantId") Integer variantId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT ps FROM ProductSize ps WHERE ps.product.id = :productId AND ps.size.id = :sizeId AND ps.isActive = true ORDER BY CASE WHEN ps.quantity > 0 THEN 0 ELSE 1 END, ps.price ASC, ps.id ASC")
    List<ProductSize> findListByProductIdAndSizeIdForUpdate(
            @Param("productId") Integer productId,
            @Param("sizeId") Integer sizeId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT ps FROM ProductSize ps WHERE ps.product.id = :productId AND LOWER(ps.size.name) = LOWER(:sizeName) AND ps.isActive = true ORDER BY CASE WHEN ps.quantity > 0 THEN 0 ELSE 1 END, ps.price ASC, ps.id ASC")
    List<ProductSize> findListByProductIdAndSizeNameForUpdate(
            @Param("productId") Integer productId,
            @Param("sizeName") String sizeName);

    default Optional<ProductSize> findByProductIdAndSizeIdForUpdate(Integer productId, Integer sizeId) {
        return findListByProductIdAndSizeIdForUpdate(productId, sizeId).stream().findFirst();
    }

    default Optional<ProductSize> findByProductIdAndSizeNameForUpdate(Integer productId, String sizeName) {
        return findListByProductIdAndSizeNameForUpdate(productId, sizeName).stream().findFirst();
    }

    List<ProductSize> findByDeletedAtIsNull();

    Page<ProductSize> findByDeletedAtIsNull(Pageable pageable);

    List<ProductSize> findByDeletedAtIsNotNullOrderByDeletedAtDesc();
}
