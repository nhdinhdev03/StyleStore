package com.shopethethao.modules.role;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.ExceptionHandler;

import com.shopethethao.dto.ResponseDTO;
import com.shopethethao.dto.RoleValidationException;

import jakarta.servlet.http.HttpServletRequest;

import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.service.UserHistoryService;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

@RestController
@RequestMapping("/api/role")
public class RoleAPI {

    @Autowired
    RoleDAO roleDAO;

    @Autowired
    UserHistoryService userHistoryService;

    @ExceptionHandler(RoleValidationException.class)
    public ResponseEntity<String> handleRoleValidationException(RoleValidationException e) {
        return ResponseEntity.badRequest().body(e.getMessage());
    }

    private static final Set<ERole> PROTECTED_CORE_ROLES = Set.of(
            ERole.ADMIN, ERole.MANAGER, ERole.STAFF, ERole.USER);

    @GetMapping("/get/all")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<List<Role>> findAll() {
        List<Role> roles = roleDAO.findByNameNotOrderByIdDesc(ERole.ADMIN);
        return ResponseEntity.ok(roles);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<?> findAll(@RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit) {
        try {
            int pageNum = pageNo.orElse(1);
            if (pageNum < 1) {
                return new ResponseEntity<>("Không tìm thấy trang", HttpStatus.BAD_REQUEST);
            }
            int pageSize = Math.min(Math.max(limit.orElse(10), 1), 100);

            Sort sort = Sort.by(Sort.Order.desc("id"));
            Pageable pageable = PageRequest.of(pageNum - 1, pageSize, sort);
            Page<Role> page = roleDAO.findByNameNot(ERole.ADMIN, pageable);

            ResponseDTO<Role> responseDTO = new ResponseDTO<>();
            responseDTO.setData(page.getContent());
            responseDTO.setTotalItems(page.getTotalElements());
            responseDTO.setTotalPages(page.getTotalPages());

            return ResponseEntity.ok(responseDTO);
        } catch (Exception e) {
            return new ResponseEntity<>("Lỗi máy chủ, vui lòng thử lại sau!", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    private void validateRole(Role role) {
        if (role == null || role.getName() == null || role.getDescription() == null) {
            throw new RoleValidationException("Vai trò và thông tin không được để trống");
        }

        if (!ERole.getAllowedValues().contains(role.getName().name())) {
            throw new RoleValidationException("Vai trò không hợp lệ");
        }

        if (role.getDescription().trim().isEmpty() || role.getDescription().length() > 255) {
            throw new RoleValidationException("Mô tả vai trò không hợp lệ (0-255 ký tự)");
        }
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> post(@RequestBody Role role, HttpServletRequest request) {
        try {
            validateRole(role);

            if (role.getName() == ERole.ADMIN) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body("Quyền tối cao ADMIN được bảo vệ và không thể tạo qua trang quản trị.");
            }

            if (roleDAO.existsByName(role.getName())) {
                throw new RoleValidationException("Vai trò đã tồn tại!");
            }

            // VULN-H08 FIX: Always construct a brand-new entity (id=null) to prevent merge() overwrite of ADMIN role
            Role newRole = new Role();
            newRole.setName(role.getName());
            newRole.setDescription(role.getDescription().trim());
            Role savedRole = roleDAO.save(newRole);

            String userId = getCurrentUserId();
            if (userId != null) {
                String logMessage = String.format("""
                        Tạo vai trò mới - Chi tiết:
                        - Người thực hiện Admin: %s
                        - ID: %d
                        - Tên vai trò: %s
                        - Mô tả: %s
                        - Thời gian tạo: %s""",
                        userId,
                        savedRole.getId(),
                        savedRole.getName(),
                        savedRole.getDescription(),
                        java.time.LocalDateTime.now());
                userHistoryService.logUserAction(userId, UserActionType.CREATE_ROLE, logMessage,
                        request.getRemoteAddr(), request.getHeader("User-Agent"));
            }

            return ResponseEntity.ok(savedRole);
        } catch (RoleValidationException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Lỗi hệ thống, vui lòng thử lại sau!");
        }
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Role role, HttpServletRequest request) {
        try {
            validateRole(role);

            Role existingRole = roleDAO.findById(id)
                    .orElseThrow(() -> new RoleValidationException("Vai trò không tồn tại!"));

            if (existingRole.getName() == ERole.ADMIN || role.getName() == ERole.ADMIN) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body("Quyền tối cao ADMIN được bảo vệ và không thể chỉnh sửa.");
            }

            // Keep Role.name immutable once created so live Accounts_Roles mappings cannot be silently remapped
            if (existingRole.getName() != role.getName()) {
                throw new RoleValidationException("Không thể đổi mã vai trò đã tồn tại; chỉ cho phép cập nhật mô tả.");
            }

            String oldName = existingRole.getName().toString();
            String oldDescription = existingRole.getDescription();

            existingRole.setDescription(role.getDescription().trim());
            Role updatedRole = roleDAO.save(existingRole);

            String userId = getCurrentUserId();
            if (userId != null) {
                String logMessage = String.format("""
                        Cập nhật vai trò - Chi tiết:
                        - Người thực hiện Admin: %s
                        - ID: %d
                        - Tên vai trò: %s -> %s
                        - Mô tả: %s -> %s
                        - Thời gian cập nhật: %s""",
                        userId,
                        id,
                        oldName, updatedRole.getName(),
                        oldDescription, updatedRole.getDescription(),
                        java.time.LocalDateTime.now());

                userHistoryService.logUserAction(userId, UserActionType.UPDATE_ROLE, logMessage,
                        request.getRemoteAddr(), request.getHeader("User-Agent"));
            }

            return ResponseEntity.ok(updatedRole);
        } catch (RoleValidationException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Lỗi hệ thống, vui lòng thử lại sau!");
        }
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> deleteSize(@PathVariable("id") Long id, HttpServletRequest request) {
        try {
            Optional<Role> existingRole = roleDAO.findById(id);
            if (existingRole.isPresent()) {
                Role roleToDelete = existingRole.get();
                if (PROTECTED_CORE_ROLES.contains(roleToDelete.getName())) {
                    return ResponseEntity.status(HttpStatus.FORBIDDEN)
                            .body("Vai trò hệ thống cốt lõi (" + roleToDelete.getName() + ") được bảo vệ và không thể xóa.");
                }
                if (roleToDelete.getAccountRoles() != null && !roleToDelete.getAccountRoles().isEmpty()) {
                    return ResponseEntity.status(HttpStatus.CONFLICT)
                            .body("Không thể xóa vai trò đang được gán cho tài khoản. Vui lòng gỡ phân quyền trước.");
                }
                String userId = getCurrentUserId();
                String logMessage = String.format("""
                        Xóa vai trò - Chi tiết:
                        - Người thực hiện xóa Admin: %s
                        - ID: %d
                        - Tên vai trò: %s
                        - Mô tả: %s
                        - Thời gian xóa: %s""",
                        userId,
                        id,
                        roleToDelete.getName(),
                        roleToDelete.getDescription(),
                        java.time.LocalDateTime.now(),
                        request.getRemoteAddr());

                roleDAO.deleteById(id);

                if (userId != null) {
                    userHistoryService.logUserAction(userId, UserActionType.DELETE_ROLE, logMessage,
                            request.getRemoteAddr(), request.getHeader("User-Agent"));
                }

                return ResponseEntity.ok("Vai trò đã được xóa thành công!");
            } else {
                return new ResponseEntity<>("Không tìm thấy vai trò!", HttpStatus.NOT_FOUND);
            }
        } catch (Exception e) {
            return new ResponseEntity<>("Không thể xóa vai trò!", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    private String getCurrentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.isAuthenticated()) {
            return authentication.getName();
        }
        return null;
    }
}
