package com.shopethethao.modules.ai;

import java.math.BigDecimal;
import java.util.List;

import lombok.Data;

@Data
public class AiChatRequest {

    private String message;
    private String requestType; // "chat" (default) or "filter" (quick tab/filter clicks — 0 AI quota)
    private List<HistoryTurn> history;
    private Preferences preferences;

    @Data
    public static class HistoryTurn {
        private String role; // "user" or "assistant"
        private String content;
    }

    @Data
    public static class Preferences {
        private String mode; // "all", "new", "bestseller", "featured", "budget", "expensive", "cheapest",
                             // "discount"
        private BigDecimal minPrice;
        private BigDecimal maxPrice;
        private String category;
        private String brand;
        private String size;
        private String color;
        private Boolean inStockOnly;
    }
}
