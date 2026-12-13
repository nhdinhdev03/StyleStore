package com.shopethethao.modules.productSizes;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

public interface ProductSizeDAO extends JpaRepository<ProductSize, Integer> {

    void deleteByProductId(Integer productId);

    Optional<ProductSize> findByProductIdAndSizeId(Integer productId, Integer sizeId);

    List<ProductSize> findByProductId(Integer productId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT ps FROM ProductSize ps WHERE ps.product.id = :productId AND ps.size.id = :sizeId")
    Optional<ProductSize> findByProductIdAndSizeIdForUpdate(
            @Param("productId") Integer productId,
            @Param("sizeId") Integer sizeId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT ps FROM ProductSize ps WHERE ps.product.id = :productId AND LOWER(ps.size.name) = LOWER(:sizeName)")
    Optional<ProductSize> findByProductIdAndSizeNameForUpdate(
            @Param("productId") Integer productId,
            @Param("sizeName") String sizeName);
}
