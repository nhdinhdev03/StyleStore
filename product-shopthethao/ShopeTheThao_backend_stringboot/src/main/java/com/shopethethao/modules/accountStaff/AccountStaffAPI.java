package com.shopethethao.modules.accountStaff;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Date;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Objects;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.auth.payload.response.MessageResponse;
import com.shopethethao.dto.AccountServiceDTO;
import com.shopethethao.dto.AccountsUserDto;
import com.shopethethao.dto.PAGEAUTHDTO;
import com.shopethethao.dto.UpdateAccountRolesRequest;
import com.shopethethao.modules.account.Account;
import com.shopethethao.utils.VietnameseSearchUtil;
import com.shopethethao.modules.account.AccountAPI;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.lock_reasons.LockReasons;
import com.shopethethao.modules.lock_reasons.LockReasonsDAO;
import com.shopethethao.modules.role.Role;
import com.shopethethao.modules.role.RoleDAO;
import com.shopethethao.modules.role.ERole;
import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.modules.verification.Verifications;
import com.shopethethao.modules.verification.VerificationsDAO;
import com.shopethethao.service.UserHistoryService;
import com.shopethethao.utils.TokenHashUtil;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/accountStaff")
public class AccountStaffAPI {

    private static final Logger logger = LoggerFactory.getLogger(AccountAPI.class);

    public static final List<ERole> STAFF_ROLE_NAMES = List.of(
            ERole.MANAGER,
            ERole.STAFF,
            ERole.SELLER,
            ERole.SUPPLIER,
            ERole.SUPPORT,
            ERole.MARKETING);

    @Autowired
    private AccountDAO accountDao;

    @Autowired
    private AccountServiceDTO accountService;

    @Autowired
    private LockReasonsDAO lockReasonsDAO;

    @Autowired
    private VerificationsDAO verificationDAO;

    @Autowired
    private RoleDAO roleDAO;

    @Autowired
    private PasswordEncoder encoder;

    @Autowired
    private UserHistoryService userHistoryService;

    // ✅ Lấy danh sách tài khoản có phân trang
    @GetMapping
    public ResponseEntity<?> getAllUsers(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit,
            @RequestParam(value = "role", defaultValue = "STAFF") String roleName,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "status", defaultValue = "ALL") String status,
            @RequestParam(value = "sortBy", defaultValue = "DEFAULT") String sortBy) {
        try {
            int page = Math.max(1, pageNo.orElse(1));
            int pageSize = Math.min(Math.max(limit.orElse(10), 1), 100);
            boolean fetchAllStaffRoles = roleName == null || roleName.trim().isEmpty()
                    || "ALL".equalsIgnoreCase(roleName.trim());

            ERole targetRoleEnum = null;
            Role role = null;
            if (!fetchAllStaffRoles) {
                targetRoleEnum = ERole.fromString(roleName);
                if (targetRoleEnum == ERole.ADMIN) {
                    PAGEAUTHDTO<Account> empty = new PAGEAUTHDTO<>();
                    empty.setData(List.of());
                    empty.setTotalItems(0L);
                    empty.setTotalPages(0);
                    empty.setCurrentPage(1);
                    return ResponseEntity.ok(empty);
                }
                role = roleDAO.findByName(targetRoleEnum)
                        .orElseThrow(() -> new RuntimeException("Error: Role " + roleName + " không tìm thấy"));
            }

            String kw = search == null ? "" : search.trim();
            String normStatus = status == null ? "ALL" : status.trim().toUpperCase();
            String normSort = sortBy == null ? "DEFAULT" : sortBy.trim().toUpperCase();
            boolean hasCustomQuery = !kw.isEmpty() || !"ALL".equals(normStatus) || !"DEFAULT".equals(normSort);

            Page<Account> accountPage;
            if (!hasCustomQuery) {
                long totalItems = fetchAllStaffRoles
                        ? accountDao.countDistinctByRoleNamesAndStatusExcludingRole(STAFF_ROLE_NAMES, 1, ERole.ADMIN)
                        : accountDao.countByRolesAndStatusExcludingRole(role, 1, ERole.ADMIN);
                int totalPages = (int) Math.ceil((double) totalItems / pageSize);
                if (page > totalPages && totalPages > 0) page = totalPages;

                Sort sort = Sort.by(
                        Sort.Order.desc("createdDate"),
                        Sort.Order.desc("id"));
                Pageable pageable = PageRequest.of(page - 1, pageSize, sort);
                accountPage = fetchAllStaffRoles
                        ? accountDao.findDistinctByRoleNamesAndStatusExcludingRole(STAFF_ROLE_NAMES, 1, ERole.ADMIN, pageable)
                        : accountDao.findByRolesAndStatusExcludingRole(role, 1, ERole.ADMIN, pageable);
            } else {
                final ERole matchRole = targetRoleEnum;
                List<Account> allStaff = new ArrayList<>(accountDao.findByDeletedAtIsNull().stream()
                        .filter(acc -> acc.getRoles() == null
                                || acc.getRoles().stream().noneMatch(r -> r != null && r.getName() == ERole.ADMIN))
                        .filter(acc -> {
                            if (acc.getRoles() == null || acc.getRoles().isEmpty()) return false;
                            if (fetchAllStaffRoles) {
                                return acc.getRoles().stream().anyMatch(r -> r != null && STAFF_ROLE_NAMES.contains(r.getName()));
                            }
                            return acc.getRoles().stream().anyMatch(r -> r != null && r.getName() == matchRole);
                        })
                        .filter(acc -> {
                            if ("ACTIVE".equals(normStatus)) return Integer.valueOf(1).equals(acc.getStatus());
                            if ("LOCKED".equals(normStatus)) return !Integer.valueOf(1).equals(acc.getStatus());
                            return true;
                        })
                        .filter(acc -> {
                            if (kw.isEmpty()) return true;
                            List<String> fields = new ArrayList<>();
                            fields.add(acc.getId());
                            fields.add(acc.getFullname());
                            fields.add(acc.getEmail());
                            fields.add(acc.getPhone());
                            fields.add(acc.getAddress());
                            if (acc.getRoles() != null) {
                                acc.getRoles().forEach(r -> {
                                    if (r != null && r.getName() != null) fields.add(r.getName().name());
                                });
                            }
                            return VietnameseSearchUtil.matchesAny(kw, fields.toArray(new String[0]));
                        })
                        .toList());

                if ("NAME_ASC".equals(normSort)) {
                    allStaff.sort(Comparator.comparing(acc ->
                            VietnameseSearchUtil.normalize(acc.getFullname() != null ? acc.getFullname() : acc.getId())));
                } else if ("ID_ASC".equals(normSort)) {
                    allStaff.sort(Comparator.comparing(
                            acc -> acc.getId() != null ? acc.getId() : "",
                            String.CASE_INSENSITIVE_ORDER));
                } else {
                    allStaff.sort(Comparator
                            .comparing((Account acc) -> acc.getCreatedDate() != null ? acc.getCreatedDate().getTime() : 0L)
                            .reversed()
                            .thenComparing(acc -> acc.getId() != null ? acc.getId() : "", Comparator.reverseOrder()));
                }

                int totalPages = (int) Math.ceil((double) allStaff.size() / pageSize);
                if (page > totalPages && totalPages > 0) page = totalPages;
                accountPage = VietnameseSearchUtil.toPage(allStaff, PageRequest.of(page - 1, pageSize));
            }

            PAGEAUTHDTO<Account> responseDTO = new PAGEAUTHDTO<>();
            responseDTO.setData(accountPage.getContent());
            responseDTO.setTotalItems(accountPage.getTotalElements());
            responseDTO.setTotalPages(accountPage.getTotalPages());
            responseDTO.setCurrentPage(page);
            return ResponseEntity.ok(responseDTO);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Server error: " + e.getMessage()));
        }
    }

    // ✅ Lấy tài khoản theo ID
    @Transactional
    @PostMapping
    public ResponseEntity<?> registerUser(@Valid @RequestBody AccountsUserDto accountsUser,
            HttpServletRequest request) {
        try {
            // ✅ Kiểm tra xem ID, Email, hoặc Phone có bị trùng không
            boolean exists = accountDao.existsById(accountsUser.getId())
                    || accountDao.existsByEmail(accountsUser.getEmail())
                    || accountDao.existsByPhone(accountsUser.getPhone());

            if (exists) {
                return ResponseEntity.badRequest()
                        .body(new MessageResponse("Thông tin nhân viên đã tồn tại trong hệ thống!"));
            }

            // ✅ Tạo tài khoản mới
            Account account = new Account(
                    accountsUser.getId(),
                    accountsUser.getPhone(),
                    accountsUser.getFullname(),
                    accountsUser.getEmail(),
                    encoder.encode(accountsUser.getPassword())); // Mã hóa mật khẩu

            account.setGender(accountsUser.getGender());
            account.setStatus(1);
            account.setCreatedDate(new Date());

            // Handle birthday
            if (accountsUser.getBirthday() != null) {
                LocalDate localDate = accountsUser.getBirthday();
                Date date = Date.from(localDate.atStartOfDay(ZoneId.systemDefault()).toInstant());
                account.setBirthday(date);
            } else {
                account.setBirthday(null);
            }

            account.setVerified(true); // Tự xác thực vì tạo từ admin
            account.setAddress(accountsUser.getAddress());

            // ✅ Xử lý vai trò (ROLE)
            Set<String> strRoles = accountsUser.getRole();
            Set<Role> roles = new HashSet<>();

            // Nếu không có vai trò nào, gán vai trò mặc định là "STAFF"
            if (strRoles == null || strRoles.isEmpty()) {
                Role staffRole = roleDAO.findByName(ERole.STAFF)
                        .orElseThrow(() -> new IllegalArgumentException("Lỗi: Không tìm thấy vai trò STAFF"));
                roles.add(staffRole);
            } else {
                // Nếu có vai trò, duyệt qua danh sách và gán vai trò
                for (String role : strRoles) {
                    try {
                        // Chuyển đổi từ String role sang SecurityERole enum
                        ERole roleEnum = ERole.fromString(role); // Chuyển đổi role string sang enum
                        Role roleFromDB = roleDAO.findByName(roleEnum)
                                .orElseThrow(
                                        () -> new IllegalArgumentException("Lỗi: Không tìm thấy vai trò - " + role));
                        roles.add(roleFromDB);
                    } catch (IllegalArgumentException e) {
                        // Nếu không tìm thấy vai trò, trả về lỗi
                        return ResponseEntity.badRequest().body(new MessageResponse("Lỗi: " + e.getMessage()));
                    }
                }
            }

            // Quyền tối cao ADMIN được bảo vệ: không cho phép tạo mới tài khoản ADMIN từ
            // trang quản trị
            boolean assignsAdmin = roles.stream().anyMatch(r -> r.getName() == ERole.ADMIN);
            if (assignsAdmin) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new MessageResponse(
                                "Quyền tối cao ADMIN được bảo vệ và không thể cấp qua trang quản trị."));
            }
            account.setRoles(roles);

            account.setImage(accountsUser.getImage());
            account = accountDao.save(account);

            Verifications verifications = new Verifications();
            verifications.setAccount(account);
            verifications.setPurpose(Verifications.PURPOSE_VERIFY_EMAIL);
            verifications.setCodeHash(TokenHashUtil.sha256("ADMIN-VERIFIED-" + account.getId()));
            verifications.setAttemptCount(0);
            verifications.setCreatedAt(LocalDateTime.now());
            verifications.setExpiresAt(LocalDateTime.now().plusYears(10));
            verifications.setUsedAt(LocalDateTime.now());

            verificationDAO.save(verifications);

            // Create detailed log message
            StringBuilder rolesStr = new StringBuilder();
            account.getRoles().forEach(role -> rolesStr.append("\n  - ").append(role.getName()));

            String logMessage = String.format("""
                    ADMIN: %s đã tạo Nhân viên mới
                    Chi tiết:
                    - ID: %s
                    - Họ tên: %s
                    - Email: %s
                    - Số điện thoại: %s
                    - Vai trò: %s
                    - Trạng thái: %s
                    - Địa chỉ: %s""",
                    getCurrentUserId(),
                    account.getId(),
                    account.getFullname(),
                    account.getEmail(),
                    account.getPhone(),
                    rolesStr.toString(),
                    account.getStatus() == 1 ? "Hoạt động" : "Khóa",
                    account.getAddress() != null ? account.getAddress() : "Chưa cập nhật");

            // Log the action
            userHistoryService.logUserAction(
                    getCurrentUserId(),
                    UserActionType.CREATE_ACCOUNTSTAFF,
                    logMessage,
                    getClientIp(request),
                    getClientInfo(request));

            return ResponseEntity.ok(new MessageResponse("Nhân viên đã được thêm thành công!"));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Lỗi hệ thống khi thêm nhân viên: " + e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateAccount(@PathVariable("id") String id, @RequestBody Account updatedAccount,
            HttpServletRequest request) {
        try {
            Optional<Account> existingAccountOpt = accountDao.findByIdWithRoles(id);
            if (existingAccountOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(new MessageResponse("Người dùng không tồn tại"));
            }

            Account account = existingAccountOpt.get();
            if (isAdminAccount(account)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new MessageResponse(
                                "Tài khoản quản trị tối cao (ADMIN) được bảo vệ và không thể chỉnh sửa."));
            }
            // Track all changes
            List<String> changes = new ArrayList<>();

            // Check and record changes
            if (!Objects.equals(account.getFullname(), updatedAccount.getFullname())) {
                changes.add(String.format("- Họ tên: '%s' -> '%s'",
                        account.getFullname(), updatedAccount.getFullname()));
                account.setFullname(updatedAccount.getFullname());
            }
            if (!Objects.equals(account.getPhone(), updatedAccount.getPhone())) {
                changes.add(String.format("- Số điện thoại: '%s' -> '%s'",
                        account.getPhone(), updatedAccount.getPhone()));
                account.setPhone(updatedAccount.getPhone());
            }
            if (!Objects.equals(account.getEmail(), updatedAccount.getEmail())) {
                changes.add(String.format("- Email: '%s' -> '%s'",
                        account.getEmail(), updatedAccount.getEmail()));
                account.setEmail(updatedAccount.getEmail());
            }
            if (!Objects.equals(account.getStatus(), updatedAccount.getStatus())) {
                changes.add(String.format("- Trạng thái: '%s' -> '%s'",
                        account.getStatus() == 1 ? "Hoạt động" : "Khóa",
                        updatedAccount.getStatus() == 1 ? "Hoạt động" : "Khóa"));
                account.setStatus(updatedAccount.getStatus());
            }

            // Update other fields
            account.setAddress(updatedAccount.getAddress());
            account.setBirthday(updatedAccount.getBirthday());
            account.setGender(updatedAccount.getGender());
            account.setImage(updatedAccount.getImage());
            account.setVerified(updatedAccount.getVerified());
            account.setPoints(updatedAccount.getPoints());

            if (updatedAccount.getPassword() != null && !updatedAccount.getPassword().isEmpty()) {
                account.setPassword(encoder.encode(updatedAccount.getPassword()));
                changes.add("- Mật khẩu: Đã được cập nhật");
            }

            // Save changes
            accountDao.save(account);

            // Handle lock reasons if account is locked
            if (updatedAccount.getStatus() == 0) {
                List<LockReasons> lockReasons = updatedAccount.getLockReasons();
                if (lockReasons != null && !lockReasons.isEmpty()) {
                    String lockReason = lockReasons.get(0).getReason();
                    LockReasons lockReasonEntry = new LockReasons();
                    lockReasonEntry.setAccount(account);
                    lockReasonEntry.setReason(lockReason);
                    lockReasonEntry.setCreatedAt(new Date());
                    lockReasonsDAO.save(lockReasonEntry);
                    changes.add(String.format("- Lý do khóa: %s", lockReason));
                }
            }

            // Create single detailed log message
            String logMessage = String.format("""
                    ADMIN: %s đã cập nhật tài khoản #%s
                    Chi tiết thay đổi:
                    %s""",
                    getCurrentUserId(),
                    id,
                    changes.isEmpty() ? "Không có thay đổi" : String.join("\n", changes));

            // Log the action once
            userHistoryService.logUserAction(
                    getCurrentUserId(),
                    UserActionType.UPDATE_ACCOUNT,
                    logMessage,
                    getClientIp(request),
                    getClientInfo(request));

            return ResponseEntity.ok(new MessageResponse("Cập nhật tài khoản thành công!"));
        } catch (Exception e) {
            logger.error("Lỗi khi cập nhật tài khoản {}: {}", id, e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Lỗi hệ thống: " + e.getMessage()));
        }
    }

    // ✅ Đổi vai trò / chức vụ cho nhân viên (Chỉ ADMIN)
    @Transactional
    @PutMapping("/{id}/roles")
    public ResponseEntity<?> updateAccountRoles(
            @PathVariable("id") String id,
            @RequestBody(required = false) UpdateAccountRolesRequest payload,
            HttpServletRequest request) {
        if (!isCurrentUserStrictAdmin()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Chỉ quản trị viên (ADMIN) mới có quyền thay đổi vai trò nhân viên."));
        }

        if (payload == null) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Vui lòng chọn ít nhất một vai trò."));
        }

        Optional<Account> existingOpt = accountDao.findByIdWithRoles(id);
        if (existingOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new MessageResponse("Không tìm thấy tài khoản nhân viên."));
        }

        Account account = existingOpt.get();
        if (isAdminAccount(account)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse(
                            "Tài khoản quản trị tối cao (ADMIN) được bảo vệ và không thể thay đổi quyền."));
        }
        if (account.getDeletedAt() != null) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Không thể thay đổi vai trò của tài khoản đã bị xóa."));
        }

        Set<Role> resolvedRoles = new HashSet<>();
        if (payload.getRoleIds() != null) {
            for (Long roleId : payload.getRoleIds()) {
                if (roleId == null) {
                    continue;
                }
                Role found = roleDAO.findById(roleId).orElse(null);
                if (found == null) {
                    return ResponseEntity.badRequest()
                            .body(new MessageResponse("Không tìm thấy vai trò với ID: " + roleId));
                }
                resolvedRoles.add(found);
            }
        }
        if (payload.getRoles() != null) {
            for (String rawRole : payload.getRoles()) {
                if (rawRole == null || rawRole.trim().isEmpty()) {
                    continue;
                }
                try {
                    ERole roleEnum = ERole.fromString(rawRole);
                    Role found = roleDAO.findByName(roleEnum).orElse(null);
                    if (found == null) {
                        return ResponseEntity.badRequest()
                                .body(new MessageResponse("Không tìm thấy vai trò: " + rawRole));
                    }
                    resolvedRoles.add(found);
                } catch (IllegalArgumentException e) {
                    return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
                }
            }
        }

        if (resolvedRoles.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Vui lòng chọn ít nhất một vai trò hợp lệ."));
        }

        boolean willHaveAdmin = resolvedRoles.stream().anyMatch(r -> r.getName() == ERole.ADMIN);
        if (willHaveAdmin) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Quyền tối cao ADMIN được bảo vệ và không thể gán qua trang quản trị."));
        }

        String currentUserId = getCurrentUserId();

        String oldRolesText = formatRoles(account.getRoles());
        String newRolesText = formatRoles(resolvedRoles);

        Set<Long> oldIds = account.getRoles() != null
                ? account.getRoles().stream().map(Role::getId).collect(Collectors.toSet())
                : Set.of();
        Set<Long> newIds = resolvedRoles.stream().map(Role::getId).collect(Collectors.toSet());

        if (oldIds.equals(newIds)) {
            Map<String, Object> unchanged = new HashMap<>();
            unchanged.put("message", "Vai trò của tài khoản không có thay đổi.");
            unchanged.put("id", account.getId());
            unchanged.put("roles", account.getRoles());
            return ResponseEntity.ok(unchanged);
        }

        account.setRoles(resolvedRoles);
        accountDao.saveAndFlush(account);

        String reasonText = payload.getReason() != null && !payload.getReason().trim().isEmpty()
                ? payload.getReason().trim()
                : "Không ghi chú";

        String logMessage = String.format("""
                ADMIN: %s đã thay đổi vai trò tài khoản #%s (%s)
                - Vai trò cũ: %s
                - Vai trò mới: %s
                - Lý do / Ghi chú: %s""",
                currentUserId,
                account.getId(),
                account.getFullname() != null ? account.getFullname() : account.getId(),
                oldRolesText,
                newRolesText,
                reasonText);

        userHistoryService.logUserAction(
                currentUserId,
                UserActionType.UPDATE_ROLE,
                logMessage,
                getClientIp(request),
                getClientInfo(request));

        Map<String, Object> response = new HashMap<>();
        response.put("message", "Cập nhật vai trò nhân viên thành công!");
        response.put("id", account.getId());
        response.put("roles", resolvedRoles);
        return ResponseEntity.ok(response);
    }

    private boolean isAdminAccount(Account account) {
        return account != null
                && account.getRoles() != null
                && account.getRoles().stream().anyMatch(r -> r.getName() == ERole.ADMIN);
    }

    private boolean isCurrentUserStrictAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }

    private String formatRoles(Set<Role> roles) {
        if (roles == null || roles.isEmpty()) {
            return "Chưa có";
        }
        return roles.stream()
                .map(r -> r.getName().name())
                .sorted(Comparator.naturalOrder())
                .collect(Collectors.joining(", "));
    }

    // ✅ Xóa tài khoản và LockReasons liên quan
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteAccountById(@PathVariable String id, HttpServletRequest request) {
        try {
            Optional<Account> account = accountDao.findByIdWithRoles(id);
            if (account.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("Không tìm thấy thông tin nhân viên.");
            }

            Account existingAccount = account.get();
            if (isAdminAccount(existingAccount)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body("Tài khoản quản trị tối cao (ADMIN) được bảo vệ và không thể xóa.");
            }
            String currentUserId = getCurrentUserId();
            if (currentUserId != null && currentUserId.equals(id)) {
                return ResponseEntity.badRequest().body("Bạn không thể tự xóa tài khoản đang đăng nhập.");
            }
            accountService.deleteAccount(id, currentUserId);

            // Log the staff account deletion
            String logMessage = String.format("""
                    ADMIN: %s đã chuyển tài khoản nhân viên vào Thùng rác
                    Chi tiết tài khoản:
                    - ID: %s
                    - Họ tên: %s
                    - Email: %s
                    - Số điện thoại: %s""",
                    currentUserId,
                    existingAccount.getId(),
                    existingAccount.getFullname(),
                    existingAccount.getEmail(),
                    existingAccount.getPhone());

            // Log the action
            userHistoryService.logUserAction(
                    currentUserId,
                    UserActionType.DELETE_ACCOUNTSTAFF,
                    logMessage,
                    getClientIp(request),
                    getClientInfo(request));

            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            boolean isAdmin = auth != null && auth.getAuthorities().stream()
                    .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
            return ResponseEntity.ok(isAdmin
                    ? "Đã chuyển tài khoản nhân viên vào Thùng rác (có thể khôi phục)."
                    : "Đã xóa thông tin nhân viên thành công.");
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Lỗi hệ thống khi xóa thông tin nhân viên, vui lòng thử lại sau.");
        }
    }

    private String getCurrentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.isAuthenticated()) {
            return authentication.getName();
        }
        return null;
    }

    private String getClientIp(HttpServletRequest request) {
        String xfHeader = request.getHeader("X-Forwarded-For");
        if (xfHeader == null) {
            return request.getRemoteAddr();
        }
        return xfHeader.split(",")[0];
    }

    private String getClientInfo(HttpServletRequest request) {
        return request.getHeader("User-Agent");
    }
}
