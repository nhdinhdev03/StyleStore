package com.shopethethao.modules.announcements;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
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
@RequestMapping("/api/announcements")
public class SiteAnnouncementAPI {

    public static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private static final Set<String> VALID_DISPLAY_TYPES = Set.of("POPUP", "TOP_BAR");
    private static final Set<String> VALID_MODES = Set.of("TEMPLATE", "CUSTOM_CODE");
    private static final Set<String> VALID_POPUP_SIZES = Set.of("MEDIUM", "LARGE", "XLARGE", "FULLSCREEN");
    private static final Set<String> VALID_TICKER_ANIMATIONS = Set.of("FADE", "SLIDE", "MARQUEE");
    private static final Set<String> VALID_SCOPES = Set.of("HOME_ONLY", "ALL_STOREFRONT");
    private static final Set<String> VALID_FREQUENCIES = Set.of("ONCE_PER_SESSION", "ONCE_PER_DAY", "EVERY_VISIT");
    private static final Set<String> VALID_EFFECTS = Set.of("NONE", "BLOSSOM", "SNOW", "CONFETTI", "STARS");
    private static final Set<String> VALID_THEMES = Set.of(
            "TET", "NATIONAL_DAY", "CHRISTMAS", "MID_AUTUMN", "BLACK_FRIDAY", "MINIMAL");
    private static final Pattern HEX_COLOR_PATTERN = Pattern.compile("^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$");

    // Strip dangerous embedded frame/plugin tags; interactive HTML+CSS+JS runs inside an opaque-origin sandbox iframe (no allow-same-origin)
    private static final Pattern DANGEROUS_EMBED_TAG = Pattern.compile(
            "<\\s*(iframe|object|embed|applet|meta|base)\\b[^>]*>.*?<\\s*/\\s*\\1\\s*>",
            Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
    private static final Pattern SELF_CLOSING_DANGEROUS_TAG = Pattern.compile(
            "<\\s*(iframe|object|embed|applet|meta|base)\\b[^>]*/?>",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern INLINE_SCRIPT_TAG = Pattern.compile(
            "<\\s*script\\b[^>]*>.*?<\\s*/\\s*script\\s*>",
            Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
    private static final Pattern INLINE_SCRIPT_CAPTURE = Pattern.compile(
            "<\\s*script\\b([^>]*)>(.*?)<\\s*/\\s*script\\s*>",
            Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
    private static final Pattern STYLE_TAG_CAPTURE = Pattern.compile(
            "<\\s*style\\b[^>]*>(.*?)<\\s*/\\s*style\\s*>",
            Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
    private static final Pattern BODY_TAG_CAPTURE = Pattern.compile(
            "<\\s*body\\b[^>]*>(.*?)<\\s*/\\s*body\\s*>",
            Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
    private static final Pattern FULL_DOC_DETECTOR = Pattern.compile(
            "<!DOCTYPE|<\\s*(html|head|body|style|script)\\b",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern TITLE_TAG_FULL = Pattern.compile(
            "<\\s*title\\b[^>]*>.*?<\\s*/\\s*title\\s*>",
            Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
    private static final Pattern HTML_DOC_WRAPPER = Pattern.compile(
            "<!DOCTYPE[^>]*>|<\\s*/?\\s*(html|head|title|meta|link|base)\\b[^>]*>",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern CSS_EXPRESSION = Pattern.compile(
            "expression\\s*\\(|url\\s*\\(\\s*[\"']?\\s*javascript:",
            Pattern.CASE_INSENSITIVE);

    @Autowired
    private SiteAnnouncementDAO announcementDAO;

    @Autowired(required = false)
    private StorefrontCacheService storefrontCacheService;

    @Autowired(required = false)
    private UserHistoryService userHistoryService;

    @Autowired(required = false)
    private HttpServletRequest httpRequest;

    private static final String AUDIT_PAGE = "Thông báo & Dịp lễ";

    private void evictAnnouncementsCache() {
        if (storefrontCacheService != null) {
            storefrontCacheService.evictAnnouncements();
        }
    }

    public static LocalDateTime nowVn() {
        return LocalDateTime.now(VN_ZONE);
    }

    @GetMapping("/active")
    public ResponseEntity<?> getActiveAnnouncement(
            @RequestHeader(value = HttpHeaders.ACCEPT_ENCODING, required = false) String acceptEncoding,
            @RequestHeader(value = HttpHeaders.IF_NONE_MATCH, required = false) String ifNoneMatch) {
        if (storefrontCacheService != null) {
            StorefrontCacheService.CachedHttpPayload payload = storefrontCacheService.getOrLoadJson(
                    StorefrontCacheService.KEY_ANNOUNCEMENTS_ACTIVE,
                    15_000L,
                    () -> {
                        List<SiteAnnouncement> activeList = announcementDAO.findActiveAnnouncements(nowVn());
                        return (activeList == null || activeList.isEmpty()) ? null : activeList.get(0);
                    });
            return StorefrontCacheService.buildResponse(payload, acceptEncoding, ifNoneMatch);
        }
        return getActiveAnnouncement();
    }

    public ResponseEntity<?> getActiveAnnouncement() {
        List<SiteAnnouncement> activeList = announcementDAO.findActiveAnnouncements(nowVn());
        if (activeList == null || activeList.isEmpty()) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(activeList.get(0));
    }

    @GetMapping("/top-bar/active")
    public ResponseEntity<?> getActiveTopBars(
            @RequestHeader(value = HttpHeaders.ACCEPT_ENCODING, required = false) String acceptEncoding,
            @RequestHeader(value = HttpHeaders.IF_NONE_MATCH, required = false) String ifNoneMatch) {
        if (storefrontCacheService != null) {
            StorefrontCacheService.CachedHttpPayload payload = storefrontCacheService.getOrLoadJson(
                    StorefrontCacheService.KEY_ANNOUNCEMENTS_TOPBAR,
                    15_000L,
                    () -> {
                        List<SiteAnnouncement> activeList = announcementDAO.findActiveByDisplayType("TOP_BAR", nowVn());
                        return activeList != null ? activeList : List.of();
                    });
            return StorefrontCacheService.buildResponse(payload, acceptEncoding, ifNoneMatch);
        }
        return getActiveTopBars();
    }

    public ResponseEntity<List<SiteAnnouncement>> getActiveTopBars() {
        List<SiteAnnouncement> activeList = announcementDAO.findActiveByDisplayType("TOP_BAR", nowVn());
        return ResponseEntity.ok(activeList != null ? activeList : List.of());
    }

    private boolean isCurrentUserStrictAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getAuthorities() != null
                && auth.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }

    @GetMapping("/get/all")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<List<SiteAnnouncement>> getAll() {
        return ResponseEntity.ok(announcementDAO.findAllByOrderByIsActiveDescPriorityDescIdDesc());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<?> create(@RequestBody SiteAnnouncement payload) {
        if (payload != null && "CUSTOM_CODE".equalsIgnoreCase(String.valueOf(payload.getRenderMode()).trim())
                && !isCurrentUserStrictAdmin()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Chỉ ADMIN mới có quyền tạo thông báo chế độ Code tùy chỉnh (HTML/CSS/JS)."));
        }
        String error = normalizeAndValidate(payload);
        if (error != null) {
            return ResponseEntity.badRequest().body(new MessageResponse(error));
        }
        payload.setId(null);
        SiteAnnouncement saved = announcementDAO.save(payload);
        evictAnnouncementsCache();
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.CREATE_ANNOUNCEMENT,
                "Tạo thông báo mới #" + saved.getId() + ": " + saved.getName(),
                AUDIT_PAGE,
                "Thêm mới",
                "#" + saved.getId() + " — " + saved.getName(),
                List.of(
                        AuditLogBuilder.kv("Vị trí", saved.getDisplayType()),
                        AuditLogBuilder.kv("Tiêu đề", saved.getTitle()),
                        AuditLogBuilder.kv("Chế độ", saved.getRenderMode()),
                        AuditLogBuilder.kv("Trạng thái", Boolean.TRUE.equals(saved.getIsActive()) ? "Đang bật" : "Đang tắt")),
                null);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<?> update(@PathVariable Integer id, @RequestBody SiteAnnouncement incoming) {
        SiteAnnouncement existing = announcementDAO.findById(id).orElse(null);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }
        boolean touchesCustomCode = "CUSTOM_CODE".equalsIgnoreCase(String.valueOf(existing.getRenderMode()).trim())
                || (incoming != null && "CUSTOM_CODE".equalsIgnoreCase(String.valueOf(incoming.getRenderMode()).trim()));
        if (touchesCustomCode && !isCurrentUserStrictAdmin()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Chỉ ADMIN mới có quyền chỉnh sửa thông báo chế độ Code tùy chỉnh (HTML/CSS/JS)."));
        }
        String error = normalizeAndValidate(incoming);
        if (error != null) {
            return ResponseEntity.badRequest().body(new MessageResponse(error));
        }

        List<String> diffs = new java.util.ArrayList<>();
        if (AuditLogBuilder.differs(existing.getName(), incoming.getName())) diffs.add(AuditLogBuilder.diff("Tên chiến dịch", existing.getName(), incoming.getName()));
        if (AuditLogBuilder.differs(existing.getDisplayType(), incoming.getDisplayType())) diffs.add(AuditLogBuilder.diff("Vị trí hiển thị", existing.getDisplayType(), incoming.getDisplayType()));
        if (AuditLogBuilder.differs(existing.getRenderMode(), incoming.getRenderMode())) diffs.add(AuditLogBuilder.diff("Chế độ hiển thị", existing.getRenderMode(), incoming.getRenderMode()));
        if (AuditLogBuilder.differs(existing.getTitle(), incoming.getTitle())) diffs.add(AuditLogBuilder.diff("Tiêu đề", existing.getTitle(), incoming.getTitle()));
        if (AuditLogBuilder.differs(existing.getThemePreset(), incoming.getThemePreset())) diffs.add(AuditLogBuilder.diff("Giao diện dịp lễ", existing.getThemePreset(), incoming.getThemePreset()));
        if (AuditLogBuilder.differs(existing.getDisplayScope(), incoming.getDisplayScope())) diffs.add(AuditLogBuilder.diff("Phạm vi hiển thị", existing.getDisplayScope(), incoming.getDisplayScope()));
        if (AuditLogBuilder.differs(existing.getPriority(), incoming.getPriority())) diffs.add(AuditLogBuilder.diff("Độ ưu tiên", existing.getPriority(), incoming.getPriority()));
        if (AuditLogBuilder.differs(existing.getIsActive(), incoming.getIsActive())) diffs.add(AuditLogBuilder.diff("Trạng thái", Boolean.TRUE.equals(existing.getIsActive()) ? "Đang bật" : "Đang tắt", Boolean.TRUE.equals(incoming.getIsActive()) ? "Đang bật" : "Đang tắt"));

        existing.setName(incoming.getName());
        existing.setDisplayType(incoming.getDisplayType());
        existing.setRenderMode(incoming.getRenderMode());
        existing.setThemePreset(incoming.getThemePreset());
        existing.setBadgeText(incoming.getBadgeText());
        existing.setTitle(incoming.getTitle());
        existing.setSubtitle(incoming.getSubtitle());
        existing.setMessage(incoming.getMessage());
        existing.setImageUrl(incoming.getImageUrl());
        existing.setCtaLabel(incoming.getCtaLabel());
        existing.setCtaUrl(incoming.getCtaUrl());
        existing.setEffectType(incoming.getEffectType());
        existing.setCustomHtml(incoming.getCustomHtml());
        existing.setCustomCss(incoming.getCustomCss());
        existing.setCustomJs(incoming.getCustomJs());
        existing.setPopupSize(incoming.getPopupSize());
        existing.setTickerBgColor(incoming.getTickerBgColor());
        existing.setTickerTextColor(incoming.getTickerTextColor());
        existing.setTickerAccentColor(incoming.getTickerAccentColor());
        existing.setTickerAnimation(incoming.getTickerAnimation());
        existing.setTickerSpeedMs(incoming.getTickerSpeedMs());
        existing.setDisplayScope(incoming.getDisplayScope());
        existing.setDisplayFrequency(incoming.getDisplayFrequency());
        existing.setIsActive(incoming.getIsActive());
        existing.setPriority(incoming.getPriority());
        existing.setStartsAt(incoming.getStartsAt());
        existing.setEndsAt(incoming.getEndsAt());
        SiteAnnouncement saved = announcementDAO.save(existing);
        evictAnnouncementsCache();
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.UPDATE_ANNOUNCEMENT,
                "Cập nhật thông báo #" + saved.getId() + ": " + saved.getName(),
                AUDIT_PAGE,
                "Chỉnh sửa",
                "#" + saved.getId() + " — " + saved.getName(),
                List.of(AuditLogBuilder.kv("Vị trí", saved.getDisplayType())),
                diffs.isEmpty() ? List.of(AuditLogBuilder.diff("Nội dung chi tiết", "Đã cập nhật", saved.getTitle())) : diffs);
        return ResponseEntity.ok(saved);
    }

    @PatchMapping("/{id}/toggle")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<?> toggleActive(
            @PathVariable Integer id,
            @RequestParam(value = "active", required = false) Boolean active) {
        SiteAnnouncement existing = announcementDAO.findById(id).orElse(null);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }
        if ("CUSTOM_CODE".equalsIgnoreCase(String.valueOf(existing.getRenderMode()).trim())
                && !isCurrentUserStrictAdmin()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Chỉ ADMIN mới có quyền bật/tắt thông báo chế độ Code tùy chỉnh."));
        }
        boolean wasActive = Boolean.TRUE.equals(existing.getIsActive());
        boolean nextState = active != null ? active : !wasActive;
        existing.setIsActive(nextState);
        SiteAnnouncement saved = announcementDAO.save(existing);
        evictAnnouncementsCache();
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.UPDATE_ANNOUNCEMENT,
                (nextState ? "Bật" : "Tắt") + " thông báo #" + saved.getId() + ": " + saved.getName(),
                AUDIT_PAGE,
                "Bật / Tắt trạng thái",
                "#" + saved.getId() + " — " + saved.getName(),
                List.of(AuditLogBuilder.kv("Vị trí", saved.getDisplayType())),
                List.of(AuditLogBuilder.diff("Trạng thái", wasActive ? "Đang bật" : "Đang tắt", nextState ? "Đang bật" : "Đang tắt")));
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<?> delete(@PathVariable Integer id) {
        SiteAnnouncement existing = announcementDAO.findById(id).orElse(null);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }
        announcementDAO.deleteById(id);
        evictAnnouncementsCache();
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.DELETE_ANNOUNCEMENT,
                "Xóa thông báo #" + id + ": " + existing.getName(),
                AUDIT_PAGE,
                "Xóa vĩnh viễn",
                "#" + id + " — " + existing.getName(),
                List.of(AuditLogBuilder.kv("Vị trí", existing.getDisplayType())),
                null);
        return ResponseEntity.ok(new MessageResponse("Đã xóa thông báo sự kiện."));
    }

    private String normalizeAndValidate(SiteAnnouncement payload) {
        if (payload == null) {
            return "Dữ liệu thông báo không hợp lệ.";
        }

        String name = payload.getName() != null ? payload.getName().trim() : "";
        if (name.isEmpty()) {
            return "Vui lòng nhập tên chiến dịch / thông báo.";
        }
        if (name.length() > 120) {
            return "Tên chiến dịch không được vượt quá 120 ký tự.";
        }
        payload.setName(name);

        String displayType = payload.getDisplayType() != null
                ? payload.getDisplayType().trim().toUpperCase(Locale.ROOT)
                : "POPUP";
        if (!VALID_DISPLAY_TYPES.contains(displayType)) {
            return "Vị trí hiển thị phải là POPUP hoặc TOP_BAR.";
        }
        payload.setDisplayType(displayType);

        boolean isTopBar = "TOP_BAR".equals(displayType);

        String mode = isTopBar
                ? "TEMPLATE"
                : (payload.getRenderMode() != null
                        ? payload.getRenderMode().trim().toUpperCase(Locale.ROOT)
                        : "TEMPLATE");
        if (!VALID_MODES.contains(mode)) {
            return "Chế độ thiết kế phải là TEMPLATE hoặc CUSTOM_CODE.";
        }
        payload.setRenderMode(mode);

        String tickerAnim = payload.getTickerAnimation() != null
                ? payload.getTickerAnimation().trim().toUpperCase(Locale.ROOT)
                : "FADE";
        if (!VALID_TICKER_ANIMATIONS.contains(tickerAnim)) {
            tickerAnim = "FADE";
        }
        payload.setTickerAnimation(tickerAnim);

        Integer speed = payload.getTickerSpeedMs();
        if (speed == null) {
            speed = 4500;
        } else if (speed < 2000) {
            speed = 2000;
        } else if (speed > 15000) {
            speed = 15000;
        }
        payload.setTickerSpeedMs(speed);

        payload.setTickerBgColor(sanitizeHexColor(payload.getTickerBgColor()));
        payload.setTickerTextColor(sanitizeHexColor(payload.getTickerTextColor()));
        payload.setTickerAccentColor(sanitizeHexColor(payload.getTickerAccentColor()));

        String theme = payload.getThemePreset() != null
                ? payload.getThemePreset().trim().toUpperCase(Locale.ROOT)
                : "TET";
        if (!VALID_THEMES.contains(theme)) {
            theme = "MINIMAL";
        }
        payload.setThemePreset(theme);

        String effect = payload.getEffectType() != null
                ? payload.getEffectType().trim().toUpperCase(Locale.ROOT)
                : "NONE";
        if (!VALID_EFFECTS.contains(effect)) {
            effect = "NONE";
        }
        payload.setEffectType(effect);

        String popupSize = payload.getPopupSize() != null
                ? payload.getPopupSize().trim().toUpperCase(Locale.ROOT)
                : "LARGE";
        if (!VALID_POPUP_SIZES.contains(popupSize)) {
            popupSize = "LARGE";
        }
        payload.setPopupSize(popupSize);

        String scope = payload.getDisplayScope() != null
                ? payload.getDisplayScope().trim().toUpperCase(Locale.ROOT)
                : (isTopBar ? "ALL_STOREFRONT" : "HOME_ONLY");
        if (!VALID_SCOPES.contains(scope)) {
            return "Phạm vi hiển thị không hợp lệ.";
        }
        payload.setDisplayScope(scope);

        String freq = payload.getDisplayFrequency() != null
                ? payload.getDisplayFrequency().trim().toUpperCase(Locale.ROOT)
                : (isTopBar ? "EVERY_VISIT" : "ONCE_PER_SESSION");
        if (!VALID_FREQUENCIES.contains(freq)) {
            return "Tần suất hiển thị không hợp lệ.";
        }
        payload.setDisplayFrequency(freq);

        if (payload.getStartsAt() != null && payload.getEndsAt() != null
                && !payload.getEndsAt().isAfter(payload.getStartsAt())) {
            return "Thời gian kết thúc phải sau thời gian bắt đầu.";
        }

        String title = payload.getTitle() != null ? payload.getTitle().trim() : "";
        if (isTopBar) {
            if (title.isEmpty()) {
                return "Vui lòng nhập nội dung hiển thị trên thanh thông báo.";
            }
            if (title.length() > 200) {
                return "Nội dung thanh thông báo không được vượt quá 200 ký tự.";
            }
            payload.setTitle(title);
            payload.setCustomHtml(null);
            payload.setCustomCss(null);
            payload.setCustomJs(null);
        } else if ("TEMPLATE".equals(mode)) {
            if (title.isEmpty()) {
                return "Vui lòng nhập tiêu đề hiển thị cho mẫu thông báo.";
            }
            payload.setTitle(title);
        } else {
            payload.setTitle(title.isEmpty() ? name : title);
            extractEmbeddedAssets(payload);
            String sanitizedHtml = sanitizeCustomHtml(payload.getCustomHtml());
            if (sanitizedHtml.trim().isEmpty()) {
                return "Vui lòng nhập hoặc import mã HTML cho chế độ Code tùy chỉnh.";
            }
            payload.setCustomHtml(sanitizedHtml);
            payload.setCustomCss(sanitizeCustomCss(payload.getCustomCss()));
            payload.setCustomJs(sanitizeCustomJs(payload.getCustomJs()));
        }

        if (payload.getCtaUrl() != null) {
            String trimmedUrl = payload.getCtaUrl().replaceAll("[\\x00-\\x1F\\x7F]", "").trim();
            if (!trimmedUrl.isEmpty()) {
                String lowerUrl = trimmedUrl.toLowerCase(Locale.ROOT);
                boolean isSafeRelative = trimmedUrl.startsWith("/") && !trimmedUrl.startsWith("//") && !trimmedUrl.contains("\\");
                boolean isSafeHttp = lowerUrl.startsWith("http://") || lowerUrl.startsWith("https://");
                if (!isSafeRelative && !isSafeHttp) {
                    return "Đường dẫn nút CTA không hợp lệ (chỉ chấp nhận đường dẫn nội bộ '/' hoặc https://).";
                }
            }
            payload.setCtaUrl(trimmedUrl.isEmpty() ? null : trimmedUrl);
        }

        if (payload.getBadgeText() != null) {
            String b = payload.getBadgeText().trim();
            payload.setBadgeText(b.isEmpty() ? null : b);
        }
        if (payload.getSubtitle() != null) {
            String s = payload.getSubtitle().trim();
            payload.setSubtitle(s.isEmpty() ? null : s);
        }
        if (payload.getCtaLabel() != null) {
            String c = payload.getCtaLabel().trim();
            payload.setCtaLabel(c.isEmpty() ? null : c);
        }
        if (payload.getImageUrl() != null) {
            String img = payload.getImageUrl().replaceAll("[\\x00-\\x1F\\x7F]", "").trim();
            if (!img.isEmpty()) {
                String lowerImg = img.toLowerCase(Locale.ROOT);
                if (lowerImg.startsWith("javascript:") || lowerImg.startsWith("vbscript:") || lowerImg.startsWith("data:")
                        || img.contains("..")) {
                    return "Đường dẫn hình ảnh không hợp lệ.";
                }
            }
            payload.setImageUrl(img.isEmpty() ? null : img);
        }
        if (payload.getPriority() == null) {
            payload.setPriority(10);
        }
        if (payload.getIsActive() == null) {
            payload.setIsActive(false);
        }

        return null;
    }

    private static String extractInlineScripts(String source) {
        if (source == null || source.isEmpty()) {
            return "";
        }
        StringBuilder sb = new StringBuilder();
        Matcher matcher = INLINE_SCRIPT_CAPTURE.matcher(source);
        while (matcher.find()) {
            String attrs = matcher.group(1) != null ? matcher.group(1) : "";
            if (attrs.toLowerCase(Locale.ROOT).contains("src=")) {
                continue;
            }
            String body = matcher.group(2) != null ? matcher.group(2).trim() : "";
            if (!body.isEmpty()) {
                if (sb.length() > 0) {
                    sb.append("\n\n");
                }
                sb.append(body);
            }
        }
        return sb.toString();
    }

    private static String extractStyleBlocks(String source) {
        if (source == null || source.isEmpty()) {
            return "";
        }
        StringBuilder sb = new StringBuilder();
        Matcher matcher = STYLE_TAG_CAPTURE.matcher(source);
        while (matcher.find()) {
            String body = matcher.group(1) != null ? matcher.group(1).trim() : "";
            if (!body.isEmpty()) {
                if (sb.length() > 0) {
                    sb.append("\n\n");
                }
                sb.append(body);
            }
        }
        return sb.toString();
    }

    private static String unwrapHtmlDocument(String source) {
        if (source == null || source.isEmpty()) {
            return "";
        }
        String inner = source;
        Matcher bodyMatcher = BODY_TAG_CAPTURE.matcher(inner);
        if (bodyMatcher.find()) {
            inner = bodyMatcher.group(1) != null ? bodyMatcher.group(1) : "";
        }
        inner = TITLE_TAG_FULL.matcher(inner).replaceAll("");
        inner = HTML_DOC_WRAPPER.matcher(inner).replaceAll("");
        return inner.trim();
    }

    public static void extractEmbeddedAssets(SiteAnnouncement payload) {
        if (payload == null) {
            return;
        }
        String rawHtml = payload.getCustomHtml() != null ? payload.getCustomHtml() : "";
        String rawCss = payload.getCustomCss() != null ? payload.getCustomCss() : "";
        String rawJs = payload.getCustomJs() != null ? payload.getCustomJs() : "";

        // 0. Rescue corrupted customJs if a full HTML document was pasted into the JS field
        if (FULL_DOC_DETECTOR.matcher(rawJs).find()) {
            String unescapedJsDoc = rawJs.replaceAll("(?i)<\\\\/script", "</script")
                    .replaceAll("(?i)<\\\\/style", "</style");
            String rescuedJs = extractInlineScripts(unescapedJsDoc);
            if (rawCss.trim().isEmpty()) {
                String rescuedCss = extractStyleBlocks(unescapedJsDoc);
                if (!rescuedCss.isEmpty()) {
                    rawCss = rescuedCss;
                }
            }
            if (rawHtml.trim().isEmpty()) {
                String withoutAssets = STYLE_TAG_CAPTURE
                        .matcher(INLINE_SCRIPT_CAPTURE.matcher(unescapedJsDoc).replaceAll(""))
                        .replaceAll("");
                rawHtml = unwrapHtmlDocument(withoutAssets);
            }
            rawJs = rescuedJs;
        }

        // 1. Rescue corrupted customCss if a full HTML document was pasted into the CSS field
        if (FULL_DOC_DETECTOR.matcher(rawCss).find()) {
            String unescapedCssDoc = rawCss.replaceAll("(?i)<\\\\/style", "</style")
                    .replaceAll("(?i)<\\\\/script", "</script");
            String extractedCss = extractStyleBlocks(unescapedCssDoc);
            if (rawJs.trim().isEmpty()) {
                String rescuedJs = extractInlineScripts(unescapedCssDoc);
                if (!rescuedJs.isEmpty()) {
                    rawJs = rescuedJs;
                }
            }
            if (rawHtml.trim().isEmpty()) {
                String cssWithoutAssets = STYLE_TAG_CAPTURE
                        .matcher(INLINE_SCRIPT_CAPTURE.matcher(unescapedCssDoc).replaceAll(""))
                        .replaceAll("");
                rawHtml = unwrapHtmlDocument(cssWithoutAssets);
            }
            rawCss = extractedCss;
        }

        // 2. Auto-split inline <script>, <style>, and full <html>/<body> wrappers from customHtml
        if (FULL_DOC_DETECTOR.matcher(rawHtml).find()) {
            if (rawJs.trim().isEmpty()) {
                String inlineJs = extractInlineScripts(rawHtml);
                if (!inlineJs.isEmpty()) {
                    rawJs = inlineJs;
                }
            }
            String withoutScripts = INLINE_SCRIPT_CAPTURE.matcher(rawHtml).replaceAll("");

            String extractedStyles = extractStyleBlocks(withoutScripts);
            if (!extractedStyles.isEmpty()) {
                if (rawCss.trim().isEmpty()) {
                    rawCss = extractedStyles;
                } else if (!rawCss.contains(extractedStyles)) {
                    rawCss = extractedStyles + "\n\n" + rawCss;
                }
            }

            String withoutStyles = STYLE_TAG_CAPTURE.matcher(withoutScripts).replaceAll("");
            rawHtml = unwrapHtmlDocument(withoutStyles);
        }

        payload.setCustomHtml(rawHtml);
        payload.setCustomCss(rawCss);
        payload.setCustomJs(rawJs);
    }

    public static String sanitizeCustomHtml(String rawHtml) {
        if (rawHtml == null) {
            return "";
        }
        String cleaned = DANGEROUS_EMBED_TAG.matcher(rawHtml).replaceAll("");
        cleaned = SELF_CLOSING_DANGEROUS_TAG.matcher(cleaned).replaceAll("");
        // Keep JS exclusively in customJs so inline <script> inside HTML body is stripped cleanly
        cleaned = INLINE_SCRIPT_TAG.matcher(cleaned).replaceAll("");
        return cleaned.trim();
    }

    public static String sanitizeCustomCss(String rawCss) {
        if (rawCss == null) {
            return "";
        }
        String cleaned = CSS_EXPRESSION.matcher(rawCss).replaceAll("/* blocked */");
        return cleaned.replaceAll("(?i)</style", "<\\\\/style").trim();
    }

    public static String sanitizeHexColor(String raw) {
        if (raw == null) {
            return null;
        }
        String trimmed = raw.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        return HEX_COLOR_PATTERN.matcher(trimmed).matches() ? trimmed.toUpperCase(Locale.ROOT) : null;
    }

    public static String sanitizeCustomJs(String rawJs) {
        if (rawJs == null) {
            return "";
        }
        // Prevent breaking out of the sandboxed <script> tag while keeping full JS effects intact
        return rawJs.replaceAll("(?i)</script", "<\\\\/script").trim();
    }
}
