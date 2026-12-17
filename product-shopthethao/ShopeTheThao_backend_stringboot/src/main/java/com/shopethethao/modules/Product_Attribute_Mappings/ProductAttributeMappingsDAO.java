package com.shopethethao.modules.product_Attribute_Mappings;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.transaction.Transactional;

@Repository
public interface ProductAttributeMappingsDAO extends JpaRepository<ProductAttributeMappings, ProductAttributeMappingsPK> {

    @Modifying
    @Transactional
    @Query("DELETE FROM ProductAttributeMappings pam WHERE pam.id.productId = :productId AND pam.id.attributeId = :attributeId")
    void deleteByProductIdAndAttributeId(@Param("productId") Integer productId, @Param("attributeId") Integer attributeId);
}
