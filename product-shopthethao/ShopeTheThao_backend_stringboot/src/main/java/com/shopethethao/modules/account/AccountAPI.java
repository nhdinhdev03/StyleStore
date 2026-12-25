package com.shopethethao.modules.account;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Date;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Objects;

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
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import com.shopethethao.auth.payload.response.MessageResponse;
import com.shopethethao.dto.AccountServiceDTO;
import com.shopethethao.dto.AccountsUserDto;
import com.shopethethao.dto.PAGEAUTHDTO;
import com.shopethethao.modules.lock_reasons.LockReasons;
import com.shopethethao.modules.lock_reasons.LockReasonsDAO;
import com.shopethethao.modules.role.Role;
import com.shopethethao.modules.role.RoleDAO;
import com.shopethethao.utils.VietnameseSearchUtil;
import com.shopethethao.modules.role.ERole;
import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.modules.verification.Verifications;
import com.shopethethao.modules.verification.VerificationsDAO;
import com.shopethethao.service.UserHistoryService;
import com.shopethethao.utils.AuditLogBuilder;
import com.shopethethao.utils.TokenHashUtil;

import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/accounts")
public class AccountAPI {

    private static final Logger logger = LoggerFactory.getLogger(AccountAPI.class);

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

    // Lấy thông tin hồ sơ của chính người dùng đang đăng nhập (kèm roles để FE đồng bộ quyền)
    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getMyProfile() {
        String userId = getCurrentUserId();
        if (userId == null || "anonymousUser".equals(userId)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Vui lòng đăng nhập."));
        }
        return accountDao.findByIdWithRoles(userId)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(new MessageResponse("Không tìm thấy tài khoản.")));
    }

    // Người dùng tự cập nhật thông tin cá nhân (không cho phép thay đổi role/status/password/points)
    @PutMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> updateMyProfile(
            @RequestBody java.util.Map<String, Object> payload,
            HttpServletRequest request) {
        String userId = getCurrentUserId();
        if (userId == null || "anonymousUser".equals(userId)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Vui lòng đăng nhập."));
        }
        Optional<Account> accountOpt = accountDao.findById(userId);
        if (accountOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new MessageResponse("Không tìm thấy tài khoản."));
        }

        Account account = accountOpt.get();
        if (payload.containsKey("fullname")) {
            String fullname = payload.get("fullname") != null ? String.valueOf(payload.get("fullname")).trim() : "";
            if (fullname.isEmpty() || fullname.length() > 100) {
                return ResponseEntity.badRequest().body(new MessageResponse("Họ và tên phải từ 1 đến 100 ký tự."));
            }
            account.setFullname(fullname);
        }
        if (payload.containsKey("phone")) {
            String phone = payload.get("phone") != null ? String.valueOf(payload.get("phone")).trim() : null;
            if (phone != null && !phone.isEmpty() && !phone.equals(account.getPhone())) {
                if (!phone.matches("^[0-9]{9,15}$")) {
                    return ResponseEntity.badRequest().body(new MessageResponse("Số điện thoại không hợp lệ."));
                }
                if (Boolean.TRUE.equals(accountDao.existsByPhone(phone))) {
                    return ResponseEntity.badRequest().body(new MessageResponse("Số điện thoại đã được sử dụng."));
                }
                account.setPhone(phone);
            }
        }
        if (payload.containsKey("address")) {
            Object addr = payload.get("address");
            String nextAddr = addr != null ? String.valueOf(addr).trim() : null;
            String currentAddr = account.getAddress();
            if (nextAddr != null && !nextAddr.isEmpty() && !nextAddr.equalsIgnoreCase(currentAddr)) {
                account.setAddress(nextAddr);
            }
        }
        if (payload.containsKey("image")) {
            Object img = payload.get("image");
            String nextImg = img != null ? String.valueOf(img).trim() : "";
            if (!nextImg.isEmpty()) {
                String lowerImg = nextImg.toLowerCase();
                if (lowerImg.startsWith("javascript:") || lowerImg.startsWith("vbscript:") || lowerImg.startsWith("data:")
                        || nextImg.contains("..") || nextImg.length() > 1000) {
                    return ResponseEntity.badRequest().body(new MessageResponse("Đường dẫn ảnh đại diện không hợp lệ."));
                }
                account.setImage(nextImg);
            }
        }
        if (payload.containsKey("gender") && payload.get("gender") != null) {
            try {
                account.setGender(Gender.valueOf(String.valueOf(payload.get("gender")).trim().toUpperCase()));
            } catch (IllegalArgumentException e) {
                return ResponseEntity.badRequest().body(new MessageResponse("Giới tính không hợp lệ (M/F/O)."));
            }
        }
        if (payload.containsKey("birthday")) {
            Object bdayObj = payload.get("birthday");
            if (bdayObj == null || String.valueOf(bdayObj).trim().isEmpty()) {
                account.setBirthday(null);
            } else {
                try {
                    LocalDate ld = LocalDate.parse(String.valueOf(bdayObj).trim().substring(0, 10));
                    account.setBirthday(Date.from(ld.atStartOfDay(ZoneId.systemDefault()).toInstant()));
                } catch (Exception e) {
                    return ResponseEntity.badRequest()
                            .body(new MessageResponse("Ngày sinh không đúng định dạng yyyy-MM-dd."));
                }
            }
        }

        Account saved = accountDao.save(account);
        userHistoryService.logUserActionSafely(
                userId,
                UserActionType.UPDATE_PROFILE,
                String.format("Người dùng %s tự cập nhật thông tin hồ sơ cá nhân", saved.getFullname()),
                request.getRemoteAddr(),
                request.getHeader("User-Agent"),
                1);
        return ResponseEntity.ok(saved);
    }

    // Thống kê tổng hợp toàn bộ DB cho nhóm Người dùng & Hệ thống
    @GetMapping("/summary")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<?> getAccountSummary() {
        try {
            LocalDateTime now = LocalDateTime.now();
            Map<String, Long> summary = new LinkedHashMap<>();
            summary.put("totalAccounts", accountDao.countByDeletedAtIsNull());
            summary.put("activeAccounts", accountDao.countByStatus(1));
            summary.put("lockedAccounts", accountDao.countByStatus(0));
            summary.put("verifiedAccounts", accountDao.countByVerifiedTrue());
            summary.put("unverifiedAccounts", accountDao.countByVerifiedFalse());

            summary.put("activeCustomers", accountDao.countDistinctByRoleNameAndStatus(ERole.USER, 1));
            summary.put("lockedCustomers", accountDao.countDistinctByRoleNameAndStatus(ERole.USER, 0));
            summary.put("verifiedCustomers",
                    accountDao.countDistinctByRoleNameAndStatusAndVerified(ERole.USER, 1, true));

            summary.put("activeStaff", accountDao.countDistinctByRoleNameAndStatus(ERole.STAFF, 1));
            summary.put("lockedStaff", accountDao.countDistinctByRoleNameAndStatus(ERole.STAFF, 0));
            summary.put("verifiedStaff", accountDao.countDistinctByRoleNameAndStatusAndVerified(ERole.STAFF, 1, true));

            summary.put("totalVerifications", verificationDAO.count());
            summary.put("usedVerifications", verificationDAO.countByUsedAtIsNotNull());
            summary.put("pendingVerifications", verificationDAO.countByUsedAtIsNull());
            summary.put("activeVerifications", verificationDAO.countByUsedAtIsNullAndExpiresAtAfter(now));
            summary.put("expiredVerifications", verificationDAO.countByUsedAtIsNullAndExpiresAtLessThanEqual(now));

            return ResponseEntity.ok(summary);
        } catch (Exception e) {
            logger.error("Lỗi khi lấy thống kê tài khoản & xác thực", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Không thể tải thống kê tài khoản lúc này."));
        }
    }

    // Lấy tất cả tài khoản (ẩn tài khoản tối cao ADMIN)
    @GetMapping("/get/all")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<List<Account>> findAll() {
        List<Account> accounts = accountDao.findByDeletedAtIsNull().stream()
                .filter(acc -> !isAdminAccount(acc))
                .toList();

        return ResponseEntity.ok(accounts);
    }

    // Lấy danh sách tài khoản có phân trang + tìm kiếm/lọc/sắp xếp toàn bộ (ẩn tài khoản tối cao ADMIN)
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<?> getAllUsers(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit,
            @RequestParam(value = "role", defaultValue = "USER") String roleName,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "status", defaultValue = "ALL") String status,
            @RequestParam(value = "verified", defaultValue = "ALL") String verified,
            @RequestParam(value = "sortBy", defaultValue = "DEFAULT") String sortBy) {
        try {
            int page = Math.max(1, pageNo.orElse(1));
            int pageSize = Math.min(Math.max(limit.orElse(10), 1), 100);
            ERole roleEnum = ERole.fromString(roleName);
            if (roleEnum == ERole.ADMIN) {
                PAGEAUTHDTO<Account> empty = new PAGEAUTHDTO<>();
                empty.setData(List.of());
                empty.setTotalItems(0L);
                empty.setTotalPages(0);
                empty.setCurrentPage(1);
                return ResponseEntity.ok(empty);
            }
            Role role = roleDAO.findByName(roleEnum)
                    .orElseThrow(() -> new RuntimeException("Error: Role " + roleName + " không tìm thấy"));

            String kw = search == null ? "" : search.trim();
            String normStatus = status == null ? "ALL" : status.trim().toUpperCase();
            String normVerified = verified == null ? "ALL" : verified.trim().toUpperCase();
            String normSort = sortBy == null ? "DEFAULT" : sortBy.trim().toUpperCase();

            boolean hasCustomQuery = !kw.isEmpty()
                    || !"ALL".equals(normStatus)
                    || !"ALL".equals(normVerified)
                    || !"DEFAULT".equals(normSort);

            Sort defaultSort = Sort.by(
                    Sort.Order.desc("createdDate"),
                    Sort.Order.desc("id"));

            Page<Account> accountPage;
            if (!hasCustomQuery) {
                long totalItems = accountDao.countByRolesAndStatusExcludingRole(role, 1, ERole.ADMIN);
                int totalPages = (int) Math.ceil((double) totalItems / pageSize);
                if (page > totalPages && totalPages > 0) page = totalPages;
                Pageable pageable = PageRequest.of(page - 1, pageSize, defaultSort);
                accountPage = accountDao.findByRolesAndStatusExcludingRole(role, 1, ERole.ADMIN, pageable);
            } else {
                List<Account> allAccounts = new ArrayList<>(accountDao.findByDeletedAtIsNull().stream()
                        .filter(acc -> !isAdminAccount(acc))
                        .filter(acc -> acc.getRoles() != null
                                && acc.getRoles().stream().anyMatch(r -> r != null && r.getName() == roleEnum))
                        .filter(acc -> {
                            if ("ACTIVE".equals(normStatus)) return Integer.valueOf(1).equals(acc.getStatus());
                            if ("LOCKED".equals(normStatus)) return !Integer.valueOf(1).equals(acc.getStatus());
                            return true;
                        })
                        .filter(acc -> {
                            if ("YES".equals(normVerified)) return Boolean.TRUE.equals(acc.getVerified());
                            if ("NO".equals(normVerified)) return !Boolean.TRUE.equals(acc.getVerified());
                            return true;
                        })
                        .filter(acc -> kw.isEmpty() || VietnameseSearchUtil.matchesAny(
                                kw,
                                acc.getId(),
                                acc.getFullname(),
                                acc.getEmail(),
                                acc.getPhone(),
                                acc.getAddress()))
                        .toList());

                if ("NAME_ASC".equals(normSort)) {
                    allAccounts.sort(Comparator.comparing(acc ->
                            VietnameseSearchUtil.normalize(acc.getFullname() != null ? acc.getFullname() : acc.getId())));
                } else if ("ID_ASC".equals(normSort)) {
                    allAccounts.sort(Comparator.comparing(
                            acc -> acc.getId() != null ? acc.getId() : "",
                            String.CASE_INSENSITIVE_ORDER));
                } else {
                    allAccounts.sort(Comparator
                            .comparing((Account acc) -> acc.getCreatedDate() != null ? acc.getCreatedDate().getTime() : 0L)
                            .reversed()
                            .thenComparing(acc -> acc.getId() != null ? acc.getId() : "", Comparator.reverseOrder()));
                }

                int totalPages = (int) Math.ceil((double) allAccounts.size() / pageSize);
                if (page > totalPages && totalPages > 0) page = totalPages;
                Pageable pageable = PageRequest.of(page - 1, pageSize);
                accountPage = VietnameseSearchUtil.toPage(allAccounts, pageable);
            }

            PAGEAUTHDTO<Account> responseDTO = new PAGEAUTHDTO<>();
            responseDTO.setData(accountPage.getContent());
            responseDTO.setTotalItems(accountPage.getTotalElements());
            responseDTO.setTotalPages(accountPage.getTotalPages());
            responseDTO.setCurrentPage(page);
            return ResponseEntity.ok(responseDTO);
        } catch (Exception e) {
            logger.error("Lỗi khi tải danh sách tài khoản", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Không thể tải danh sách tài khoản lúc này."));
        }
    }

    @Transactional
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<?> registerUser(@Valid @RequestBody AccountsUserDto accountsUser,
            HttpServletRequest request) {
        try {
            boolean exists = accountDao.existsById(accountsUser.getId())
                    || accountDao.existsByEmail(accountsUser.getEmail())
                    || accountDao.existsByPhone(accountsUser.getPhone());

            if (exists) {
                return ResponseEntity.badRequest().body(new MessageResponse("Tài khoản hoặc thông tin đã tồn tại!"));
            }
            Account account = new Account(
                    accountsUser.getId(),
                    accountsUser.getPhone(),
                    accountsUser.getFullname(),
                    accountsUser.getEmail(),
                    encoder.encode(accountsUser.getPassword()));
            account.setGender(accountsUser.getGender());
            account.setStatus(1);
            account.setCreatedDate(new Date());
            if (accountsUser.getBirthday() != null) {
                LocalDate localDate = accountsUser.getBirthday();
                Date date = Date.from(localDate.atStartOfDay(ZoneId.systemDefault()).toInstant());
                account.setBirthday(date);
            } else {
                account.setBirthday(null);
            }
            account.setVerified(true);
            account.setAddress(accountsUser.getAddress());
            Set<String> strRoles = accountsUser.getRole();
            Set<Role> roles = new HashSet<>();
            if (strRoles == null || strRoles.isEmpty()) {
                Role userRole = roleDAO.findByName(ERole.USER)
                        .orElseThrow(() -> new IllegalArgumentException("Lỗi: Không tìm thấy vai trò USER"));
                roles.add(userRole);
            } else {
                for (String role : strRoles) {
                    try {
                        // Chuyển đổi từ String role sang SecurityERole enum
                        ERole roleEnum = ERole.fromString(role);
                        Role roleFromDB = roleDAO.findByName(roleEnum)
                                .orElseThrow(
                                        () -> new IllegalArgumentException("Lỗi: Không tìm thấy vai trò - " + role));
                        roles.add(roleFromDB);
                    } catch (IllegalArgumentException e) {
                        return ResponseEntity.badRequest().body(new MessageResponse("Lỗi: " + e.getMessage()));
                    }
                }
            }
            if (roles.stream().anyMatch(r -> r.getName() == ERole.ADMIN)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new MessageResponse("Quyền tối cao ADMIN được bảo vệ và không thể cấp qua trang quản trị."));
            }
            if (!isCurrentUserStrictAdmin()
                    && roles.stream().anyMatch(r -> r.getName() != ERole.USER)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new MessageResponse("Quản lý vận hành chỉ được tạo tài khoản khách hàng (USER) tại mục này."));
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
                    getActorRoleLabel() + ": " + getCurrentUserId() + " đã tạo tài khoản khách hàng #" + account.getId(),
                    "Quản lý khách hàng",
                    "Thêm mới",
                    "#" + account.getId() + " — " + (account.getFullname() != null ? account.getFullname() : account.getId()),
                    List.of(
                            AuditLogBuilder.kv("Họ tên", account.getFullname()),
                            AuditLogBuilder.kv("Email", account.getEmail()),
                            AuditLogBuilder.kv("SĐT", account.getPhone()),
                            AuditLogBuilder.kv("Vai trò", rolesJoined),
                            AuditLogBuilder.kv("Trạng thái", account.getStatus() == 1 ? "Hoạt động" : "Khóa"),
                            AuditLogBuilder.kv("Địa chỉ", account.getAddress() != null ? account.getAddress() : "Chưa cập nhật")),
                    null);

            userHistoryService.logUserAction(
                    getCurrentUserId(),
                    UserActionType.CREATE_ACCOUNT,
                    logMessage,
                    getClientIp(request),
                    getClientInfo(request));

            return ResponseEntity.ok(new MessageResponse("Người dùng đã đăng ký thành công!"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        } catch (Exception e) {
            logger.error("Lỗi khi tạo tài khoản mới", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Không thể tạo tài khoản mới lúc này."));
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
                        .body(new MessageResponse("Tài khoản quản trị tối cao (ADMIN) được bảo vệ và không thể chỉnh sửa."));
            }
            String currentUserId = getCurrentUserId();
            boolean isStrictAdmin = isCurrentUserStrictAdmin();
            if (currentUserId != null && currentUserId.equals(id)) {
                return ResponseEntity.badRequest()
                        .body(new MessageResponse("Vui lòng cập nhật hồ sơ cá nhân qua mục Tài khoản của tôi."));
            }
            if (!isStrictAdmin && isManagerOrHigherAccount(account)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new MessageResponse("Chỉ ADMIN mới có quyền chỉnh sửa tài khoản Quản lý vận hành (MANAGER)."));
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
                    return ResponseEntity.badRequest().body(new MessageResponse("Trạng thái tài khoản chỉ chấp nhận 0 (Khóa) hoặc 1 (Hoạt động)."));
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
                    getActorRoleLabel() + ": " + currentUserId + " đã cập nhật tài khoản #" + id,
                    "Quản lý khách hàng",
                    "Chỉnh sửa",
                    "#" + id + " — " + (account.getFullname() != null ? account.getFullname() : id),
                    null,
                    changes);

            userHistoryService.logUserAction(
                    currentUserId,
                    UserActionType.UPDATE_ACCOUNT,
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

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<String> deleteAccountById(@PathVariable String id, HttpServletRequest request) {
        try {
            Optional<Account> account = accountDao.findByIdWithRoles(id);
            if (account.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("Tài khoản không tồn tại.");
            }

            Account existingAccount = account.get();
            if (isAdminAccount(existingAccount)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body("Tài khoản quản trị tối cao (ADMIN) được bảo vệ và không thể xóa.");
            }
            // VULN-H07 FIX: MANAGER cannot bypass ADMIN-only staff deletion via DELETE /api/accounts/{id}
            if (!isCurrentUserStrictAdmin() && isStaffOrPrivilegedAccount(existingAccount)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body("Chỉ ADMIN mới có quyền xóa tài khoản nhân sự hoặc quản lý.");
            }
            String currentUserId = getCurrentUserId();
            if (currentUserId != null && currentUserId.equals(id)) {
                return ResponseEntity.badRequest().body("Bạn không thể tự xóa tài khoản đang đăng nhập.");
            }
            accountService.deleteAccount(id, currentUserId);

            String logMessage = AuditLogBuilder.format(
                    getActorRoleLabel() + ": " + currentUserId + " đã chuyển tài khoản #" + existingAccount.getId() + " vào Thùng rác",
                    "Quản lý khách hàng",
                    "Xóa vào Thùng rác",
                    "#" + existingAccount.getId() + " — " + (existingAccount.getFullname() != null ? existingAccount.getFullname() : existingAccount.getId()),
                    List.of(
                            AuditLogBuilder.kv("Email", existingAccount.getEmail()),
                            AuditLogBuilder.kv("SĐT", existingAccount.getPhone())),
                    null);

            userHistoryService.logUserAction(
                    currentUserId,
                    UserActionType.DELETE_ACCOUNT,
                    logMessage,
                    getClientIp(request),
                    getClientInfo(request));

            return ResponseEntity.ok("Tài khoản và vai trò đã được xóa thành công.");
        } catch (Exception e) {
            logger.error("Lỗi khi xóa tài khoản {}", id, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Lỗi hệ thống, vui lòng thử lại sau.");
        }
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

    private boolean isStaffOrPrivilegedAccount(Account account) {
        return account != null
                && account.getRoles() != null
                && account.getRoles().stream().anyMatch(r -> r != null && r.getName() != null
                        && r.getName() != ERole.USER);
    }

    private boolean isCurrentUserStrictAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }

    private String getActorRoleLabel() {
        return isCurrentUserStrictAdmin() ? "ADMIN" : "MANAGER";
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
