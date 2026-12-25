package com.shopethethao.modules.categories;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.dto.ResponseDTO;
import com.shopethethao.service.AdminLogService;
import com.shopethethao.service.CatalogCacheService;
import com.shopethethao.service.StorefrontCacheService;
import com.shopethethao.utils.AuditLogBuilder;
import com.shopethethao.utils.VietnameseSearchUtil;
import com.shopethethao.utils.SlugUtil;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/categories")
public class CategorieAPI {

    @Autowired
    private CategorieDAO dao;

    @Autowired
    private AdminLogService adminLogService;

    @Autowired(required = false)
    private StorefrontCacheService storefrontCacheService;

    @Autowired(required = false)
    private CatalogCacheService catalogCacheService;

    private static final String MODULE_PREFIX = "CATEGORIE";

    private void evictCategoryCaches() {
        if (storefrontCacheService != null) {
            storefrontCacheService.evictCategories();
        }
        if (catalogCacheService != null) {
            catalogCacheService.evict();
        }
    }

    // Lấy toàn bộ danh mục (không phân trang)
    @GetMapping("/get/all")
    public ResponseEntity<?> findAll(
            @RequestHeader(value = HttpHeaders.ACCEPT_ENCODING, required = false) String acceptEncoding,
            @RequestHeader(value = HttpHeaders.IF_NONE_MATCH, required = false) String ifNoneMatch) {
        if (storefrontCacheService != null) {
            StorefrontCacheService.CachedHttpPayload payload = storefrontCacheService.getOrLoadJson(
                    StorefrontCacheService.KEY_CATEGORIES_ALL,
                    120_000L,
                    () -> dao.findByDeletedAtIsNull());
            return StorefrontCacheService.buildResponse(payload, acceptEncoding, ifNoneMatch);
        }
        List<Categorie> categories = dao.findByDeletedAtIsNull();
        return ResponseEntity.ok(categories);
    }

    // Lấy danh sách danh mục có phân trang
    @GetMapping
    public ResponseEntity<?> findAll(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit,
            @RequestParam("search") Optional<String> search) {
        try {
            int pageNum = pageNo.orElse(1);
            if (pageNum < 1) {
                return new ResponseEntity<>("Trang không tồn tại", HttpStatus.BAD_REQUEST);
            }
            int pageSize = Math.min(Math.max(limit.orElse(10), 1), 100);
            Sort sort = Sort.by(Sort.Order.desc("id"));
            Pageable pageable = PageRequest.of(pageNum - 1, pageSize, sort);
            
            Page<Categorie> page;
            if (search.isPresent() && !search.get().trim().isEmpty()) {
                String kw = search.get().trim();
                List<Categorie> filtered = dao.findByDeletedAtIsNull(sort).stream()
                        .filter(c -> VietnameseSearchUtil.matchesAny(
                                kw,
                                c.getId() != null ? String.valueOf(c.getId()) : null,
                                c.getName(),
                                c.getSlug(),
                                c.getDescription()))
                        .toList();
                page = VietnameseSearchUtil.toPage(filtered, pageable);
            } else {
                page = dao.findByDeletedAtIsNull(pageable);
            }
            
            ResponseDTO<Categorie> responseDTO = new ResponseDTO<>();
            responseDTO.setData(page.getContent());
            responseDTO.setTotalItems(page.getTotalElements());
            responseDTO.setTotalPages(page.getTotalPages());
            return ResponseEntity.ok(responseDTO);
        } catch (Exception e) {
            return new ResponseEntity<>("Server error, vui lòng thử lại sau!", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    // **Thêm mới danh mục**
    @PostMapping
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<?> create(@RequestBody Categorie category,
            Authentication authentication,
            HttpServletRequest request) {
        try {
            category.setId(null);
            category.setDeletedAt(null);
            category.setDeletedBy(null);
            category.setPreviousStatus(null);
            // Validate required fields
            if (category.getName() == null || category.getName().trim().isEmpty()) {
                return new ResponseEntity<>("Tên danh mục không được để trống!", HttpStatus.BAD_REQUEST);
            }

            // Normalize the category name (trim whitespace)
            category.setName(category.getName().trim());

            // Check for duplicate category name (case insensitive)
            Optional<Categorie> existingCategory = dao.findByNameIgnoreCase(category.getName());
            if (existingCategory.isPresent()) {
                return new ResponseEntity<>("Tên danh mục đã tồn tại!", HttpStatus.CONFLICT);
            }

            String baseSlug = (category.getSlug() != null && !category.getSlug().trim().isEmpty())
                    ? SlugUtil.toSlug(category.getSlug())
                    : SlugUtil.toSlug(category.getName());
            String uniqueSlug = baseSlug;
            int suffix = 2;
            while (dao.existsBySlug(uniqueSlug)) {
                uniqueSlug = baseSlug + "-" + suffix++;
            }
            category.setSlug(uniqueSlug);
            if (category.getIsActive() == null) {
                category.setIsActive(true);
            }

            Categorie savedCategory = dao.save(category);
            evictCategoryCaches();

            String logMessage = AuditLogBuilder.format(
                    "Thêm danh mục mới #" + savedCategory.getId() + ": " + savedCategory.getName(),
                    "Danh mục sản phẩm",
                    "Thêm mới",
                    "#" + savedCategory.getId() + " — " + savedCategory.getName(),
                    List.of(
                            AuditLogBuilder.kv("Slug", savedCategory.getSlug()),
                            AuditLogBuilder.kv("Mô tả", savedCategory.getDescription() != null ? savedCategory.getDescription() : "Không có")),
                    null);

            // Log user action
            adminLogService.logAdminAction(
                    authentication.getName(),
                    request,
                    logMessage,
                    MODULE_PREFIX);

            return ResponseEntity.ok(savedCategory);
        } catch (Exception e) {
            return new ResponseEntity<>("Không thể thêm danh mục: " + e.getMessage(), HttpStatus.BAD_REQUEST);
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateCategory(@PathVariable("id") Integer id,
            @RequestBody Categorie categorie,
            Authentication authentication,
            HttpServletRequest request) {
        try {
            Optional<Categorie> optionalCategory = dao.findById(id);
            if (optionalCategory.isEmpty()) {
                String errorMessage = String.format("Danh mục #%d không tồn tại!", id);
                adminLogService.logAdminAction(authentication.getName(), request,
                        "CẬP NHẬT THẤT BẠI: " + errorMessage, MODULE_PREFIX);
                return new ResponseEntity<>(errorMessage, HttpStatus.NOT_FOUND);
            }

            // Kiểm tra và log trùng tên
            Optional<Categorie> duplicateCategory = dao.findByName(categorie.getName());
            if (duplicateCategory.isPresent() && !duplicateCategory.get().getId().equals(id)) {
                String errorMessage = String.format("Tên danh mục '%s' đã tồn tại!", categorie.getName());
                adminLogService.logAdminAction(authentication.getName(), request,
                        "CẬP NHẬT THẤT BẠI: " + errorMessage, MODULE_PREFIX);
                return new ResponseEntity<>(errorMessage, HttpStatus.CONFLICT);
            }

            Categorie existingCategory = optionalCategory.get();
            List<String> changes = new ArrayList<>();
            LocalDateTime updateTime = LocalDateTime.now();

            // Track name changes with detailed formatting
            if (categorie.getName() != null && !existingCategory.getName().equals(categorie.getName().trim())) {
                String trimmedName = categorie.getName().trim();
                changes.add(String.format("- Tên danh mục:%n  + Cũ: '%s'%n  + Mới: '%s'",
                        existingCategory.getName(),
                        trimmedName));
                existingCategory.setName(trimmedName);

                String baseSlug = (categorie.getSlug() != null && !categorie.getSlug().trim().isEmpty())
                        ? SlugUtil.toSlug(categorie.getSlug())
                        : SlugUtil.toSlug(trimmedName);
                String uniqueSlug = baseSlug;
                int suffix = 2;
                while (dao.existsBySlugAndIdNot(uniqueSlug, id)) {
                    uniqueSlug = baseSlug + "-" + suffix++;
                }
                existingCategory.setSlug(uniqueSlug);
            } else if (categorie.getSlug() != null && !categorie.getSlug().trim().isEmpty()) {
                String desiredSlug = SlugUtil.toSlug(categorie.getSlug());
                if (!desiredSlug.equals(existingCategory.getSlug()) && !dao.existsBySlugAndIdNot(desiredSlug, id)) {
                    existingCategory.setSlug(desiredSlug);
                    changes.add("- Slug: " + desiredSlug);
                }
            }

            if (categorie.getIsActive() != null && !Objects.equals(existingCategory.getIsActive(), categorie.getIsActive())) {
                existingCategory.setIsActive(categorie.getIsActive());
                changes.add("- Trạng thái hiển thị: " + (categorie.getIsActive() ? "Hoạt động" : "Ẩn"));
            }

            // Track description changes with detailed formatting
            if (!Objects.equals(existingCategory.getDescription(), categorie.getDescription())) {
                changes.add(String.format("- Mô tả:%n  + Cũ: '%s'%n  + Mới: '%s'",
                        existingCategory.getDescription() != null ? existingCategory.getDescription() : "Không có",
                        categorie.getDescription() != null ? categorie.getDescription() : "Không có"));
                existingCategory.setDescription(categorie.getDescription());
            }

            // If there are changes, save and create detailed log
            if (!changes.isEmpty()) {
                Categorie updatedCategory = dao.save(existingCategory);
                evictCategoryCaches();

                String changeLog = AuditLogBuilder.format(
                        "Cập nhật danh mục #" + id + ": " + updatedCategory.getName(),
                        "Danh mục sản phẩm",
                        "Chỉnh sửa",
                        "#" + id + " — " + updatedCategory.getName(),
                        null,
                        changes);

                // Log the admin action
                adminLogService.logAdminAction(
                        authentication.getName(),
                        request,
                        changeLog,
                        MODULE_PREFIX);

                // Return success response with details
                Map<String, Object> response = new HashMap<>();
                response.put("category", updatedCategory);
                response.put("changes", changes);
                response.put("updateTime", updateTime);
                response.put("updatedBy", authentication.getName());

                return ResponseEntity.ok(response);
            } else {
                String message = String.format("Không có thay đổi nào được thực hiện cho danh mục #%d", id);
                adminLogService.logAdminAction(authentication.getName(), request, message, MODULE_PREFIX);
                return new ResponseEntity<>(message, HttpStatus.OK);
            }

        } catch (Exception e) {
            String errorMessage = String.format("Lỗi khi cập nhật danh mục #%d: %s", id, e.getMessage());
            adminLogService.logAdminAction(authentication.getName(), request, "LỖI: " + errorMessage, MODULE_PREFIX);
            return new ResponseEntity<>(errorMessage, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteCategory(@PathVariable("id") Integer id,
            Authentication authentication,
            HttpServletRequest request) {
        try {
            // 🔥 Kiểm tra xem danh mục có tồn tại không
            Optional<Categorie> categoryToDelete = dao.findById(id);
            if (categoryToDelete.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("Danh mục không tồn tại!");
            }

            Categorie cat = categoryToDelete.get();
            if (cat.getDeletedAt() != null) {
                return ResponseEntity.badRequest().body("Danh mục đã nằm trong Thùng rác!");
            }

            String categoryName = cat.getName();
            cat.setPreviousStatus(String.valueOf(Boolean.TRUE.equals(cat.getIsActive())));
            cat.setIsActive(false);
            cat.setDeletedAt(java.time.LocalDateTime.now());
            cat.setDeletedBy(authentication.getName());
            dao.save(cat);
            evictCategoryCaches();

            String logMessage = AuditLogBuilder.format(
                    "Xóa danh mục #" + id + " (" + categoryName + ") vào Thùng rác",
                    "Danh mục sản phẩm",
                    "Xóa vào Thùng rác",
                    "#" + id + " — " + categoryName,
                    null,
                    null);

            adminLogService.logAdminAction(
                    authentication.getName(),
                    request,
                    logMessage,
                    MODULE_PREFIX);

            boolean isAdmin = authentication != null && authentication.getAuthorities().stream()
                    .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
            return ResponseEntity.ok(isAdmin
                    ? String.format("Đã chuyển danh mục '%s' vào Thùng rác (có thể khôi phục)!", categoryName)
                    : String.format("Xóa danh mục '%s' thành công!", categoryName));

        } catch (DataIntegrityViolationException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body("Không thể xóa danh mục do dữ liệu tham chiếu!");
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Lỗi không xác định khi xóa danh mục!");
        }
    }

}
