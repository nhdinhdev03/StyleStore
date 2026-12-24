package com.shopethethao.modules.ai;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiChatResponse {
    private String reply;
    private String provider; // "gemini" or "catalog-engine"
    private String model;
    private boolean geminiConfigured;
    private List<AiProductCardDTO> products;
    private List<String> suggestions;
    private String matchedSummary;
}
