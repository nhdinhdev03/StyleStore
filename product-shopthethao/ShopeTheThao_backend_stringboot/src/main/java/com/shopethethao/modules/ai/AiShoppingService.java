package com.shopethethao.modules.ai;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.text.NumberFormat;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.shopethethao.modules.detailed_invoices.DetailedInvoices;
import com.shopethethao.modules.detailed_invoices.DetailedInvoicesDAO;
import com.shopethethao.modules.productSizes.ProductSize;
import com.shopethethao.modules.product_Images.ProductImages;
import com.shopethethao.modules.products.Product;
import com.shopethethao.modules.products.ProductsDAO;
import com.shopethethao.utils.VietnameseSearchUtil;

@Service
public class AiShoppingService {

    private static final Logger log = LoggerFactory.getLogger(AiShoppingService.class);
    private static final Pattern RANGE_PATTERN = Pattern.compile(
            "(?:tu|từ)?\\s*(\\d+(?:[.,]\\d+)?)\\s*(k|nghin|ngàn|ngan|tr|trieu|triệu|m|d|đ|vnd)?\\s*(?:den|đến|-|~|toi|tới)\\s*(\\d+(?:[.,]\\d+)?)\\s*(k|nghin|ngàn|ngan|tr|trieu|triệu|m|d|đ|vnd)?",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    private static final Pattern MAX_PRICE_PATTERN = Pattern.compile(
            "(?:duoi|dưới|nho hon|nhỏ hơn|khong qua|không quá|toi da|tối đa|tam|tầm|khoang|khoảng|ngan sach|ngân sách|gia|giá|<=|<)\\s*(\\d+(?:[.,]\\d+)?)\\s*(k|nghin|ngàn|ngan|tr|trieu|triệu|m|vnd|đ)",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    private static final Pattern MIN_PRICE_PATTERN = Pattern.compile(
            "(?:tren|trên|tu|từ|lon hon|lớn hơn|toi thieu|tối thiểu|>=|>)\\s*(\\d+(?:[.,]\\d+)?)\\s*(k|nghin|ngàn|ngan|tr|trieu|triệu|m|vnd|đ)",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    private static final Pattern REC_IDS_PATTERN = Pattern.compile("\\[\\[IDS:([^\\]]+)\\]\\]");

    private final ProductsDAO productsDAO;
    private final DetailedInvoicesDAO detailedInvoicesDAO;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    @Value("${gemini.api.key:}")
    private String geminiApiKey;

    @Value("${gemini.model:gemini-helium}")
    private String geminiModel;

    @Value("${gemini.api.url:https://generativelanguage.googleapis.com/v1/interactions}")
    private String geminiApiUrl;

    public AiShoppingService(
            ProductsDAO productsDAO,
            DetailedInvoicesDAO detailedInvoicesDAO,
            ObjectMapper objectMapper) {
        this.productsDAO = productsDAO;
        this.detailedInvoicesDAO = detailedInvoicesDAO;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(8))
                .build();
    }

    public boolean isGeminiConfigured() {
        return geminiApiKey != null && !geminiApiKey.trim().isEmpty();
    }

    public String getGeminiModel() {
        return (geminiModel == null || geminiModel.isBlank()) ? "gemini-helium" : geminiModel.trim();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getStatusAndFacets() {
        List<Product> products = loadActiveProducts();
        Set<String> categories = new LinkedHashSet<>();
        Set<String> brands = new LinkedHashSet<>();
        Set<String> sizes = new LinkedHashSet<>();

        for (Product p : products) {
            if (p.getCategorie() != null && p.getCategorie().getName() != null) {
                categories.add(p.getCategorie().getName().trim());
            }
            if (p.getBrand() != null && p.getBrand().getName() != null) {
                brands.add(p.getBrand().getName().trim());
            }
            if (p.getSizes() != null) {
                for (ProductSize ps : p.getSizes()) {
                    if (ps.getDeletedAt() == null && !Boolean.FALSE.equals(ps.getIsActive())
                            && ps.getQuantity() > 0 && ps.getSize() != null && ps.getSize().getName() != null) {
                        sizes.add(ps.getSize().getName().trim());
                    }
                }
            }
        }

        Map<String, Object> status = new LinkedHashMap<>();
        status.put("geminiConfigured", isGeminiConfigured());
        status.put("model", isGeminiConfigured() ? getGeminiModel() : "catalog-engine");
        status.put("totalProducts", products.size());
        status.put("categories", categories.stream().sorted().limit(20).toList());
        status.put("brands", brands.stream().sorted().limit(20).toList());
        status.put("sizes", sizes.stream().sorted().limit(20).toList());
        return status;
    }

    @Transactional(readOnly = true)
    public AiChatResponse chat(AiChatRequest request) {
        String rawMessage = request != null && request.getMessage() != null
                ? request.getMessage().trim()
                : "";
        if (rawMessage.length() > 600) {
            rawMessage = rawMessage.substring(0, 600);
        }
        AiChatRequest.Preferences prefs = request != null && request.getPreferences() != null
                ? request.getPreferences()
                : new AiChatRequest.Preferences();

        List<Product> activeProducts = loadActiveProducts();
        Map<Integer, Integer> soldMap = buildSoldCountMap();

        IntentFilter filter = parseIntentAndMerge(rawMessage, prefs, activeProducts);
        List<AiProductCardDTO> allCards = activeProducts.stream()
                .map(p -> toCard(p, soldMap.getOrDefault(p.getId(), 0)))
                .toList();

        List<AiProductCardDTO> ranked = rankAndFilter(allCards, filter);
        List<AiProductCardDTO> groundingPool = ranked.stream().limit(18).toList();
        if (groundingPool.isEmpty()) {
            groundingPool = allCards.stream()
                    .sorted(Comparator.comparingInt(AiProductCardDTO::getTotalStock).reversed()
                            .thenComparingInt(AiProductCardDTO::getSoldCount).reversed())
                    .limit(12)
                    .toList();
        }

        List<AiProductCardDTO> recommendedCards = ranked.stream().limit(6).toList();
        String matchedSummary = buildMatchedSummary(filter, ranked.size());
        List<String> suggestions = buildSuggestions(filter, recommendedCards);

        // Try live Gemini Interactions API when key is configured
        if (isGeminiConfigured()) {
            try {
                GeminiReply geminiReply = callGeminiInteractions(rawMessage, request != null ? request.getHistory() : null,
                        filter, matchedSummary, groundingPool);
                if (geminiReply != null && geminiReply.text != null && !geminiReply.text.isBlank()) {
                    List<AiProductCardDTO> finalCards = reorderByGeminiIds(groundingPool, recommendedCards, geminiReply.ids);
                    return AiChatResponse.builder()
                            .reply(geminiReply.text)
                            .provider("gemini")
                            .model(getGeminiModel())
                            .geminiConfigured(true)
                            .products(finalCards)
                            .suggestions(suggestions)
                            .matchedSummary(matchedSummary)
                            .build();
                }
            } catch (Exception ex) {
                log.warn("Gemini API fallback to catalog engine: {}", ex.getMessage());
            }
        }

        String fallbackReply = buildCatalogEngineReply(rawMessage, filter, recommendedCards, ranked.size());
        return AiChatResponse.builder()
                .reply(fallbackReply)
                .provider("catalog-engine")
                .model("catalog-engine")
                .geminiConfigured(isGeminiConfigured())
                .products(recommendedCards)
                .suggestions(suggestions)
                .matchedSummary(matchedSummary)
                .build();
    }

    private List<Product> loadActiveProducts() {
        return productsDAO.findByDeletedAtIsNull(Sort.by(Sort.Direction.DESC, "id")).stream()
                .filter(p -> "ACTIVE".equalsIgnoreCase(p.getProductStatus()))
                .toList();
    }

    private Map<Integer, Integer> buildSoldCountMap() {
        Map<Integer, Integer> sold = new LinkedHashMap<>();
        try {
            List<DetailedInvoices> rows = detailedInvoicesDAO.findAll();
            for (DetailedInvoices row : rows) {
                if (row == null || row.getVariant() == null || row.getVariant().getProduct() == null) continue;
                String status = row.resolveOrderStatus();
                if ("CANCELLED".equalsIgnoreCase(status)) continue;
                Integer pid = row.getVariant().getProduct().getId();
                if (pid != null) {
                    sold.merge(pid, Math.max(0, row.getQuantity()), Integer::sum);
                }
            }
        } catch (Exception ex) {
            log.debug("Could not aggregate sold counts: {}", ex.getMessage());
        }
        return sold;
    }

    private AiProductCardDTO toCard(Product p, int soldCount) {
        String thumbnail = "";
        if (p.getImages() != null && !p.getImages().isEmpty()) {
            thumbnail = p.getImages().stream()
                    .filter(Objects::nonNull)
                    .sorted(Comparator.comparing((ProductImages img) -> !Boolean.TRUE.equals(img.getIsPrimary()))
                            .thenComparingInt(img -> img.getSortOrder() != null ? img.getSortOrder() : 0))
                    .map(ProductImages::getImageUrl)
                    .filter(u -> u != null && !u.isBlank())
                    .findFirst()
                    .orElse("");
        }

        Map<String, String> colorMap = new LinkedHashMap<>();
        Set<String> inStockSizes = new LinkedHashSet<>();
        if (p.getSizes() != null) {
            for (ProductSize ps : p.getSizes()) {
                if (ps.getDeletedAt() != null || Boolean.FALSE.equals(ps.getIsActive())) continue;
                if (ps.getColor() != null && ps.getColor().getName() != null) {
                    colorMap.putIfAbsent(ps.getColor().getName(),
                            ps.getColor().getHexCode() != null ? ps.getColor().getHexCode() : "#18181b");
                }
                if (ps.getQuantity() > 0 && ps.getSize() != null && ps.getSize().getName() != null) {
                    inStockSizes.add(ps.getSize().getName().trim());
                }
            }
        }

        List<AiProductCardDTO.ColorChip> colors = colorMap.entrySet().stream()
                .map(e -> new AiProductCardDTO.ColorChip(e.getKey(), e.getValue()))
                .limit(5)
                .toList();

        int discount = p.getDiscountPercentage();
        String badge = null;
        if (soldCount >= 3) badge = "BÁN CHẠY";
        else if (discount > 0) badge = "-" + discount + "%";
        else if (p.getRating() >= 4.5 && p.getReviewCount() > 0) badge = "NỔI BẬT";
        else badge = "MỚI";

        return AiProductCardDTO.builder()
                .id(p.getId())
                .name(p.getName())
                .slug(p.getSlug())
                .category(p.getCategorie() != null ? p.getCategorie().getName() : "")
                .brand(p.getBrand() != null ? p.getBrand().getName() : "")
                .price(p.getPrice() != null ? p.getPrice() : BigDecimal.ZERO)
                .compareAtPrice(p.getCompareAtPrice())
                .discountPercentage(discount)
                .thumbnail(thumbnail)
                .totalStock(p.getQuantity())
                .soldCount(soldCount)
                .rating(Math.round(p.getRating() * 10.0) / 10.0)
                .reviewCount(p.getReviewCount())
                .colors(colors)
                .sizes(new ArrayList<>(inStockSizes))
                .badge(badge)
                .build();
    }

    private IntentFilter parseIntentAndMerge(String rawMsg, AiChatRequest.Preferences prefs, List<Product> products) {
        IntentFilter f = new IntentFilter();
        String norm = VietnameseSearchUtil.normalize(rawMsg == null ? "" : rawMsg);
        f.rawQuery = rawMsg;
        f.normQuery = norm;

        // Explicit preferences take priority
        f.mode = prefs.getMode() != null && !prefs.getMode().isBlank()
                ? prefs.getMode().trim().toLowerCase()
                : "all";
        f.minPrice = prefs.getMinPrice();
        f.maxPrice = prefs.getMaxPrice();
        f.category = clean(prefs.getCategory());
        f.brand = clean(prefs.getBrand());
        f.size = clean(prefs.getSize());
        f.color = clean(prefs.getColor());
        f.inStockOnly = Boolean.TRUE.equals(prefs.getInStockOnly());

        // Infer mode from natural Vietnamese text if mode is "all"
        if ("all".equals(f.mode)) {
            if (containsAny(norm, "ban chay", "hot", "mua nhieu", "best seller", "bestseller", "pho bien")) {
                f.mode = "bestseller";
            } else if (containsAny(norm, "moi ve", "hang moi", "san pham moi", "new", "vua ve", "moi nhat")) {
                f.mode = "new";
            } else if (containsAny(norm, "noi bat", "giam gia", "sale", "uu dai", "flagship", "tot nhat")) {
                f.mode = "featured";
            } else if (containsAny(norm, "gia re", "tiet kiem", "re nhat", "binh dan")) {
                f.mode = "budget";
            }
        }

        // Parse price range / max / min from Vietnamese query
        if (f.minPrice == null && f.maxPrice == null && !rawMsg.isBlank()) {
            Matcher rm = RANGE_PATTERN.matcher(rawMsg);
            if (rm.find()) {
                String u1 = rm.group(2);
                String u2 = rm.group(4);
                String effectiveUnit = (u2 != null && !u2.isBlank()) ? u2 : u1;
                if (effectiveUnit != null && !effectiveUnit.isBlank()) {
                    BigDecimal a = parseVndAmount(rm.group(1), (u1 != null && !u1.isBlank()) ? u1 : effectiveUnit);
                    BigDecimal b = parseVndAmount(rm.group(3), effectiveUnit);
                    if (a != null && b != null) {
                        f.minPrice = a.min(b);
                        f.maxPrice = a.max(b);
                    }
                }
            } else {
                Matcher maxM = MAX_PRICE_PATTERN.matcher(rawMsg);
                if (maxM.find()) {
                    f.maxPrice = parseVndAmount(maxM.group(1), maxM.group(2));
                }
                Matcher minM = MIN_PRICE_PATTERN.matcher(rawMsg);
                if (minM.find()) {
                    f.minPrice = parseVndAmount(minM.group(1), minM.group(2));
                }
            }
        }

        // Infer brand & category from catalog names
        if (f.brand == null && !norm.isBlank()) {
            for (Product p : products) {
                if (p.getBrand() == null || p.getBrand().getName() == null) continue;
                String bn = VietnameseSearchUtil.normalize(p.getBrand().getName());
                if (bn.length() >= 2 && norm.contains(bn)) {
                    f.brand = p.getBrand().getName();
                    break;
                }
            }
        }
        if (f.category == null && !norm.isBlank()) {
            for (Product p : products) {
                if (p.getCategorie() == null || p.getCategorie().getName() == null) continue;
                String cn = VietnameseSearchUtil.normalize(p.getCategorie().getName());
                if (cn.length() >= 3 && norm.contains(cn)) {
                    f.category = p.getCategorie().getName();
                    break;
                }
            }
        }

        return f;
    }

    private List<AiProductCardDTO> rankAndFilter(List<AiProductCardDTO> all, IntentFilter f) {
        List<AiProductCardDTO> filtered = all.stream().filter(c -> {
            if (f.inStockOnly && c.getTotalStock() <= 0) return false;
            if (f.minPrice != null && c.getPrice().compareTo(f.minPrice) < 0) return false;
            if (f.maxPrice != null && c.getPrice().compareTo(f.maxPrice) > 0) return false;
            if (f.brand != null && !VietnameseSearchUtil.normalize(c.getBrand())
                    .contains(VietnameseSearchUtil.normalize(f.brand))) return false;
            if (f.category != null && !VietnameseSearchUtil.normalize(c.getCategory())
                    .contains(VietnameseSearchUtil.normalize(f.category))) return false;
            if (f.size != null && c.getSizes().stream()
                    .noneMatch(s -> s.equalsIgnoreCase(f.size))) return false;
            if (f.color != null && c.getColors().stream()
                    .noneMatch(col -> VietnameseSearchUtil.normalize(col.getName())
                            .contains(VietnameseSearchUtil.normalize(f.color)))) return false;
            return true;
        }).toList();

        // Compute keyword relevance score
        Set<String> tokens = extractSearchTokens(f.normQuery);

        Comparator<AiProductCardDTO> modeCmp = switch (f.mode) {
            case "bestseller" -> Comparator.comparingInt(AiProductCardDTO::getSoldCount).reversed()
                    .thenComparingInt(AiProductCardDTO::getTotalStock).reversed();
            case "featured" -> Comparator.comparingInt(AiProductCardDTO::getDiscountPercentage).reversed()
                    .thenComparingDouble(AiProductCardDTO::getRating).reversed()
                    .thenComparingInt(AiProductCardDTO::getSoldCount).reversed();
            case "budget" -> Comparator.comparing(AiProductCardDTO::getPrice)
                    .thenComparingInt(AiProductCardDTO::getDiscountPercentage).reversed();
            case "new" -> Comparator.comparingInt(AiProductCardDTO::getId).reversed();
            default -> Comparator.comparingInt(AiProductCardDTO::getSoldCount).reversed()
                    .thenComparingInt(AiProductCardDTO::getDiscountPercentage).reversed()
                    .thenComparingInt(AiProductCardDTO::getId).reversed();
        };

        return filtered.stream()
                .sorted(Comparator.<AiProductCardDTO>comparingInt(c -> {
                    int score = scoreCard(c, tokens);
                    // Boost in-stock products gently so customers get buyable suggestions first
                    return score + (c.getTotalStock() > 0 ? 2 : 0);
                }).reversed().thenComparing(modeCmp))
                .toList();
    }

    private int scoreCard(AiProductCardDTO c, Set<String> tokens) {
        if (tokens.isEmpty()) return 0;
        String hay = VietnameseSearchUtil.normalize(
                c.getName() + " " + c.getCategory() + " " + c.getBrand() + " "
                        + c.getColors().stream().map(AiProductCardDTO.ColorChip::getName).collect(Collectors.joining(" ")));
        int hits = 0;
        for (String t : tokens) {
            if (hay.contains(t)) hits += (t.length() >= 4 ? 3 : 2);
        }
        return hits;
    }

    private Set<String> extractSearchTokens(String normQuery) {
        if (normQuery == null || normQuery.isBlank()) return Set.of();
        Set<String> stop = Set.of("toi", "muon", "tim", "mua", "goi", "cho", "minh", "co", "nao", "la", "va",
                "cua", "tu", "den", "duoi", "tren", "gia", "tien", "khoang", "tam", "ban", "chay", "moi", "ve",
                "noi", "bat", "san", "pham", "dep", "re", "tot", "nhat", "khong", "duoc", "gi", "a", "nhu", "voi",
                "size", "mau", "loai", "hang", "trieu", "nghin", "ngan", "vnd", "shop", "van");
        Set<String> tokens = new LinkedHashSet<>();
        for (String part : normQuery.split("\\s+")) {
            if (part.length() >= 2 && !stop.contains(part) && !part.matches("\\d+[kmdtr]*")) {
                tokens.add(part);
            }
        }
        return tokens;
    }

    private BigDecimal parseVndAmount(String rawNum, String rawUnit) {
        if (rawNum == null) return null;
        String normalized = rawNum.replace(",", ".");
        try {
            double val = Double.parseDouble(normalized);
            String u = rawUnit == null ? "" : rawUnit.toLowerCase(Locale.ROOT);
            if (u.startsWith("tr") || u.equals("m")) {
                val *= 1_000_000;
            } else if (u.equals("k") || u.startsWith("ngh") || u.startsWith("ng")) {
                val *= 1_000;
            }
            return BigDecimal.valueOf(Math.round(val));
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private GeminiReply callGeminiInteractions(
            String userMessage,
            List<AiChatRequest.HistoryTurn> history,
            IntentFilter filter,
            String matchedSummary,
            List<AiProductCardDTO> pool) throws Exception {

        StringBuilder catalogBlock = new StringBuilder();
        for (AiProductCardDTO p : pool) {
            catalogBlock.append(String.format(
                    "- ID=%d | %s | Hãng: %s | Danh mục: %s | Giá: %s | Giảm: %d%% | Tồn: %d | Đã bán: %d | Size còn: %s\n",
                    p.getId(), p.getName(), p.getBrand(), p.getCategory(),
                    formatVnd(p.getPrice()), p.getDiscountPercentage(), p.getTotalStock(), p.getSoldCount(),
                    p.getSizes().isEmpty() ? "Hết tạm" : String.join(",", p.getSizes())));
        }

        String systemInstruction = """
                Bạn là StyleStore AI — chuyên viên tư vấn mua sắm thể thao thân thiện của cửa hàng StyleStore tại Việt Nam.
                Quy tắc bắt buộc:
                1. CHỈ đề xuất sản phẩm có thật trong danh sách CATALOG bên dưới. Tuyệt đối KHÔNG bịa tên sản phẩm, giá tiền hay tồn kho.
                2. Trả lời tự nhiên bằng tiếng Việt ngắn gọn, súc tích (tối đa 4-5 câu hoặc gạch đầu dòng dễ đọc), hữu ích cho khách chọn nhanh (ưu tiên nhắc tên, giá, điểm nổi bật, size còn hàng).
                3. Nếu không có sản phẩm khớp ngân sách hoặc điều kiện, hãy thành thật báo và gợi ý lựa chọn gần nhất trong danh sách.
                4. Ở cuối cùng của câu trả lời, LUÔN ghi đúng 1 dòng tag ẩn dạng: [[IDS:id1,id2,id3]] (chọn 2 đến 6 ID phù hợp nhất từ CATALOG). Không giải thích tag này.
                5. Không bao giờ nhắc tên mô hình kỹ thuật, nhà cung cấp AI hay thuật ngữ nội bộ (như Gemini, LLM, API, backend, model); luôn xưng là "mình" hoặc "StyleStore AI".
                """;

        StringBuilder prompt = new StringBuilder();
        prompt.append("Tóm tắt lọc: ").append(matchedSummary).append("\n");
        prompt.append("CATALOG THẬT TỪ DATABASE:\n").append(catalogBlock).append("\n");

        if (history != null && !history.isEmpty()) {
            int start = Math.max(0, history.size() - 6);
            prompt.append("Lịch sử trò chuyện gần đây:\n");
            for (int i = start; i < history.size(); i++) {
                AiChatRequest.HistoryTurn turn = history.get(i);
                if (turn == null || turn.getContent() == null || turn.getContent().isBlank()) continue;
                String speaker = "assistant".equalsIgnoreCase(turn.getRole()) ? "Trợ lý" : "Khách";
                prompt.append(speaker).append(": ").append(turn.getContent().trim()).append("\n");
            }
            prompt.append("\n");
        }
        prompt.append("Câu hỏi hiện tại của khách: ").append(userMessage.isBlank() ? "Gợi ý sản phẩm phù hợp nhất giúp mình" : userMessage);

        ObjectNode body = objectMapper.createObjectNode();
        body.put("model", getGeminiModel());
        body.put("store", false);
        body.put("system_instruction", systemInstruction);
        body.put("input", prompt.toString());
        ObjectNode genConfig = objectMapper.createObjectNode();
        // gemini-helium uses internal thought tokens before emitting text; keep generous budget so replies never truncate mid-word
        genConfig.put("max_output_tokens", 4096);
        body.set("generation_config", genConfig);

        HttpRequest httpReq = HttpRequest.newBuilder()
                .uri(URI.create(geminiApiUrl.trim()))
                .timeout(Duration.ofSeconds(25))
                .header("Content-Type", "application/json; charset=UTF-8")
                .header("Api-Revision", "2026-05-20")
                .header("x-goog-api-key", geminiApiKey.trim())
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body), StandardCharsets.UTF_8))
                .build();

        HttpResponse<String> resp = httpClient.send(httpReq, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
            log.warn("Gemini API returned HTTP {}: {}", resp.statusCode(),
                    resp.body() != null && resp.body().length() > 300 ? resp.body().substring(0, 300) : resp.body());
            return null;
        }

        JsonNode root = objectMapper.readTree(resp.body());
        String rawText = extractOutputText(root);
        if (rawText.isBlank()) return null;

        List<Integer> ids = new ArrayList<>();
        Matcher idMatcher = REC_IDS_PATTERN.matcher(rawText);
        if (idMatcher.find()) {
            String[] parts = idMatcher.group(1).split(",");
            for (String p : parts) {
                try {
                    ids.add(Integer.parseInt(p.trim()));
                } catch (NumberFormatException ignored) {
                }
            }
            rawText = idMatcher.replaceAll("").trim();
        }
        return new GeminiReply(rawText, ids);
    }

    private String extractOutputText(JsonNode root) {
        if (root == null) return "";
        // Support Interactions API steps schema (model_output -> content -> text)
        JsonNode steps = root.get("steps");
        if (steps != null && steps.isArray()) {
            StringBuilder sb = new StringBuilder();
            for (JsonNode step : steps) {
                if ("model_output".equalsIgnoreCase(step.path("type").asText())) {
                    JsonNode content = step.get("content");
                    if (content != null && content.isArray()) {
                        for (JsonNode part : content) {
                            if ("text".equalsIgnoreCase(part.path("type").asText())) {
                                sb.append(part.path("text").asText(""));
                            }
                        }
                    }
                }
            }
            if (!sb.isEmpty()) return sb.toString().trim();
        }
        if (root.has("output_text")) {
            return root.path("output_text").asText("").trim();
        }
        return "";
    }

    private List<AiProductCardDTO> reorderByGeminiIds(
            List<AiProductCardDTO> pool,
            List<AiProductCardDTO> fallback,
            List<Integer> ids) {
        if (ids == null || ids.isEmpty()) return fallback;
        Map<Integer, AiProductCardDTO> byId = new LinkedHashMap<>();
        for (AiProductCardDTO c : pool) byId.put(c.getId(), c);
        List<AiProductCardDTO> out = new ArrayList<>();
        for (Integer id : ids) {
            AiProductCardDTO found = byId.remove(id);
            if (found != null) out.add(found);
        }
        if (out.isEmpty()) return fallback;
        return out.stream().limit(6).toList();
    }

    private String buildCatalogEngineReply(String rawMsg, IntentFilter f, List<AiProductCardDTO> cards, int totalMatched) {
        if (cards.isEmpty()) {
            return "Hiện chưa tìm thấy sản phẩm nào khớp chính xác tiêu chí bạn chọn. "
                    + "Bạn thử nới rộng khoảng giá hoặc bỏ bớt bộ lọc danh mục/size để mình gợi ý nhiều mẫu sẵn hàng hơn nhé!";
        }

        String intro = switch (f.mode) {
            case "bestseller" -> "Đây là những sản phẩm bán chạy nhất dựa trên dữ liệu đơn hàng thực tế tại StyleStore:";
            case "new" -> "Đây là các mẫu hàng mới về đang sẵn sàng tại cửa hàng:";
            case "featured" -> "Mình chọn ra những sản phẩm nổi bật & có ưu đãi tốt nhất hiện tại:";
            case "budget" -> "Mình lọc sẵn các mẫu thể thao có mức giá tiết kiệm nhất cho bạn:";
            default -> rawMsg.isBlank()
                    ? "Chào bạn! Mình là trợ lý mua sắm StyleStore. Dưới đây là những gợi ý nổi bật nhất hiện tại:"
                    : "Dựa trên yêu cầu của bạn, mình tìm thấy " + totalMatched + " sản phẩm phù hợp (hiển thị top " + cards.size() + " mẫu nổi bật):";
        };

        AiProductCardDTO top = cards.get(0);
        String priceHint = top.getDiscountPercentage() > 0
                ? formatVnd(top.getPrice()) + " (giảm " + top.getDiscountPercentage() + "%)"
                : formatVnd(top.getPrice());
        String detail = "\n• Nổi bật nhất: " + top.getName() + " — " + priceHint
                + (top.getBrand() != null && !top.getBrand().isBlank() ? " (" + top.getBrand() + ")" : "")
                + (top.getSizes().isEmpty() ? "" : ", sẵn size " + String.join(", ", top.getSizes().stream().limit(4).toList()))
                + ".";
        return intro + detail + "\nBạn có thể bấm trực tiếp vào thẻ sản phẩm bên dưới để xem chi tiết hoặc chỉnh bộ lọc theo ngân sách/size nhé!";
    }

    private String buildMatchedSummary(IntentFilter f, int count) {
        List<String> parts = new ArrayList<>();
        switch (f.mode) {
            case "new" -> parts.add("Hàng mới về");
            case "bestseller" -> parts.add("Bán chạy");
            case "featured" -> parts.add("Nổi bật & Ưu đãi");
            case "budget" -> parts.add("Giá tiết kiệm");
            default -> parts.add("Tổng hợp");
        }
        if (f.category != null) parts.add("Danh mục: " + f.category);
        if (f.brand != null) parts.add("Hãng: " + f.brand);
        if (f.size != null) parts.add("Size: " + f.size);
        if (f.color != null) parts.add("Màu: " + f.color);
        if (f.minPrice != null && f.maxPrice != null) {
            parts.add("Giá " + formatVnd(f.minPrice) + " – " + formatVnd(f.maxPrice));
        } else if (f.maxPrice != null) {
            parts.add("Dưới " + formatVnd(f.maxPrice));
        } else if (f.minPrice != null) {
            parts.add("Trên " + formatVnd(f.minPrice));
        }
        parts.add(count + " sản phẩm khớp");
        return String.join(" · ", parts);
    }

    private List<String> buildSuggestions(IntentFilter f, List<AiProductCardDTO> cards) {
        List<String> list = new ArrayList<>();
        if (!"new".equals(f.mode)) list.add("Hàng mới về nhất");
        if (!"bestseller".equals(f.mode)) list.add("Top bán chạy nhất");
        if (f.maxPrice == null) list.add("Gợi ý dưới 500k");
        list.add("Từ 500k đến 1.5 triệu");
        if (!cards.isEmpty() && cards.get(0).getBrand() != null && !cards.get(0).getBrand().isBlank()) {
            list.add("Thêm mẫu " + cards.get(0).getBrand());
        }
        return list.stream().distinct().limit(4).toList();
    }

    private String formatVnd(BigDecimal amount) {
        if (amount == null) return "0₫";
        NumberFormat nf = NumberFormat.getInstance(new Locale("vi", "VN"));
        return nf.format(amount.longValue()) + "₫";
    }

    private String clean(String v) {
        return (v == null || v.trim().isEmpty()) ? null : v.trim();
    }

    private boolean containsAny(String hay, String... needles) {
        for (String n : needles) {
            if (hay.contains(n)) return true;
        }
        return false;
    }

    private static class IntentFilter {
        String rawQuery = "";
        String normQuery = "";
        String mode = "all";
        BigDecimal minPrice;
        BigDecimal maxPrice;
        String category;
        String brand;
        String size;
        String color;
        boolean inStockOnly;
    }

    private record GeminiReply(String text, List<Integer> ids) {}
}
