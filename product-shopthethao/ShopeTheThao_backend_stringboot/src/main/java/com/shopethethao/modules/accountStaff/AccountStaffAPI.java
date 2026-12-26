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
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import com.shopethethao.auth.security.token.SessionRevocationService;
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
import com.shopethethao.utils.AuditLogBuilder;
import com.shopethethao.utils.TokenHashUtil;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/accountStaff")
public class AccountStaffAPI {

    private static final Logger logger = LoggerFactory.getLogger(AccountStaffAPI.class);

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

    @Autowired
    private SessionRevocationService sessionRevocationService;

    // ✅ Lấy danh sách tài khoản có phân trang
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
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
            logger.error("Error listing staff accounts: ", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Đã xảy ra lỗi khi tải danh sách nhân viên."));
        }
    }

    // ✅ Lấy tài khoản theo ID
    @Transactional
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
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

            // Quyền tối cao ADMIN được bảo vệ; MANAGER không được tạo tài khoản MANAGER ngang cấp
            boolean assignsAdmin = roles.stream().anyMatch(r -> r.getName() == ERole.ADMIN);
            if (assignsAdmin) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new MessageResponse(
                                "Quyền tối cao ADMIN được bảo vệ và không thể cấp qua trang quản trị."));
            }
            if (!isCurrentUserStrictAdmin()
                    && roles.stream().anyMatch(r -> r.getName() == ERole.MANAGER)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new MessageResponse(
                                "Chỉ ADMIN mới có quyền tạo tài khoản Quản lý vận hành (MANAGER)."));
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

            String rolesJoined = account.getRoles().stream()
                    .map(r -> r.getName().name())
                    .collect(java.util.stream.Collectors.joining(", "));
            String logMessage = AuditLogBuilder.format(
                    getActorRoleLabel() + ": " + getCurrentUserId() + " đã tạo nhân viên mới #" + account.getId(),
                    "Quản lý nhân viên",
                    "Thêm mới",
                    "#" + account.getId() + " — " + (account.getFullname() != null ? account.getFullname() : account.getId()),
                    List.of(
                            AuditLogBuilder.kv("Họ tên", account.getFullname()),
                            AuditLogBuilder.kv("Email", account.getEmail()),
                            AuditLogBuilder.kv("SĐT", account.getPhone()),
                            AuditLogBuilder.kv("Vai trò", rolesJoined),
                            AuditLogBuilder.kv("Trạng thái", account.getStatus() == 1 ? "Hoạt động" : "Khóa")),
                    null);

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
            logger.error("Lỗi hệ thống khi thêm nhân viên", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Không thể thêm nhân viên lúc này."));
        }
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<?> updateAccount(@PathVariable("id") String id, @RequestBody Account updatedAccount,
            HttpServletRequest request) {
        try {
            Optional<Account> existingAccountOpt = accountDao.findByIdWithRoles(id);
            if (existingAccountOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(new MessageResponse("Người dùng không tồn tại"));
            }

            Account account = existingAccountOpt.get();
            if (account.getDeletedAt() != null) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(new MessageResponse("Không thể chỉnh sửa tài khoản đang nằm trong Thùng rác."));
            }
            if (isAdminAccount(account)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new MessageResponse(
                                "Tài khoản quản trị tối cao (ADMIN) được bảo vệ và không thể chỉnh sửa."));
            }
            String currentUserId = getCurrentUserId();
            boolean isStrictAdmin = isCurrentUserStrictAdmin();
            if (currentUserId != null && currentUserId.equals(id)) {
                return ResponseEntity.badRequest()
                        .body(new MessageResponse("Vui lòng cập nhật hồ sơ cá nhân qua mục Tài khoản của tôi."));
            }
            if (!isStrictAdmin && isManagerOrHigherAccount(account)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new MessageResponse(
                                "Chỉ ADMIN mới có quyền chỉnh sửa tài khoản Quản lý vận hành (MANAGER)."));
            }

            List<String> changes = new ArrayList<>();
            boolean shouldRevokeSessions = false;

            if (updatedAccount.getFullname() != null && !Objects.equals(account.getFullname(), updatedAccount.getFullname())) {
                changes.add(String.format("- Họ tên: '%s' -> '%s'",
                        account.getFullname(), updatedAccount.getFullname()));
                account.setFullname(updatedAccount.getFullname());
            }
            if (updatedAccount.getPhone() != null && !Objects.equals(account.getPhone(), updatedAccount.getPhone())) {
                String cleanPhone = updatedAccount.getPhone().trim();
                if (!cleanPhone.isEmpty() && Boolean.TRUE.equals(accountDao.existsByPhone(cleanPhone))) {
                    return ResponseEntity.badRequest().body(new MessageResponse("Số điện thoại đã được tài khoản khác sử dụng."));
                }
                changes.add(String.format("- Số điện thoại: '%s' -> '%s'", account.getPhone(), cleanPhone));
                account.setPhone(cleanPhone.isEmpty() ? null : cleanPhone);
            }
            if (updatedAccount.getEmail() != null && !Objects.equals(account.getEmail(), updatedAccount.getEmail())) {
                String cleanEmail = updatedAccount.getEmail().trim().toLowerCase();
                if (!cleanEmail.isEmpty() && Boolean.TRUE.equals(accountDao.existsByEmail(cleanEmail))) {
                    return ResponseEntity.badRequest().body(new MessageResponse("Email đã được tài khoản khác sử dụng."));
                }
                changes.add(String.format("- Email: '%s' -> '%s'", account.getEmail(), cleanEmail));
                account.setEmail(cleanEmail);
            }
            if (updatedAccount.getStatus() != null && !Objects.equals(account.getStatus(), updatedAccount.getStatus())) {
                if (updatedAccount.getStatus() != 0 && updatedAccount.getStatus() != 1) {
                    return ResponseEntity.badRequest().body(new MessageResponse("Trạng thái tài khoản chỉ chấp nhận 0 hoặc 1."));
                }
                changes.add(String.format("- Trạng thái: '%s' -> '%s'",
                        Integer.valueOf(1).equals(account.getStatus()) ? "Hoạt động" : "Khóa",
                        updatedAccount.getStatus() == 1 ? "Hoạt động" : "Khóa"));
                account.setStatus(updatedAccount.getStatus());
                if (updatedAccount.getStatus() == 0) {
                    shouldRevokeSessions = true;
                }
            }

            if (AuditLogBuilder.differs(account.getAddress(), updatedAccount.getAddress())) {
                changes.add(AuditLogBuilder.diff("Địa chỉ", account.getAddress(), updatedAccount.getAddress()));
            }
            if (AuditLogBuilder.differs(account.getBirthday(), updatedAccount.getBirthday())) {
                changes.add(AuditLogBuilder.diff("Ngày sinh", account.getBirthday(), updatedAccount.getBirthday()));
            }
            if (AuditLogBuilder.differs(account.getGender(), updatedAccount.getGender())) {
                changes.add(AuditLogBuilder.diff("Giới tính", account.getGender(), updatedAccount.getGender()));
            }
            account.setAddress(updatedAccount.getAddress());
            account.setBirthday(updatedAccount.getBirthday());
            account.setGender(updatedAccount.getGender());
            account.setImage(updatedAccount.getImage());
            if (updatedAccount.getVerified() != null) {
                if (AuditLogBuilder.differs(account.getVerified(), updatedAccount.getVerified())) {
                    changes.add(AuditLogBuilder.diff("Xác minh Email", account.getVerified(), updatedAccount.getVerified()));
                }
                account.setVerified(updatedAccount.getVerified());
            }
            if (isStrictAdmin) {
                int nextPoints = Math.max(0, updatedAccount.getPoints());
                if (account.getPoints() != nextPoints) {
                    changes.add(AuditLogBuilder.diff("Điểm tích lũy", account.getPoints(), nextPoints));
                }
                account.setPoints(nextPoints);
            }

            if (updatedAccount.getPassword() != null && !updatedAccount.getPassword().isEmpty()) {
                if (updatedAccount.getPassword().length() < 8 || updatedAccount.getPassword().length() > 72) {
                    return ResponseEntity.badRequest().body(new MessageResponse("Mật khẩu phải từ 8 đến 72 ký tự."));
                }
                account.setPassword(encoder.encode(updatedAccount.getPassword()));
                changes.add("- Mật khẩu: Đã được cập nhật");
                shouldRevokeSessions = true;
            }

            accountDao.save(account);
            if (shouldRevokeSessions) {
                sessionRevocationService.revokeAllSessions(account.getId());
            }

            if (Integer.valueOf(0).equals(updatedAccount.getStatus())) {
                List<LockReasons> lockReasons = updatedAccount.getLockReasons();
                if (lockReasons != null && !lockReasons.isEmpty()) {
                    String lockReason = lockReasons.get(0).getReason();
                    if (lockReason != null && lockReason.length() > 255) {
                        lockReason = lockReason.substring(0, 255);
                    }
                    LockReasons lockReasonEntry = new LockReasons();
                    lockReasonEntry.setAccount(account);
                    lockReasonEntry.setReason(lockReason);
                    lockReasonEntry.setCreatedAt(new Date());
                    lockReasonsDAO.save(lockReasonEntry);
                    changes.add(String.format("- Lý do khóa: %s", lockReason));
                }
            }

            String logMessage = AuditLogBuilder.format(
                    getActorRoleLabel() + ": " + currentUserId + " đã cập nhật nhân viên #" + id,
                    "Quản lý nhân viên",
                    "Chỉnh sửa",
                    "#" + id + " — " + (account.getFullname() != null ? account.getFullname() : id),
                    null,
                    changes);

            userHistoryService.logUserAction(
                    currentUserId,
                    UserActionType.UPDATE_ACCOUNTSTAFF,
                    logMessage,
                    getClientIp(request),
                    getClientInfo(request));

            return ResponseEntity.ok(new MessageResponse("Cập nhật tài khoản thành công!"));
        } catch (Exception e) {
            logger.error("Lỗi khi cập nhật tài khoản {}", id, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Không thể cập nhật tài khoản lúc này."));
        }
    }

    // ✅ Đổi vai trò / chức vụ cho nhân viên (Chỉ ADMIN)
    @Transactional
    @PutMapping("/{id}/roles")
    @PreAuthorize("hasRole('ADMIN')")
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
        // VULN-H02 FIX: Immediately revoke active JWTs, RefreshTokens, and SSE streams on role change
        if (sessionRevocationService != null) {
            sessionRevocationService.revokeAllSessions(account.getId());
        }

        String reasonText = payload.getReason() != null && !payload.getReason().trim().isEmpty()
                ? payload.getReason().trim()
                : "Không ghi chú";

        String logMessage = AuditLogBuilder.format(
                "ADMIN: " + currentUserId + " đã thay đổi vai trò tài khoản #" + account.getId(),
                "Quản lý nhân viên",
                "Thay đổi phân quyền",
                "#" + account.getId() + " — " + (account.getFullname() != null ? account.getFullname() : account.getId()),
                List.of(AuditLogBuilder.kv("Lý do / Ghi chú", reasonText)),
                List.of(AuditLogBuilder.diff("Vai trò", oldRolesText, newRolesText)));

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

    private boolean isManagerOrHigherAccount(Account account) {
        return account != null
                && account.getRoles() != null
                && account.getRoles().stream().anyMatch(r -> r != null && r.getName() != null
                        && (r.getName() == ERole.ADMIN || r.getName() == ERole.MANAGER));
    }

    private boolean isCurrentUserStrictAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }

    private String getActorRoleLabel() {
        return isCurrentUserStrictAdmin() ? "ADMIN" : "MANAGER";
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
    @PreAuthorize("hasRole('ADMIN')")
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

            String logMessage = AuditLogBuilder.format(
                    "ADMIN: " + currentUserId + " đã chuyển tài khoản nhân viên #" + existingAccount.getId() + " vào Thùng rác",
                    "Quản lý nhân viên",
                    "Xóa vào Thùng rác",
                    "#" + existingAccount.getId() + " — " + (existingAccount.getFullname() != null ? existingAccount.getFullname() : existingAccount.getId()),
                    List.of(
                            AuditLogBuilder.kv("Email", existingAccount.getEmail()),
                            AuditLogBuilder.kv("SĐT", existingAccount.getPhone())),
                    null);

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
        return request != null ? request.getRemoteAddr() : "unknown";
    }

    private String getClientInfo(HttpServletRequest request) {
        return request.getHeader("User-Agent");
    }
}
