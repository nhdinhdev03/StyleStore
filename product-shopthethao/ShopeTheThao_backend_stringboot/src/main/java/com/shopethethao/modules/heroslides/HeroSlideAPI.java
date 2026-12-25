package com.shopethethao.modules.heroslides;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.auth.payload.response.MessageResponse;
import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.service.StorefrontCacheService;
import com.shopethethao.service.UserHistoryService;
import com.shopethethao.utils.AuditLogBuilder;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/hero-slides")
public class HeroSlideAPI {

    public static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private static final Set<String> VALID_FOCAL_POINTS = Set.of("CENTER", "TOP", "BOTTOM", "LEFT", "RIGHT");
    private static final Set<String> VALID_TEXT_ALIGNS = Set.of("LEFT", "CENTER", "RIGHT");
    private static final Set<String> VALID_OVERLAYS = Set.of("DARK_GRADIENT", "CRIMSON_GLOW", "NAVY_BLUE", "SOFT_LIGHT", "NONE");
    private static final Set<String> VALID_TEXT_THEMES = Set.of("LIGHT", "DARK");
    private static final Set<String> VALID_TRANSITIONS = Set.of("KEN_BURNS", "FADE", "SLIDE_LEFT", "ZOOM_OUT");
    private static final Pattern HEX_COLOR_PATTERN = Pattern.compile("^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$");

    @Autowired
    private HeroSlideDAO heroSlideDAO;

    @Autowired(required = false)
    private StorefrontCacheService storefrontCacheService;

    @Autowired(required = false)
    private UserHistoryService userHistoryService;

    @Autowired(required = false)
    private HttpServletRequest httpRequest;

    private static final String AUDIT_PAGE = "Slideshow Banner Trang chủ";

    private void evictHeroSlidesCache() {
        if (storefrontCacheService != null) {
            storefrontCacheService.evictHeroSlides();
        }
    }

    public static LocalDateTime nowVn() {
        return LocalDateTime.now(VN_ZONE);
    }

    @GetMapping("/active")
    public ResponseEntity<?> getActiveSlides(
            @RequestHeader(value = HttpHeaders.ACCEPT_ENCODING, required = false) String acceptEncoding,
            @RequestHeader(value = HttpHeaders.IF_NONE_MATCH, required = false) String ifNoneMatch) {
        if (storefrontCacheService != null) {
            StorefrontCacheService.CachedHttpPayload payload = storefrontCacheService.getOrLoadJson(
                    StorefrontCacheService.KEY_HERO_SLIDES_ACTIVE,
                    15_000L,
                    () -> heroSlideDAO.findActiveSlides(nowVn()));
            return StorefrontCacheService.buildResponse(payload, acceptEncoding, ifNoneMatch);
        }
        return ResponseEntity.ok(heroSlideDAO.findActiveSlides(nowVn()));
    }

    @GetMapping("/get/all")
    public ResponseEntity<List<HeroSlide>> getAllSlides() {
        return ResponseEntity.ok(heroSlideDAO.findAllByOrderBySortOrderAscIdAsc());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody HeroSlide payload) {
        String error = normalizeAndValidate(payload);
        if (error != null) {
            return ResponseEntity.badRequest().body(new MessageResponse(error));
        }
        payload.setId(null);
        HeroSlide saved = heroSlideDAO.save(payload);
        evictHeroSlidesCache();
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.CREATE_HERO_SLIDE,
                "Thêm slide banner trang chủ #" + saved.getId() + ": " + saved.getName(),
                AUDIT_PAGE,
                "Thêm mới",
                "#" + saved.getId() + " — " + saved.getName(),
                List.of(
                        AuditLogBuilder.kv("Tiêu đề", saved.getHeadline()),
                        AuditLogBuilder.kv("Trạng thái", Boolean.TRUE.equals(saved.getIsActive()) ? "Đang bật" : "Đang ẩn"),
                        AuditLogBuilder.kv("Thứ tự", saved.getSortOrder())),
                null);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Integer id, @RequestBody HeroSlide incoming) {
        HeroSlide existing = heroSlideDAO.findById(id).orElse(null);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }
        String error = normalizeAndValidate(incoming);
        if (error != null) {
            return ResponseEntity.badRequest().body(new MessageResponse(error));
        }

        List<String> diffs = new java.util.ArrayList<>();
        if (AuditLogBuilder.differs(existing.getName(), incoming.getName())) diffs.add(AuditLogBuilder.diff("Tên quản trị", existing.getName(), incoming.getName()));
        if (AuditLogBuilder.differs(existing.getHeadline(), incoming.getHeadline())) diffs.add(AuditLogBuilder.diff("Tiêu đề chính", existing.getHeadline(), incoming.getHeadline()));
        if (AuditLogBuilder.differs(existing.getAccentLine(), incoming.getAccentLine())) diffs.add(AuditLogBuilder.diff("Dòng nhấn", existing.getAccentLine(), incoming.getAccentLine()));
        if (AuditLogBuilder.differs(existing.getImageUrl(), incoming.getImageUrl())) diffs.add(AuditLogBuilder.diff("Ảnh nền desktop", existing.getImageUrl(), incoming.getImageUrl()));
        if (AuditLogBuilder.differs(existing.getMobileImageUrl(), incoming.getMobileImageUrl())) diffs.add(AuditLogBuilder.diff("Ảnh nền mobile", existing.getMobileImageUrl(), incoming.getMobileImageUrl()));
        if (AuditLogBuilder.differs(existing.getTransitionEffect(), incoming.getTransitionEffect())) diffs.add(AuditLogBuilder.diff("Hiệu ứng chuyển cảnh", existing.getTransitionEffect(), incoming.getTransitionEffect()));
        if (AuditLogBuilder.differs(existing.getAccentColor(), incoming.getAccentColor())) diffs.add(AuditLogBuilder.diff("Màu nhấn", existing.getAccentColor(), incoming.getAccentColor()));
        if (AuditLogBuilder.differs(existing.getSortOrder(), incoming.getSortOrder())) diffs.add(AuditLogBuilder.diff("Thứ tự", existing.getSortOrder(), incoming.getSortOrder()));
        if (AuditLogBuilder.differs(existing.getIsActive(), incoming.getIsActive())) diffs.add(AuditLogBuilder.diff("Hiển thị", Boolean.TRUE.equals(existing.getIsActive()) ? "Đang bật" : "Đang ẩn", Boolean.TRUE.equals(incoming.getIsActive()) ? "Đang bật" : "Đang ẩn"));

        existing.setName(incoming.getName());
        existing.setEyebrow(incoming.getEyebrow());
        existing.setHeadline(incoming.getHeadline());
        existing.setAccentLine(incoming.getAccentLine());
        existing.setSubtitle(incoming.getSubtitle());
        existing.setImageUrl(incoming.getImageUrl());
        existing.setMobileImageUrl(incoming.getMobileImageUrl());
        existing.setImageAlt(incoming.getImageAlt());
        existing.setFocalPoint(incoming.getFocalPoint());
        existing.setTextAlign(incoming.getTextAlign());
        existing.setOverlayStyle(incoming.getOverlayStyle());
        existing.setOverlayOpacity(incoming.getOverlayOpacity());
        existing.setAccentColor(incoming.getAccentColor());
        existing.setTextTheme(incoming.getTextTheme());
        existing.setPrimaryCtaLabel(incoming.getPrimaryCtaLabel());
        existing.setPrimaryCtaUrl(incoming.getPrimaryCtaUrl());
        existing.setSecondaryCtaLabel(incoming.getSecondaryCtaLabel());
        existing.setSecondaryCtaUrl(incoming.getSecondaryCtaUrl());
        existing.setShowSpotlight(incoming.getShowSpotlight());
        existing.setSpotlightProductId(incoming.getSpotlightProductId());
        existing.setTransitionEffect(incoming.getTransitionEffect());
        existing.setAutoplayDurationMs(incoming.getAutoplayDurationMs());
        existing.setSortOrder(incoming.getSortOrder());
        existing.setIsActive(incoming.getIsActive());
        existing.setStartsAt(incoming.getStartsAt());
        existing.setEndsAt(incoming.getEndsAt());

        HeroSlide saved = heroSlideDAO.save(existing);
        evictHeroSlidesCache();
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.UPDATE_HERO_SLIDE,
                "Cập nhật slide banner #" + saved.getId() + ": " + saved.getName(),
                AUDIT_PAGE,
                "Chỉnh sửa",
                "#" + saved.getId() + " — " + saved.getName(),
                null,
                diffs.isEmpty() ? List.of(AuditLogBuilder.diff("Cập nhật nội dung", "Giữ nguyên cấu hình", "Đã lưu")) : diffs);
        return ResponseEntity.ok(saved);
    }

    @PatchMapping("/{id}/toggle")
    public ResponseEntity<?> toggleActive(
            @PathVariable Integer id,
            @RequestParam(value = "active", required = false) Boolean active) {
        HeroSlide existing = heroSlideDAO.findById(id).orElse(null);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }
        boolean wasActive = Boolean.TRUE.equals(existing.getIsActive());
        boolean nextState = active != null ? active : !wasActive;
        existing.setIsActive(nextState);
        HeroSlide saved = heroSlideDAO.save(existing);
        evictHeroSlidesCache();
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.UPDATE_HERO_SLIDE,
                (nextState ? "Bật hiển thị" : "Ẩn") + " slide banner #" + saved.getId() + ": " + saved.getName(),
                AUDIT_PAGE,
                "Bật / Tắt hiển thị",
                "#" + saved.getId() + " — " + saved.getName(),
                null,
                List.of(AuditLogBuilder.diff("Trạng thái hiển thị", wasActive ? "Đang bật" : "Đang ẩn", nextState ? "Đang bật" : "Đang ẩn")));
        return ResponseEntity.ok(saved);
    }

    @PatchMapping("/reorder")
    @Transactional
    public ResponseEntity<?> reorder(@RequestBody Map<String, List<Integer>> body) {
        List<Integer> orderedIds = body != null ? body.get("orderedIds") : null;
        if (orderedIds == null || orderedIds.isEmpty()) {
            return ResponseEntity.badRequest().body(new MessageResponse("Danh sách thứ tự slide không hợp lệ."));
        }
        int order = 1;
        for (Integer slideId : orderedIds) {
            if (slideId == null) continue;
            HeroSlide slide = heroSlideDAO.findById(slideId).orElse(null);
            if (slide != null) {
                slide.setSortOrder(order++);
                heroSlideDAO.save(slide);
            }
        }
        evictHeroSlidesCache();
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.UPDATE_HERO_SLIDE,
                "Sắp xếp lại thứ tự " + orderedIds.size() + " slide banner",
                AUDIT_PAGE,
                "Sắp xếp thứ tự",
                "Danh sách ID: " + orderedIds,
                null,
                null);
        return ResponseEntity.ok(heroSlideDAO.findAllByOrderBySortOrderAscIdAsc());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Integer id) {
        HeroSlide existing = heroSlideDAO.findById(id).orElse(null);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }
        heroSlideDAO.deleteById(id);
        evictHeroSlidesCache();
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.DELETE_HERO_SLIDE,
                "Xóa vĩnh viễn slide banner #" + id + ": " + existing.getName(),
                AUDIT_PAGE,
                "Xóa vĩnh viễn",
                "#" + id + " — " + existing.getName(),
                List.of(AuditLogBuilder.kv("Tiêu đề", existing.getHeadline())),
                null);
        return ResponseEntity.ok(new MessageResponse("Đã xóa slide banner thành công."));
    }

    private String normalizeAndValidate(HeroSlide payload) {
        if (payload == null) {
            return "Dữ liệu slide không hợp lệ.";
        }

        String name = trimToEmpty(payload.getName());
        if (name.isEmpty()) {
            return "Vui lòng nhập tên quản trị cho slide.";
        }
        if (name.length() > 120) {
            return "Tên slide không được vượt quá 120 ký tự.";
        }
        payload.setName(name);

        String headline = trimToEmpty(payload.getHeadline());
        if (headline.isEmpty()) {
            return "Vui lòng nhập tiêu đề chính hiển thị trên ảnh.";
        }
        if (headline.length() > 200) {
            return "Tiêu đề chính không được vượt quá 200 ký tự.";
        }
        payload.setHeadline(headline);

        String imageUrl = trimToEmpty(payload.getImageUrl());
        if (imageUrl.isEmpty()) {
            return "Vui lòng tải lên hoặc nhập đường dẫn hình ảnh banner.";
        }
        if (!isSafeAssetOrUrl(imageUrl)) {
            return "Đường dẫn hình ảnh không an toàn.";
        }
        payload.setImageUrl(imageUrl);

        String mobileUrl = trimToNull(payload.getMobileImageUrl());
        if (mobileUrl != null && !isSafeAssetOrUrl(mobileUrl)) {
            return "Đường dẫn ảnh Mobile không an toàn.";
        }
        payload.setMobileImageUrl(mobileUrl);

        payload.setEyebrow(trimToNull(payload.getEyebrow()));
        payload.setAccentLine(trimToNull(payload.getAccentLine()));
        payload.setSubtitle(trimToNull(payload.getSubtitle()));
        payload.setImageAlt(trimToNull(payload.getImageAlt()) != null ? trimToNull(payload.getImageAlt()) : headline);
        payload.setPrimaryCtaLabel(trimToNull(payload.getPrimaryCtaLabel()));
        payload.setSecondaryCtaLabel(trimToNull(payload.getSecondaryCtaLabel()));

        String primaryUrl = trimToNull(payload.getPrimaryCtaUrl());
        if (primaryUrl != null && !isSafeNavigationUrl(primaryUrl)) {
            return "Đường dẫn nút chính không hợp lệ.";
        }
        payload.setPrimaryCtaUrl(primaryUrl);

        String secondaryUrl = trimToNull(payload.getSecondaryCtaUrl());
        if (secondaryUrl != null && !isSafeNavigationUrl(secondaryUrl)) {
            return "Đường dẫn nút phụ không hợp lệ.";
        }
        payload.setSecondaryCtaUrl(secondaryUrl);

        String focal = upperOrDefault(payload.getFocalPoint(), "CENTER");
        payload.setFocalPoint(VALID_FOCAL_POINTS.contains(focal) ? focal : "CENTER");

        String align = upperOrDefault(payload.getTextAlign(), "LEFT");
        payload.setTextAlign(VALID_TEXT_ALIGNS.contains(align) ? align : "LEFT");

        String overlay = upperOrDefault(payload.getOverlayStyle(), "DARK_GRADIENT");
        payload.setOverlayStyle(VALID_OVERLAYS.contains(overlay) ? overlay : "DARK_GRADIENT");

        int opacity = payload.getOverlayOpacity() != null ? payload.getOverlayOpacity() : 72;
        payload.setOverlayOpacity(Math.max(0, Math.min(95, opacity)));

        String accent = trimToEmpty(payload.getAccentColor());
        payload.setAccentColor(HEX_COLOR_PATTERN.matcher(accent).matches() ? accent : "#E12D39");

        String textTheme = upperOrDefault(payload.getTextTheme(), "LIGHT");
        payload.setTextTheme(VALID_TEXT_THEMES.contains(textTheme) ? textTheme : "LIGHT");

        String transition = upperOrDefault(payload.getTransitionEffect(), "KEN_BURNS");
        payload.setTransitionEffect(VALID_TRANSITIONS.contains(transition) ? transition : "KEN_BURNS");

        int duration = payload.getAutoplayDurationMs() != null ? payload.getAutoplayDurationMs() : 6500;
        payload.setAutoplayDurationMs(Math.max(2500, Math.min(15000, duration)));

        int sortOrder = payload.getSortOrder() != null ? payload.getSortOrder() : 1;
        payload.setSortOrder(Math.max(0, sortOrder));

        payload.setShowSpotlight(payload.getShowSpotlight() == null || payload.getShowSpotlight());
        payload.setIsActive(payload.getIsActive() == null || payload.getIsActive());

        if (payload.getStartsAt() != null && payload.getEndsAt() != null
                && !payload.getEndsAt().isAfter(payload.getStartsAt())) {
            return "Thời gian kết thúc phải sau thời gian bắt đầu.";
        }

        return null;
    }

    private String trimToEmpty(String value) {
        return value == null ? "" : value.trim();
    }

    private String trimToNull(String value) {
        String trimmed = trimToEmpty(value);
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String upperOrDefault(String value, String fallback) {
        String trimmed = trimToEmpty(value);
        return trimmed.isEmpty() ? fallback : trimmed.toUpperCase(Locale.ROOT);
    }

    private boolean isSafeAssetOrUrl(String value) {
        String lower = value.toLowerCase(Locale.ROOT);
        if (lower.startsWith("javascript:") || lower.startsWith("vbscript:") || lower.startsWith("data:")) {
            return false;
        }
        return !value.contains("..");
    }

    private boolean isSafeNavigationUrl(String value) {
        String cleaned = value.replaceAll("[\\x00-\\x1F\\x7F]", "").trim();
        String lower = cleaned.toLowerCase(Locale.ROOT);
        if (lower.startsWith("javascript:") || lower.startsWith("vbscript:") || lower.startsWith("data:")
                || cleaned.startsWith("//") || cleaned.contains("\\")) {
            return false;
        }
        return cleaned.startsWith("/") || lower.startsWith("http://") || lower.startsWith("https://");
    }
}
