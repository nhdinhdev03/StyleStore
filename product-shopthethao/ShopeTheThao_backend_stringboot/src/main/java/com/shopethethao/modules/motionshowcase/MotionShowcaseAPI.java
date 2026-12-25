package com.shopethethao.modules.motionshowcase;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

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
import com.shopethethao.modules.products.ProductsDAO;
import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.service.StorefrontCacheService;
import com.shopethethao.service.UserHistoryService;
import com.shopethethao.utils.AuditLogBuilder;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/motion-showcase")
public class MotionShowcaseAPI {

    private static final Set<String> VALID_TAB_GROUPS = Set.of("ALL", "RUNNING", "APPAREL", "DEALS");
    private static final Set<String> VALID_AURA_THEMES = Set.of("AUTO", "AMBER", "CRIMSON", "SLATE");

    @Autowired
    private MotionShowcaseDAO motionShowcaseDAO;

    @Autowired
    private ProductsDAO productsDAO;

    @Autowired(required = false)
    private StorefrontCacheService storefrontCacheService;

    @Autowired(required = false)
    private UserHistoryService userHistoryService;

    @Autowired(required = false)
    private HttpServletRequest httpRequest;

    private static final String AUDIT_PAGE = "Showcase 3D Trang chủ";

    private void evictMotionShowcaseCache() {
        if (storefrontCacheService != null) {
            storefrontCacheService.evictMotionShowcase();
        }
    }

    @GetMapping("/active")
    public ResponseEntity<?> getActiveItems(
            @RequestHeader(value = HttpHeaders.ACCEPT_ENCODING, required = false) String acceptEncoding,
            @RequestHeader(value = HttpHeaders.IF_NONE_MATCH, required = false) String ifNoneMatch) {
        if (storefrontCacheService != null) {
            StorefrontCacheService.CachedHttpPayload payload = storefrontCacheService.getOrLoadJson(
                    StorefrontCacheService.KEY_MOTION_SHOWCASE_ACTIVE,
                    60_000L,
                    () -> motionShowcaseDAO.findByIsActiveTrueOrderBySortOrderAscIdAsc());
            return StorefrontCacheService.buildResponse(payload, acceptEncoding, ifNoneMatch);
        }
        return ResponseEntity.ok(motionShowcaseDAO.findByIsActiveTrueOrderBySortOrderAscIdAsc());
    }

    @GetMapping("/get/all")
    public ResponseEntity<List<MotionShowcaseItem>> getAllItems() {
        return ResponseEntity.ok(motionShowcaseDAO.findAllByOrderBySortOrderAscIdAsc());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody MotionShowcaseItem payload) {
        String error = normalizeAndValidate(payload, null);
        if (error != null) {
            return ResponseEntity.badRequest().body(new MessageResponse(error));
        }
        payload.setId(null);
        if (payload.getSortOrder() == null || payload.getSortOrder() <= 0) {
            payload.setSortOrder((int) motionShowcaseDAO.count() + 1);
        }
        MotionShowcaseItem saved = motionShowcaseDAO.save(payload);
        evictMotionShowcaseCache();
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.CREATE_MOTION_SHOWCASE,
                "Ghim sản phẩm #" + saved.getProductId() + " lên Showcase 3D",
                AUDIT_PAGE,
                "Thêm mới",
                "Showcase #" + saved.getId() + " (SP #" + saved.getProductId() + ")",
                List.of(
                        AuditLogBuilder.kv("Nhóm tab", saved.getTabGroup()),
                        AuditLogBuilder.kv("Hiệu ứng ánh sáng", saved.getAuraTheme())),
                null);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PostMapping("/bulk-add")
    @Transactional
    public ResponseEntity<?> bulkAdd(@RequestBody Map<String, Object> body) {
        Object rawIds = body != null ? body.get("productIds") : null;
        if (!(rawIds instanceof List<?> list) || list.isEmpty()) {
            return ResponseEntity.badRequest().body(new MessageResponse("Vui lòng chọn ít nhất 1 sản phẩm để ghim."));
        }

        String tabGroup = upperOrDefault(body.get("tabGroup") != null ? String.valueOf(body.get("tabGroup")) : null, "ALL");
        if (!VALID_TAB_GROUPS.contains(tabGroup)) tabGroup = "ALL";

        String auraTheme = upperOrDefault(body.get("auraTheme") != null ? String.valueOf(body.get("auraTheme")) : null, "AUTO");
        if (!VALID_AURA_THEMES.contains(auraTheme)) auraTheme = "AUTO";

        Set<Integer> uniqueIds = new LinkedHashSet<>();
        for (Object raw : list) {
            if (raw == null) continue;
            try {
                int pid = Integer.parseInt(String.valueOf(raw).trim());
                if (pid > 0) uniqueIds.add(pid);
            } catch (NumberFormatException ignored) {
                // Skip invalid id entries
            }
        }
        if (uniqueIds.isEmpty()) {
            return ResponseEntity.badRequest().body(new MessageResponse("Danh sách mã sản phẩm không hợp lệ."));
        }

        int nextOrder = motionShowcaseDAO.findAllByOrderBySortOrderAscIdAsc().stream()
                .mapToInt(item -> item.getSortOrder() != null ? item.getSortOrder() : 0)
                .max()
                .orElse(0) + 1;

        List<MotionShowcaseItem> created = new ArrayList<>();
        for (Integer pid : uniqueIds) {
            if (!productsDAO.existsById(pid)) continue;
            if (motionShowcaseDAO.existsByProductId(pid)) continue;
            MotionShowcaseItem item = new MotionShowcaseItem();
            item.setProductId(pid);
            item.setTabGroup(tabGroup);
            item.setAuraTheme(auraTheme);
            item.setSortOrder(nextOrder++);
            item.setIsActive(true);
            created.add(motionShowcaseDAO.save(item));
        }

        evictMotionShowcaseCache();
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.CREATE_MOTION_SHOWCASE,
                "Ghim hàng loạt " + created.size() + " sản phẩm lên Showcase 3D",
                AUDIT_PAGE,
                "Thêm hàng loạt",
                created.size() + " sản phẩm",
                List.of(
                        AuditLogBuilder.kv("Nhóm tab", tabGroup),
                        AuditLogBuilder.kv("Ánh sáng", auraTheme),
                        AuditLogBuilder.kv("Mã sản phẩm", uniqueIds)),
                null);
        return ResponseEntity.ok(Map.of(
                "addedCount", created.size(),
                "items", motionShowcaseDAO.findAllByOrderBySortOrderAscIdAsc()
        ));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Integer id, @RequestBody MotionShowcaseItem incoming) {
        MotionShowcaseItem existing = motionShowcaseDAO.findById(id).orElse(null);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }
        String error = normalizeAndValidate(incoming, existing);
        if (error != null) {
            return ResponseEntity.badRequest().body(new MessageResponse(error));
        }

        List<String> diffs = new java.util.ArrayList<>();
        if (AuditLogBuilder.differs(existing.getProductId(), incoming.getProductId())) diffs.add(AuditLogBuilder.diff("Mã sản phẩm", existing.getProductId(), incoming.getProductId()));
        if (AuditLogBuilder.differs(existing.getTabGroup(), incoming.getTabGroup())) diffs.add(AuditLogBuilder.diff("Nhóm tab", existing.getTabGroup(), incoming.getTabGroup()));
        if (AuditLogBuilder.differs(existing.getCustomTag(), incoming.getCustomTag())) diffs.add(AuditLogBuilder.diff("Nhãn hiển thị", existing.getCustomTag(), incoming.getCustomTag()));
        if (AuditLogBuilder.differs(existing.getCustomTitle(), incoming.getCustomTitle())) diffs.add(AuditLogBuilder.diff("Tiêu đề tùy chỉnh", existing.getCustomTitle(), incoming.getCustomTitle()));
        if (AuditLogBuilder.differs(existing.getAuraTheme(), incoming.getAuraTheme())) diffs.add(AuditLogBuilder.diff("Ánh sáng 3D", existing.getAuraTheme(), incoming.getAuraTheme()));
        if (AuditLogBuilder.differs(existing.getSortOrder(), incoming.getSortOrder())) diffs.add(AuditLogBuilder.diff("Thứ tự", existing.getSortOrder(), incoming.getSortOrder()));
        if (AuditLogBuilder.differs(existing.getIsActive(), incoming.getIsActive())) diffs.add(AuditLogBuilder.diff("Hiển thị", Boolean.TRUE.equals(existing.getIsActive()) ? "Đang hiện" : "Đang ẩn", Boolean.TRUE.equals(incoming.getIsActive()) ? "Đang hiện" : "Đang ẩn"));

        existing.setProductId(incoming.getProductId());
        existing.setTabGroup(incoming.getTabGroup());
        existing.setCustomTag(incoming.getCustomTag());
        existing.setCustomTitle(incoming.getCustomTitle());
        existing.setAuraTheme(incoming.getAuraTheme());
        existing.setSortOrder(incoming.getSortOrder());
        existing.setIsActive(incoming.getIsActive());

        MotionShowcaseItem saved = motionShowcaseDAO.save(existing);
        evictMotionShowcaseCache();
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.UPDATE_MOTION_SHOWCASE,
                "Cập nhật Showcase 3D #" + saved.getId() + " (SP #" + saved.getProductId() + ")",
                AUDIT_PAGE,
                "Chỉnh sửa",
                "Showcase #" + saved.getId() + " (SP #" + saved.getProductId() + ")",
                null,
                diffs);
        return ResponseEntity.ok(saved);
    }

    @PatchMapping("/{id}/toggle")
    public ResponseEntity<?> toggleActive(
            @PathVariable Integer id,
            @RequestParam(value = "active", required = false) Boolean active) {
        MotionShowcaseItem existing = motionShowcaseDAO.findById(id).orElse(null);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }
        boolean wasActive = Boolean.TRUE.equals(existing.getIsActive());
        boolean nextState = active != null ? active : !wasActive;
        existing.setIsActive(nextState);
        MotionShowcaseItem saved = motionShowcaseDAO.save(existing);
        evictMotionShowcaseCache();
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.UPDATE_MOTION_SHOWCASE,
                (nextState ? "Hiện" : "Ẩn") + " sản phẩm Showcase 3D #" + saved.getId() + " (SP #" + saved.getProductId() + ")",
                AUDIT_PAGE,
                "Bật / Tắt hiển thị",
                "Showcase #" + saved.getId() + " (SP #" + saved.getProductId() + ")",
                null,
                List.of(AuditLogBuilder.diff("Hiển thị", wasActive ? "Đang hiện" : "Đang ẩn", nextState ? "Đang hiện" : "Đang ẩn")));
        return ResponseEntity.ok(saved);
    }

    @PatchMapping("/reorder")
    @Transactional
    public ResponseEntity<?> reorder(@RequestBody Map<String, List<Integer>> body) {
        List<Integer> orderedIds = body != null ? body.get("orderedIds") : null;
        if (orderedIds == null || orderedIds.isEmpty()) {
            return ResponseEntity.badRequest().body(new MessageResponse("Danh sách thứ tự không hợp lệ."));
        }
        int order = 1;
        for (Integer itemId : orderedIds) {
            if (itemId == null) continue;
            MotionShowcaseItem item = motionShowcaseDAO.findById(itemId).orElse(null);
            if (item != null) {
                item.setSortOrder(order++);
                motionShowcaseDAO.save(item);
            }
        }
        evictMotionShowcaseCache();
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.UPDATE_MOTION_SHOWCASE,
                "Sắp xếp lại thứ tự " + orderedIds.size() + " mục Showcase 3D",
                AUDIT_PAGE,
                "Sắp xếp thứ tự",
                "Danh sách ID: " + orderedIds,
                null,
                null);
        return ResponseEntity.ok(motionShowcaseDAO.findAllByOrderBySortOrderAscIdAsc());
    }

    @DeleteMapping("/{id}")
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<?> delete(@PathVariable Integer id) {
        MotionShowcaseItem existing = motionShowcaseDAO.findById(id).orElse(null);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }
        motionShowcaseDAO.deleteById(id);
        evictMotionShowcaseCache();
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.DELETE_MOTION_SHOWCASE,
                "Gỡ sản phẩm #" + existing.getProductId() + " khỏi Showcase 3D",
                AUDIT_PAGE,
                "Xóa khỏi Showcase",
                "Showcase #" + id + " (SP #" + existing.getProductId() + ")",
                null,
                null);
        return ResponseEntity.ok(new MessageResponse("Đã gỡ sản phẩm khỏi Showcase 3D."));
    }

    @PostMapping("/bulk-delete")
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Transactional
    public ResponseEntity<?> bulkDelete(@RequestBody(required = false) Map<String, Object> body) {
        boolean deleteAll = body != null && Boolean.TRUE.equals(body.get("all"));
        if (deleteAll) {
            long count = motionShowcaseDAO.count();
            if (count > 0) {
                motionShowcaseDAO.deleteAll();
            }
            evictMotionShowcaseCache();
            AuditLogBuilder.logSafely(
                    userHistoryService,
                    httpRequest,
                    UserActionType.DELETE_MOTION_SHOWCASE,
                    "Xóa nhanh toàn bộ " + count + " mục khỏi Showcase 3D",
                    AUDIT_PAGE,
                    "Xóa toàn bộ",
                    count + " mục Showcase 3D",
                    null,
                    null);
            return ResponseEntity.ok(Map.of(
                    "deletedCount", count,
                    "items", List.of()
            ));
        }

        Object rawIds = body != null ? body.get("ids") : null;
        if (!(rawIds instanceof List<?> list) || list.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Vui lòng chọn ít nhất 1 mục để xóa khỏi Showcase 3D."));
        }

        Set<Integer> uniqueIds = new LinkedHashSet<>();
        for (Object raw : list) {
            if (raw == null) continue;
            try {
                int itemId = Integer.parseInt(String.valueOf(raw).trim());
                if (itemId > 0) uniqueIds.add(itemId);
            } catch (NumberFormatException ignored) {
                // Skip invalid id entries
            }
        }
        if (uniqueIds.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Danh sách mã mục cần xóa không hợp lệ."));
        }

        List<MotionShowcaseItem> toDelete = motionShowcaseDAO.findAllById(uniqueIds);
        int deletedCount = toDelete.size();
        if (deletedCount > 0) {
            motionShowcaseDAO.deleteAll(toDelete);
        }

        List<MotionShowcaseItem> remaining = motionShowcaseDAO.findAllByOrderBySortOrderAscIdAsc();
        int order = 1;
        for (MotionShowcaseItem item : remaining) {
            if (item.getSortOrder() == null || item.getSortOrder() != order) {
                item.setSortOrder(order);
                motionShowcaseDAO.save(item);
            }
            order++;
        }

        evictMotionShowcaseCache();
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.DELETE_MOTION_SHOWCASE,
                "Gỡ hàng loạt " + deletedCount + " mục khỏi Showcase 3D",
                AUDIT_PAGE,
                "Xóa hàng loạt",
                "Mã mục: " + uniqueIds,
                null,
                null);
        return ResponseEntity.ok(Map.of(
                "deletedCount", deletedCount,
                "items", remaining
        ));
    }

    private String normalizeAndValidate(MotionShowcaseItem payload, MotionShowcaseItem existing) {
        if (payload == null) {
            return "Dữ liệu không hợp lệ.";
        }
        if (payload.getProductId() == null || payload.getProductId() <= 0) {
            return "Vui lòng chọn sản phẩm hợp lệ.";
        }
        if (!productsDAO.existsById(payload.getProductId())) {
            return "Không tìm thấy sản phẩm #" + payload.getProductId() + " trong hệ thống.";
        }

        boolean changedProduct = existing == null || !payload.getProductId().equals(existing.getProductId());
        if (changedProduct && motionShowcaseDAO.existsByProductId(payload.getProductId())) {
            return "Sản phẩm này đã được ghim trong Showcase 3D.";
        }

        String tabGroup = upperOrDefault(payload.getTabGroup(), "ALL");
        payload.setTabGroup(VALID_TAB_GROUPS.contains(tabGroup) ? tabGroup : "ALL");

        String auraTheme = upperOrDefault(payload.getAuraTheme(), "AUTO");
        payload.setAuraTheme(VALID_AURA_THEMES.contains(auraTheme) ? auraTheme : "AUTO");

        String customTag = trimToNull(payload.getCustomTag());
        if (customTag != null && customTag.length() > 40) {
            return "Nhãn tùy chỉnh không được vượt quá 40 ký tự.";
        }
        payload.setCustomTag(customTag);

        String customTitle = trimToNull(payload.getCustomTitle());
        if (customTitle != null && customTitle.length() > 120) {
            return "Tiêu đề tùy chỉnh không được vượt quá 120 ký tự.";
        }
        payload.setCustomTitle(customTitle);

        int sortOrder = payload.getSortOrder() != null ? payload.getSortOrder() : (existing != null ? existing.getSortOrder() : 1);
        payload.setSortOrder(Math.max(1, sortOrder));
        payload.setIsActive(payload.getIsActive() == null ? (existing == null || Boolean.TRUE.equals(existing.getIsActive())) : payload.getIsActive());

        return null;
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String upperOrDefault(String value, String fallback) {
        String trimmed = trimToNull(value);
        return trimmed == null ? fallback : trimmed.toUpperCase(Locale.ROOT);
    }
}
