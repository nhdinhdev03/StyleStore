package com.shopethethao.modules.product_Attributes;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.shopethethao.modules.product_Attribute_Mappings.ProductAttributeMappings;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "Product_Attributes")
@Data
@AllArgsConstructor
@NoArgsConstructor

public class ProductAttributes {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "name", nullable = false, columnDefinition = "NVARCHAR(MAX)")
    private String name;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    @Column(name = "deleted_by", length = 100)
    private String deletedBy;

    @Column(name = "previous_status", length = 30)
    private String previousStatus;

    @OneToMany(mappedBy = "attribute", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnore // ✅ Ngăn vòng lặp khi trả về danh sách attributes
    private List<ProductAttributeMappings> productMappings;
}
