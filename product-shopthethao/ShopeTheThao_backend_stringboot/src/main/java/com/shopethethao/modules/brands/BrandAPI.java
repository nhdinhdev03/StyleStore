package com.shopethethao.modules.brands;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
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

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/brands")
public class BrandAPI {

    private static final Logger logger = LoggerFactory.getLogger(BrandAPI.class);

    @Autowired
    private BrandDAO brandsDAO;

    @Autowired
    private AdminLogService adminLogService;

    @Autowired(required = false)
    private StorefrontCacheService storefrontCacheService;

    @Autowired(required = false)
    private CatalogCacheService catalogCacheService;

    private void evictBrandCaches() {
        if (storefrontCacheService != null) {
            storefrontCacheService.evictBrands();
        }
        if (catalogCacheService != null) {
            catalogCacheService.evict();
        }
    }

    // Fetch all brands without pagination
    @GetMapping("/get/all")
    public ResponseEntity<?> findAll(
            @RequestHeader(value = HttpHeaders.ACCEPT_ENCODING, required = false) String acceptEncoding,
            @RequestHeader(value = HttpHeaders.IF_NONE_MATCH, required = false) String ifNoneMatch) {
        if (storefrontCacheService != null) {
            StorefrontCacheService.CachedHttpPayload payload = storefrontCacheService.getOrLoadJson(
                    StorefrontCacheService.KEY_BRANDS_ALL,
                    120_000L,
                    () -> brandsDAO.findByDeletedAtIsNull());
            return StorefrontCacheService.buildResponse(payload, acceptEncoding, ifNoneMatch);
        }
        List<Brand> brands = brandsDAO.findByDeletedAtIsNull();
        return ResponseEntity.ok(brands);
    }

    // Fetch brands with pagination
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

            Page<Brand> page;
            if (search.isPresent() && !search.get().trim().isEmpty()) {
                String kw = search.get().trim();
                List<Brand> filtered = brandsDAO.findByDeletedAtIsNull(sort).stream()
                        .filter(b -> VietnameseSearchUtil.matchesAny(
                                kw,
                                b.getId() != null ? String.valueOf(b.getId()) : null,
                                b.getName(),
                                b.getPhoneNumber(),
                                b.getEmail(),
                                b.getAddress()))
                        .toList();
                page = VietnameseSearchUtil.toPage(filtered, pageable);
            } else {
                page = brandsDAO.findByDeletedAtIsNull(pageable);
            }

            ResponseDTO<Brand> responseDTO = new ResponseDTO<>();
            responseDTO.setData(page.getContent());
            responseDTO.setTotalItems(page.getTotalElements());
            responseDTO.setTotalPages(page.getTotalPages());

            return ResponseEntity.ok(responseDTO);
        } catch (Exception e) {
            logger.error("Error fetching brands", e);
            return new ResponseEntity<>("Lỗi server, vui lòng thử lại sau!", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    // Create a new brand
    @PostMapping
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<?> createBrand(@RequestBody Brand brand,
            Authentication authentication,
            HttpServletRequest request) {
        try {
            brand.setId(null);
            brand.setDeletedAt(null);
            brand.setDeletedBy(null);
            brand.setPreviousStatus(null);
            // Validate required fields
            if (brand.getName() == null || brand.getName().trim().isEmpty()) {
                String errorMessage = "Tên thương hiệu không được để trống!";
                adminLogService.logAdminAction(
                        authentication.getName(),
                        request,
                        "THÊM THẤT BẠI: " + errorMessage,
                        "BRAND");
                return new ResponseEntity<>(errorMessage, HttpStatus.BAD_REQUEST);
            }
            if (brand.getPhoneNumber() == null || brand.getPhoneNumber().trim().isEmpty()) {
                return new ResponseEntity<>("Số điện thoại thương hiệu không được để trống!", HttpStatus.BAD_REQUEST);
            }
            brand.setName(brand.getName().trim());
            brand.setPhoneNumber(brand.getPhoneNumber().trim().replaceAll("\\s+", ""));
            if (brand.getPhoneNumber().length() > 15) {
                return new ResponseEntity<>("Số điện thoại không được vượt quá 15 ký tự!", HttpStatus.BAD_REQUEST);
            }
            if (brand.getEmail() != null)
                brand.setEmail(brand.getEmail().trim());
            if (brand.getAddress() != null)
                brand.setAddress(brand.getAddress().trim());

            if (brandsDAO.existsByNameIgnoreCase(brand.getName())) {
                return new ResponseEntity<>("Thương hiệu '" + brand.getName() + "' đã tồn tại!", HttpStatus.CONFLICT);
            }

            Brand savedBrand = brandsDAO.save(brand);
            evictBrandCaches();

            String logMessage = AuditLogBuilder.format(
                    "Thêm thương hiệu mới #" + savedBrand.getId() + ": " + savedBrand.getName(),
                    "Thương hiệu",
                    "Thêm mới",
                    "#" + savedBrand.getId() + " — " + savedBrand.getName(),
                    List.of(
                            AuditLogBuilder.kv("SĐT", savedBrand.getPhoneNumber()),
                            AuditLogBuilder.kv("Email", savedBrand.getEmail() != null ? savedBrand.getEmail() : "Không có"),
                            AuditLogBuilder.kv("Địa chỉ", savedBrand.getAddress() != null ? savedBrand.getAddress() : "Không có")),
                    null);

            adminLogService.logAdminAction(
                    authentication.getName(),
                    request,
                    logMessage,
                    "BRAND");

            Map<String, Object> response = new HashMap<>();
            response.put("brand", savedBrand);
            response.put("message", "Thêm thương hiệu thành công");
            response.put("createdBy", authentication.getName());
            response.put("createdAt", LocalDateTime.now());

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            String errorMessage = "Không thể tạo thương hiệu: " + e.getMessage();
            adminLogService.logAdminAction(
                    authentication.getName(),
                    request,
                    "LỖI: " + errorMessage,
                    "BRAND");
            return new ResponseEntity<>(errorMessage, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    // Update an existing brand
    @PutMapping("/{id}")
    public ResponseEntity<?> updateBrand(
            @PathVariable Integer id,
            @RequestBody Brand brand,
            Authentication authentication,
            HttpServletRequest request) {
        try {
            Optional<Brand> optionalBrand = brandsDAO.findById(id);
            if (optionalBrand.isEmpty()) {
                String errorMessage = String.format("Thương hiệu #%d không tồn tại!", id);
                adminLogService.logAdminAction(
                        authentication.getName(),
                        request,
                        "CẬP NHẬT THẤT BẠI: " + errorMessage,
                        "BRAND");
                return new ResponseEntity<>(errorMessage, HttpStatus.NOT_FOUND);
            }

            if (brand.getName() == null || brand.getName().trim().isEmpty()) {
                return new ResponseEntity<>("Tên thương hiệu không được để trống!", HttpStatus.BAD_REQUEST);
            }
            if (brand.getPhoneNumber() == null || brand.getPhoneNumber().trim().isEmpty()) {
                return new ResponseEntity<>("Số điện thoại không được để trống!", HttpStatus.BAD_REQUEST);
            }
            brand.setName(brand.getName().trim());
            brand.setPhoneNumber(brand.getPhoneNumber().trim().replaceAll("\\s+", ""));
            if (brand.getPhoneNumber().length() > 15) {
                return new ResponseEntity<>("Số điện thoại không được vượt quá 15 ký tự!", HttpStatus.BAD_REQUEST);
            }
            if (brand.getEmail() != null)
                brand.setEmail(brand.getEmail().trim());
            if (brand.getAddress() != null)
                brand.setAddress(brand.getAddress().trim());

            if (brandsDAO.existsByNameIgnoreCaseAndIdNot(brand.getName(), id)) {
                return new ResponseEntity<>("Thương hiệu '" + brand.getName() + "' đã tồn tại!", HttpStatus.CONFLICT);
            }

            Brand existingBrand = optionalBrand.get();
            List<String> changes = trackChanges(existingBrand, brand);

            if (!changes.isEmpty()) {
                Brand updatedBrand = brandsDAO.save(existingBrand);
                evictBrandCaches();

                String changeLog = AuditLogBuilder.format(
                        "Cập nhật thương hiệu #" + id + ": " + updatedBrand.getName(),
                        "Thương hiệu",
                        "Chỉnh sửa",
                        "#" + id + " — " + updatedBrand.getName(),
                        null,
                        changes);

                adminLogService.logAdminAction(
                        authentication.getName(),
                        request,
                        changeLog,
                        "BRAND");

                Map<String, Object> response = new HashMap<>();
                response.put("brand", updatedBrand);
                response.put("changes", changes);
                response.put("updateTime", LocalDateTime.now());
                response.put("updatedBy", authentication.getName());

                return ResponseEntity.ok(response);
            } else {
                return ResponseEntity.ok("Không có thay đổi nào được thực hiện!");
            }
        } catch (Exception e) {
            String errorMessage = String.format("Lỗi khi cập nhật thương hiệu #%d: %s", id, e.getMessage());
            adminLogService.logAdminAction(
                    authentication.getName(),
                    request,
                    "LỖI: " + errorMessage,
                    "BRAND");
            return new ResponseEntity<>(errorMessage, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    // Delete a brand
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteBrand(
            @PathVariable Integer id,
            Authentication authentication,
            HttpServletRequest request) {
        try {
            Optional<Brand> existingBrand = brandsDAO.findById(id);
            if (existingBrand.isEmpty()) {
                String errorMessage = String.format("Thương hiệu #%d không tồn tại!", id);
                adminLogService.logAdminAction(
                        authentication.getName(),
                        request,
                        "XÓA THẤT BẠI: " + errorMessage,
                        "BRAND");
                return new ResponseEntity<>(errorMessage, HttpStatus.NOT_FOUND);
            }

            Brand brand = existingBrand.get();
            if (brand.getDeletedAt() != null) {
                return new ResponseEntity<>("Thương hiệu đã nằm trong Thùng rác!", HttpStatus.BAD_REQUEST);
            }

            LocalDateTime now = LocalDateTime.now();
            brand.setDeletedAt(now);
            brand.setDeletedBy(authentication.getName());
            brandsDAO.save(brand);
            evictBrandCaches();

            String logMessage = AuditLogBuilder.format(
                    "Chuyển thương hiệu #" + id + " (" + brand.getName() + ") vào Thùng rác",
                    "Thương hiệu",
                    "Xóa vào Thùng rác",
                    "#" + id + " — " + brand.getName(),
                    List.of(
                            AuditLogBuilder.kv("SĐT", brand.getPhoneNumber()),
                            AuditLogBuilder.kv("Email", brand.getEmail() != null ? brand.getEmail() : "Không có")),
                    null);

            adminLogService.logAdminAction(
                    authentication.getName(),
                    request,
                    logMessage,
                    "BRAND");

            boolean isAdmin = authentication != null && authentication.getAuthorities().stream()
                    .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
            Map<String, Object> response = new HashMap<>();
            response.put("message", isAdmin
                    ? "Đã chuyển thương hiệu vào Thùng rác (có thể khôi phục)"
                    : "Xóa thương hiệu thành công");
            response.put("deletedBy", authentication.getName());
            response.put("deletedAt", now);
            response.put("brandInfo", brand);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            String errorMessage = String.format("Lỗi khi xóa thương hiệu #%d: %s", id, e.getMessage());
            adminLogService.logAdminAction(
                    authentication.getName(),
                    request,
                    "LỖI: " + errorMessage,
                    "BRAND");
            return new ResponseEntity<>(errorMessage, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    private List<String> trackChanges(Brand existingBrand, Brand newBrand) {
        List<String> changes = new ArrayList<>();

        if (!Objects.equals(existingBrand.getName(), newBrand.getName())) {
            changes.add(String.format("- Tên thương hiệu:%n  + Cũ: '%s'%n  + Mới: '%s'",
                    existingBrand.getName(), newBrand.getName()));
            existingBrand.setName(newBrand.getName());
        }

        if (!Objects.equals(existingBrand.getPhoneNumber(), newBrand.getPhoneNumber())) {
            changes.add(String.format("- Số điện thoại:%n  + Cũ: '%s'%n  + Mới: '%s'",
                    existingBrand.getPhoneNumber(), newBrand.getPhoneNumber()));
            existingBrand.setPhoneNumber(newBrand.getPhoneNumber());
        }

        if (!Objects.equals(existingBrand.getEmail(), newBrand.getEmail())) {
            changes.add(String.format("- Email:%n  + Cũ: '%s'%n  + Mới: '%s'",
                    existingBrand.getEmail() != null ? existingBrand.getEmail() : "Không có",
                    newBrand.getEmail() != null ? newBrand.getEmail() : "Không có"));
            existingBrand.setEmail(newBrand.getEmail());
        }

        if (!Objects.equals(existingBrand.getAddress(), newBrand.getAddress())) {
            changes.add(String.format("- Địa chỉ:%n  + Cũ: '%s'%n  + Mới: '%s'",
                    existingBrand.getAddress() != null ? existingBrand.getAddress() : "Không có",
                    newBrand.getAddress() != null ? newBrand.getAddress() : "Không có"));
            existingBrand.setAddress(newBrand.getAddress());
        }

        return changes;
    }
}
