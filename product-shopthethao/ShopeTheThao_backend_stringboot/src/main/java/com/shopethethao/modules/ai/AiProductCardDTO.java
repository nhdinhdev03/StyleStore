package com.shopethethao.modules.ai;

import java.math.BigDecimal;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiProductCardDTO {
    private Integer id;
    private String name;
    private String slug;
    private String category;
    private String brand;
    private BigDecimal price;
    private BigDecimal maxPrice;
    private BigDecimal compareAtPrice;
    private int discountPercentage;
    private String thumbnail;
    private int totalStock;
    private int soldCount;
    private double rating;
    private long reviewCount;
    private List<ColorChip> colors;
    private List<String> sizes;
    private String badge;

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class ColorChip {
        private String name;
        private String hex;
    }
}
