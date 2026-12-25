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
import com.shopethethao.service.StorefrontCacheService;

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

        existing.setProductId(incoming.getProductId());
        existing.setTabGroup(incoming.getTabGroup());
        existing.setCustomTag(incoming.getCustomTag());
        existing.setCustomTitle(incoming.getCustomTitle());
        existing.setAuraTheme(incoming.getAuraTheme());
        existing.setSortOrder(incoming.getSortOrder());
        existing.setIsActive(incoming.getIsActive());

        MotionShowcaseItem saved = motionShowcaseDAO.save(existing);
        evictMotionShowcaseCache();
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
        boolean nextState = active != null ? active : !Boolean.TRUE.equals(existing.getIsActive());
        existing.setIsActive(nextState);
        MotionShowcaseItem saved = motionShowcaseDAO.save(existing);
        evictMotionShowcaseCache();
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
        return ResponseEntity.ok(motionShowcaseDAO.findAllByOrderBySortOrderAscIdAsc());
    }

    @DeleteMapping("/{id}")
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<?> delete(@PathVariable Integer id) {
        if (!motionShowcaseDAO.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        motionShowcaseDAO.deleteById(id);
        evictMotionShowcaseCache();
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
