package com.shopethethao.modules.suppliers;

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
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.dto.ResponseDTO;
import com.shopethethao.service.AdminLogService;
import com.shopethethao.utils.AuditLogBuilder;
import com.shopethethao.utils.VietnameseSearchUtil;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/suppliers")
public class SupplierAPI {

    private static final Logger logger = LoggerFactory.getLogger(SupplierAPI.class);

    @Autowired
    private SupplierDAO supplierDao;

    @Autowired
    private AdminLogService adminLogService;

    // Fetch all suppliers without pagination
    @GetMapping("/get/all")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<List<Supplier>> findAll() {
        List<Supplier> suppliers = supplierDao.findByDeletedAtIsNull();
        return ResponseEntity.ok(suppliers);
    }

    // Fetch suppliers with pagination and search
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<?> findAll(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit,
            @RequestParam("search") Optional<String> search) {
        try {
            int pageNum = pageNo.orElse(1);
            if (pageNum < 1) {
                return new ResponseEntity<>("Trang không hợp lệ", HttpStatus.BAD_REQUEST);
            }
            int pageSize = Math.min(Math.max(limit.orElse(10), 1), 100);

            Sort sort = Sort.by(Sort.Order.desc("id"));
            Pageable pageable = PageRequest.of(pageNum - 1, pageSize, sort);
            
            Page<Supplier> page;
            if (search.isPresent() && !search.get().trim().isEmpty()) {
                String kw = search.get().trim();
                List<Supplier> filtered = supplierDao.findByDeletedAtIsNull(sort).stream()
                        .filter(s -> VietnameseSearchUtil.matchesAny(
                                kw,
                                s.getId() != null ? String.valueOf(s.getId()) : null,
                                s.getName(),
                                s.getPhoneNumber(),
                                s.getEmail(),
                                s.getAddress()))
                        .toList();
                page = VietnameseSearchUtil.toPage(filtered, pageable);
            } else {
                page = supplierDao.findByDeletedAtIsNull(pageable);
            }

            ResponseDTO<Supplier> responseDTO = new ResponseDTO<>();
            responseDTO.setData(page.getContent());
            responseDTO.setTotalItems(page.getTotalElements());
            responseDTO.setTotalPages(page.getTotalPages());

            return ResponseEntity.ok(responseDTO);
        } catch (Exception e) {
            logger.error("Error fetching suppliers", e);
            return new ResponseEntity<>("Lỗi server, vui lòng thử lại sau!", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    // Add a new supplier
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<?> createSupplier(@RequestBody Supplier supplier, 
            Authentication authentication,
            HttpServletRequest request) {
        try {
            // Validate required fields
            if (supplier.getName() == null || supplier.getName().trim().isEmpty()) {
                String errorMessage = "Tên nhà cung cấp không được để trống!";
                adminLogService.logAdminAction(
                    authentication.getName(), 
                    request, 
                    "THÊM THẤT BẠI: " + errorMessage,
                    "SUPPLIER");
                return new ResponseEntity<>(errorMessage, HttpStatus.BAD_REQUEST);
            }
            if (supplier.getPhoneNumber() == null || supplier.getPhoneNumber().trim().isEmpty()) {
                return new ResponseEntity<>("Số điện thoại nhà cung cấp không được để trống!", HttpStatus.BAD_REQUEST);
            }
            supplier.setName(supplier.getName().trim());
            supplier.setPhoneNumber(supplier.getPhoneNumber().trim().replaceAll("\\s+", ""));
            if (supplier.getPhoneNumber().length() > 15) {
                return new ResponseEntity<>("Số điện thoại không được vượt quá 15 ký tự!", HttpStatus.BAD_REQUEST);
            }
            if (supplier.getEmail() != null) supplier.setEmail(supplier.getEmail().trim());
            if (supplier.getAddress() != null) supplier.setAddress(supplier.getAddress().trim());

            if (supplierDao.existsByNameIgnoreCase(supplier.getName())) {
                return new ResponseEntity<>("Nhà cung cấp '" + supplier.getName() + "' đã tồn tại!", HttpStatus.CONFLICT);
            }

            // VULN-H05/H11 FIX: Construct fresh entity (id=null, deletedAt=null, deletedBy=null) to prevent STAFF merge/soft-delete bypass
            Supplier freshSupplier = new Supplier();
            freshSupplier.setName(supplier.getName());
            freshSupplier.setPhoneNumber(supplier.getPhoneNumber());
            freshSupplier.setEmail(supplier.getEmail());
            freshSupplier.setAddress(supplier.getAddress());
            freshSupplier.setDeletedAt(null);
            freshSupplier.setDeletedBy(null);
            freshSupplier.setPreviousStatus(null);

            Supplier savedSupplier = supplierDao.save(freshSupplier);
            
            String logMessage = AuditLogBuilder.format(
                    "Thêm nhà cung cấp mới #" + savedSupplier.getId() + ": " + savedSupplier.getName(),
                    "Nhà cung cấp",
                    "Thêm mới",
                    "#" + savedSupplier.getId() + " — " + savedSupplier.getName(),
                    List.of(
                            AuditLogBuilder.kv("SĐT", savedSupplier.getPhoneNumber()),
                            AuditLogBuilder.kv("Email", savedSupplier.getEmail() != null ? savedSupplier.getEmail() : "Không có"),
                            AuditLogBuilder.kv("Địa chỉ", savedSupplier.getAddress() != null ? savedSupplier.getAddress() : "Không có")),
                    null);

            adminLogService.logAdminAction(
                authentication.getName(),
                request,
                logMessage,
                "SUPPLIER");
            
            Map<String, Object> response = new HashMap<>();
            response.put("supplier", savedSupplier);
            response.put("message", "Thêm nhà cung cấp thành công");
            response.put("createdBy", authentication.getName());
            response.put("createdAt", LocalDateTime.now());
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Failed to create supplier", e);
            return new ResponseEntity<>("Không thể tạo nhà cung cấp lúc này.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    // Update an existing supplier
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<?> updateSupplier(
            @PathVariable("id") Integer id,
            @RequestBody Supplier supplier, 
            Authentication authentication,
            HttpServletRequest request) {
        try {
            Optional<Supplier> optionalSupplier = supplierDao.findById(id);
            if (optionalSupplier.isEmpty() || optionalSupplier.get().getDeletedAt() != null) {
                String errorMessage = String.format("Nhà cung cấp #%d không tồn tại hoặc đã bị xóa!", id);
                adminLogService.logAdminAction(
                    authentication.getName(), 
                    request, 
                    "CẬP NHẬT THẤT BẠI: " + errorMessage,
                    "SUPPLIER");
                return new ResponseEntity<>(errorMessage, HttpStatus.NOT_FOUND);
            }

            if (supplier.getName() == null || supplier.getName().trim().isEmpty()) {
                return new ResponseEntity<>("Tên nhà cung cấp không được để trống!", HttpStatus.BAD_REQUEST);
            }
            if (supplier.getPhoneNumber() == null || supplier.getPhoneNumber().trim().isEmpty()) {
                return new ResponseEntity<>("Số điện thoại không được để trống!", HttpStatus.BAD_REQUEST);
            }
            supplier.setName(supplier.getName().trim());
            supplier.setPhoneNumber(supplier.getPhoneNumber().trim().replaceAll("\\s+", ""));
            if (supplier.getPhoneNumber().length() > 15) {
                return new ResponseEntity<>("Số điện thoại không được vượt quá 15 ký tự!", HttpStatus.BAD_REQUEST);
            }
            if (supplier.getEmail() != null) supplier.setEmail(supplier.getEmail().trim());
            if (supplier.getAddress() != null) supplier.setAddress(supplier.getAddress().trim());

            if (supplierDao.existsByNameIgnoreCaseAndIdNot(supplier.getName(), id)) {
                return new ResponseEntity<>("Nhà cung cấp '" + supplier.getName() + "' đã tồn tại!", HttpStatus.CONFLICT);
            }

            Supplier existingSupplier = optionalSupplier.get();
            List<String> changes = new ArrayList<>();

            // Track changes with detailed formatting
            if (!Objects.equals(existingSupplier.getName(), supplier.getName())) {
                changes.add(String.format("- Tên nhà cung cấp:%n  + Cũ: '%s'%n  + Mới: '%s'",
                    existingSupplier.getName(), supplier.getName()));
                existingSupplier.setName(supplier.getName());
            }

            if (!Objects.equals(existingSupplier.getPhoneNumber(), supplier.getPhoneNumber())) {
                changes.add(String.format("- Số điện thoại:%n  + Cũ: '%s'%n  + Mới: '%s'",
                    existingSupplier.getPhoneNumber(), supplier.getPhoneNumber()));
                existingSupplier.setPhoneNumber(supplier.getPhoneNumber());
            }

            if (!Objects.equals(existingSupplier.getEmail(), supplier.getEmail())) {
                changes.add(String.format("- Email:%n  + Cũ: '%s'%n  + Mới: '%s'",
                    existingSupplier.getEmail() != null ? existingSupplier.getEmail() : "Không có",
                    supplier.getEmail() != null ? supplier.getEmail() : "Không có"));
                existingSupplier.setEmail(supplier.getEmail());
            }

            if (!Objects.equals(existingSupplier.getAddress(), supplier.getAddress())) {
                changes.add(String.format("- Địa chỉ:%n  + Cũ: '%s'%n  + Mới: '%s'",
                    existingSupplier.getAddress() != null ? existingSupplier.getAddress() : "Không có",
                    supplier.getAddress() != null ? supplier.getAddress() : "Không có"));
                existingSupplier.setAddress(supplier.getAddress());
            }

            if (!changes.isEmpty()) {
                Supplier updatedSupplier = supplierDao.save(existingSupplier);

                String changeLog = AuditLogBuilder.format(
                        "Cập nhật nhà cung cấp #" + id + ": " + updatedSupplier.getName(),
                        "Nhà cung cấp",
                        "Chỉnh sửa",
                        "#" + id + " — " + updatedSupplier.getName(),
                        null,
                        changes);

                adminLogService.logAdminAction(
                    authentication.getName(),
                    request,
                    changeLog,
                    "SUPPLIER");

                Map<String, Object> response = new HashMap<>();
                response.put("supplier", updatedSupplier);
                response.put("changes", changes);
                response.put("updateTime", LocalDateTime.now());
                response.put("updatedBy", authentication.getName());

                return ResponseEntity.ok(response);
            } else {
                return ResponseEntity.ok("Không có thay đổi nào được thực hiện!");
            }
        } catch (Exception e) {
            String errorMessage = String.format("Lỗi khi cập nhật nhà cung cấp #%d: %s", id, e.getMessage());
            adminLogService.logAdminAction(
                authentication.getName(), 
                request, 
                "LỖI: " + errorMessage,
                "SUPPLIER");
            return new ResponseEntity<>(errorMessage, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    // Delete a supplier
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteSupplier(
            @PathVariable("id") Integer id, 
            Authentication authentication,
            HttpServletRequest request) {
        try {
            Optional<Supplier> existingSupplier = supplierDao.findById(id);
            if (existingSupplier.isEmpty()) {
                String errorMessage = String.format("Nhà cung cấp #%d không tồn tại!", id);
                adminLogService.logAdminAction(
                    authentication.getName(), 
                    request, 
                    "XÓA THẤT BẠI: " + errorMessage,
                    "SUPPLIER");
                return new ResponseEntity<>(errorMessage, HttpStatus.NOT_FOUND);
            }

            Supplier supplier = existingSupplier.get();
            if (supplier.getDeletedAt() != null) {
                return new ResponseEntity<>("Nhà cung cấp đã nằm trong Thùng rác!", HttpStatus.BAD_REQUEST);
            }

            LocalDateTime now = LocalDateTime.now();
            supplier.setDeletedAt(now);
            supplier.setDeletedBy(authentication.getName());
            supplierDao.save(supplier);

            String logMessage = AuditLogBuilder.format(
                    "Xóa nhà cung cấp #" + id + " (" + supplier.getName() + ") vào Thùng rác",
                    "Nhà cung cấp",
                    "Xóa vào Thùng rác",
                    "#" + id + " — " + supplier.getName(),
                    List.of(
                            AuditLogBuilder.kv("SĐT", supplier.getPhoneNumber()),
                            AuditLogBuilder.kv("Email", supplier.getEmail() != null ? supplier.getEmail() : "Không có")),
                    null);

            adminLogService.logAdminAction(
                authentication.getName(),
                request,
                logMessage,
                "SUPPLIER");

            boolean isAdmin = authentication != null && authentication.getAuthorities().stream()
                    .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
            Map<String, Object> response = new HashMap<>();
            response.put("message", isAdmin
                    ? "Đã chuyển nhà cung cấp vào Thùng rác (có thể khôi phục)"
                    : "Xóa nhà cung cấp thành công");
            response.put("deletedBy", authentication.getName());
            response.put("deletedAt", now);
            response.put("supplierInfo", supplier);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            String errorMessage = String.format("Lỗi khi xóa nhà cung cấp #%d: %s", id, e.getMessage());
            adminLogService.logAdminAction(
                authentication.getName(), 
                request, 
                "LỖI: " + errorMessage,
                "SUPPLIER");
            return new ResponseEntity<>(errorMessage, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

}
