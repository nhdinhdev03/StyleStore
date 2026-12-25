package com.shopethethao.modules.size;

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
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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
@RequestMapping("/api/size")
public class SizeAPI {

    @Autowired
    private SizeDAO sizeDAO;

    @Autowired
    private AdminLogService adminLogService;

    @GetMapping("/get/all")
    public ResponseEntity<List<Size>> findAll() {
        List<Size> sizes = sizeDAO.findByDeletedAtIsNull(Sort.by(Sort.Order.asc("sortOrder"), Sort.Order.asc("id")));
        return ResponseEntity.ok(sizes);
    }

    @GetMapping
    public ResponseEntity<?> findAll(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit,
            @RequestParam(value = "search", required = false) String search) {
        try {
            int pageNum = pageNo.orElse(1);
            if (pageNum < 1) {
                return new ResponseEntity<>("Page not found", HttpStatus.BAD_REQUEST);
            }
            int pageSize = Math.min(Math.max(limit.orElse(10), 1), 100);

            Sort sort = Sort.by(Sort.Order.asc("sortOrder"), Sort.Order.asc("id"));
            Pageable pageable = PageRequest.of(pageNum - 1, pageSize, sort);
            Page<Size> page;

            if (search != null && !search.trim().isEmpty()) {
                String kw = search.trim();
                List<Size> filtered = sizeDAO.findByDeletedAtIsNull(sort).stream()
                        .filter(s -> VietnameseSearchUtil.matchesAny(
                                kw,
                                s.getId() != null ? String.valueOf(s.getId()) : null,
                                s.getName()))
                        .toList();
                page = VietnameseSearchUtil.toPage(filtered, pageable);
            } else {
                page = sizeDAO.findByDeletedAtIsNull(pageable);
            }

            ResponseDTO<Size> responseDTO = new ResponseDTO<>();
            responseDTO.setData(page.getContent());
            responseDTO.setTotalItems(page.getTotalElements());
            responseDTO.setTotalPages(page.getTotalPages());

            return ResponseEntity.ok(responseDTO);
        } catch (Exception e) {
            return new ResponseEntity<>("Server error, please try again later!", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @PostMapping
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<?> addSize(
            @RequestBody Size size,
            Authentication authentication,
            HttpServletRequest request) {
        try {
            size.setId(null);
            size.setDeletedAt(null);
            size.setDeletedBy(null);
            size.setPreviousStatus(null);
            if (size.getName() == null || size.getName().trim().isEmpty()) {
                String errorMessage = "Tên size không được để trống!";
                adminLogService.logAdminAction(authentication.getName(), request, "THÊM THẤT BẠI: " + errorMessage, "SIZE");
                return new ResponseEntity<>(errorMessage, HttpStatus.BAD_REQUEST);
            }

            size.setName(size.getName().trim());
            if (size.getSortOrder() == null) {
                size.setSortOrder(0);
            }

            Optional<Size> existingSize = sizeDAO.findByNameIgnoreCase(size.getName());
            if (existingSize.isPresent()) {
                String errorMessage = String.format("Size '%s' đã tồn tại!", size.getName());
                adminLogService.logAdminAction(authentication.getName(), request, "THÊM THẤT BẠI: " + errorMessage, "SIZE");
                return new ResponseEntity<>(errorMessage, HttpStatus.CONFLICT);
            }

            Size savedSize = sizeDAO.save(size);

            String logMessage = AuditLogBuilder.format(
                    "Thêm kích cỡ mới #" + savedSize.getId() + ": " + savedSize.getName(),
                    "Kích cỡ",
                    "Thêm mới",
                    "#" + savedSize.getId() + " — " + savedSize.getName(),
                    List.of(AuditLogBuilder.kv("Thứ tự sắp xếp", savedSize.getSortOrder())),
                    null);

            adminLogService.logAdminAction(authentication.getName(), request, logMessage, "SIZE");

            Map<String, Object> response = new HashMap<>();
            response.put("size", savedSize);
            response.put("message", String.format("ADMIN: %s đã tạo size mới thành công!", authentication.getName()));
            response.put("createdBy", authentication.getName());
            response.put("createdAt", LocalDateTime.now());

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            String errorMessage = "Không thể thêm size: " + e.getMessage();
            adminLogService.logAdminAction(authentication.getName(), request, "LỖI: " + errorMessage, "SIZE");
            return new ResponseEntity<>(errorMessage, HttpStatus.BAD_REQUEST);
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateSize(
            @PathVariable("id") Integer id,
            @RequestBody Size size,
            Authentication authentication,
            HttpServletRequest request) {
        try {
            Optional<Size> optionalSize = sizeDAO.findById(id);
            if (optionalSize.isEmpty()) {
                String errorMessage = String.format("Size #%d không tồn tại!", id);
                adminLogService.logAdminAction(authentication.getName(), request, "CẬP NHẬT THẤT BẠI: " + errorMessage, "SIZE");
                return new ResponseEntity<>(errorMessage, HttpStatus.NOT_FOUND);
            }

            if (size.getName() == null || size.getName().trim().isEmpty()) {
                return new ResponseEntity<>("Tên size không được để trống!", HttpStatus.BAD_REQUEST);
            }
            size.setName(size.getName().trim());

            Optional<Size> duplicateSize = sizeDAO.findByNameIgnoreCase(size.getName());
            if (duplicateSize.isPresent() && !duplicateSize.get().getId().equals(id)) {
                String errorMessage = String.format("Size '%s' đã tồn tại!", size.getName());
                adminLogService.logAdminAction(authentication.getName(), request, "CẬP NHẬT THẤT BẠI: " + errorMessage, "SIZE");
                return new ResponseEntity<>(errorMessage, HttpStatus.CONFLICT);
            }

            Size existingSize = optionalSize.get();
            List<String> changes = new ArrayList<>();
            LocalDateTime updateTime = LocalDateTime.now();

            if (!existingSize.getName().equals(size.getName())) {
                changes.add(String.format("- Tên size:%n  + Cũ: '%s'%n  + Mới: '%s'",
                        existingSize.getName(), size.getName()));
                existingSize.setName(size.getName());
            }

            Integer nextOrder = size.getSortOrder() != null ? size.getSortOrder() : existingSize.getSortOrder();
            if (!Objects.equals(existingSize.getSortOrder(), nextOrder)) {
                changes.add(String.format("- Thứ tự hiển thị: %d -> %d",
                        existingSize.getSortOrder() != null ? existingSize.getSortOrder() : 0, nextOrder));
                existingSize.setSortOrder(nextOrder);
            }

            if (!changes.isEmpty()) {
                Size updatedSize = sizeDAO.save(existingSize);
                String changeLog = AuditLogBuilder.format(
                        "Cập nhật kích cỡ #" + id + ": " + updatedSize.getName(),
                        "Kích cỡ",
                        "Chỉnh sửa",
                        "#" + id + " — " + updatedSize.getName(),
                        null,
                        changes);

                adminLogService.logAdminAction(authentication.getName(), request, changeLog, "SIZE");

                Map<String, Object> response = new HashMap<>();
                response.put("size", updatedSize);
                response.put("changes", changes);
                response.put("updateTime", updateTime);
                response.put("updatedBy", authentication.getName());

                return ResponseEntity.ok(response);
            } else {
                String message = String.format("Không có thay đổi nào được thực hiện cho size #%d", id);
                return new ResponseEntity<>(message, HttpStatus.OK);
            }
        } catch (Exception e) {
            String errorMessage = String.format("Lỗi khi cập nhật size #%d: %s", id, e.getMessage());
            adminLogService.logAdminAction(authentication.getName(), request, "LỖI: " + errorMessage, "SIZE");
            return new ResponseEntity<>(errorMessage, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteSize(
            @PathVariable("id") Integer id,
            Authentication authentication,
            HttpServletRequest request) {
        try {
            Optional<Size> sizeToDelete = sizeDAO.findById(id);
            if (sizeToDelete.isEmpty()) {
                return new ResponseEntity<>(String.format("Size #%d không tồn tại!", id), HttpStatus.NOT_FOUND);
            }

            Size size = sizeToDelete.get();
            if (size.getDeletedAt() != null) {
                return new ResponseEntity<>("Kích thước đã nằm trong Thùng rác!", HttpStatus.BAD_REQUEST);
            }

            LocalDateTime now = LocalDateTime.now();
            size.setDeletedAt(now);
            size.setDeletedBy(authentication.getName());
            sizeDAO.save(size);

            String logMessage = AuditLogBuilder.format(
                    "Xóa kích cỡ #" + id + " (" + size.getName() + ") vào Thùng rác",
                    "Kích cỡ",
                    "Xóa vào Thùng rác",
                    "#" + id + " — " + size.getName(),
                    null,
                    null);
            adminLogService.logAdminAction(authentication.getName(), request, logMessage, "SIZE");

            boolean isAdmin = authentication != null && authentication.getAuthorities().stream()
                    .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
            Map<String, Object> response = new HashMap<>();
            response.put("message", isAdmin
                    ? String.format("Đã chuyển size '%s' vào Thùng rác (có thể khôi phục)!", size.getName())
                    : String.format("Xóa size '%s' thành công!", size.getName()));
            response.put("deletedBy", authentication.getName());
            response.put("deletedAt", now);
            response.put("sizeInfo", size);

            return ResponseEntity.ok(response);
        } catch (DataIntegrityViolationException e) {
            return new ResponseEntity<>("Không thể xóa kích thước này vì đang được sử dụng bởi biến thể sản phẩm!", HttpStatus.CONFLICT);
        } catch (Exception e) {
            return new ResponseEntity<>("Lỗi khi xóa size: " + e.getMessage(), HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}
