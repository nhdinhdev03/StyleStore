package com.shopethethao.modules.lock_reasons;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import org.hibernate.Hibernate;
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
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.auth.payload.response.MessageResponse;
import com.shopethethao.dto.ResponseDTO;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.role.ERole;
import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.service.UserHistoryService;
import com.shopethethao.utils.AuditLogBuilder;
import com.shopethethao.utils.VietnameseSearchUtil;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/lockreasons")
public class LockReasonsAPI {

    @Autowired
    private AccountDAO accountDao;

    @Autowired
    private LockReasonsDAO lockReasonRepository;

    @Autowired
    private UserHistoryService userHistoryService;

    @Autowired
    private SessionRevocationService sessionRevocationService;

    @Transactional(readOnly = true)
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<?> getLockedAccounts(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit,
            @RequestParam("search") Optional<String> search,
            @RequestParam(value = "accountType", defaultValue = "all") String accountType,
            @RequestParam(value = "lockDate", defaultValue = "all") String lockDate,
            @RequestParam(value = "sortBy", defaultValue = "NEWEST") String sortBy) {
        try {
            if (pageNo.isPresent() && pageNo.get() == 0) {
                return new ResponseEntity<>("Trang không tồn tại", HttpStatus.NOT_FOUND);
            }

            int pageNum = Math.max(1, pageNo.orElse(1));
            int pageSize = Math.min(Math.max(limit.orElse(10), 1), 100);
            String kw = search.map(String::trim).orElse("");
            String normType = accountType == null ? "all" : accountType.trim().toLowerCase();
            String normDate = lockDate == null ? "all" : lockDate.trim().toLowerCase();
            String normSort = sortBy == null ? "NEWEST" : sortBy.trim().toUpperCase();

            // Scalar projection avoids putting lazy Account$HibernateProxy into Hibernate's L1 cache
            List<Object[]> lockReasonRows = lockReasonRepository.findAllReasonSummaries();
            Map<String, String> accountLockReasons = new HashMap<>();
            Map<String, Date> accountLockDates = new HashMap<>();
            for (Object[] row : lockReasonRows) {
                String accId = (String) row[0];
                String reason = (String) row[1];
                Date createdAt = (Date) row[2];
                if (accId == null) continue;
                Date existingDate = accountLockDates.get(accId);
                boolean isNewer = existingDate == null || (createdAt != null && !createdAt.before(existingDate));
                if (isNewer) {
                    if (reason != null && !reason.isBlank()) {
                        accountLockReasons.put(accId, reason);
                    }
                    if (createdAt != null) {
                        accountLockDates.put(accId, createdAt);
                    }
                } else if (!accountLockReasons.containsKey(accId) && reason != null && !reason.isBlank()) {
                    accountLockReasons.put(accId, reason);
                }
            }

            Set<String> customerRoleNames = Set.of("USER", "CUSTOMER", "GUEST", "VIP");
            Sort sort = Sort.by(Sort.Order.desc("createdDate"));
            Pageable pageable = PageRequest.of(pageNum - 1, pageSize, sort);
            boolean hasCustomQuery = !kw.isEmpty()
                    || !"all".equals(normType)
                    || !"all".equals(normDate)
                    || !"NEWEST".equals(normSort);

            Page<Account> page;
            if (hasCustomQuery) {
                long nowMs = System.currentTimeMillis();
                List<Account> allLocked = accountDao
                        .findByStatusExcludingRole(0, ERole.ADMIN, PageRequest.of(0, 10000, sort))
                        .getContent();
                List<Account> filtered = new ArrayList<>(allLocked.stream()
                        .filter(acc -> {
                            boolean isStaff = acc.getRoles() != null && acc.getRoles().stream()
                                    .anyMatch(r -> r != null && r.getName() != null
                                            && !customerRoleNames.contains(r.getName().name().toUpperCase()));
                            if ("staff".equals(normType) && !isStaff) return false;
                            if ("users".equals(normType) && isStaff) return false;
                            return true;
                        })
                        .filter(acc -> {
                            if ("all".equals(normDate)) return true;
                            Date d = accountLockDates.getOrDefault(acc.getId(), acc.getCreatedDate());
                            if (d == null) return false;
                            long diffDays = (nowMs - d.getTime()) / (1000L * 60 * 60 * 24);
                            return switch (normDate) {
                                case "today" -> diffDays <= 0;
                                case "week" -> diffDays <= 7;
                                case "month" -> diffDays <= 30;
                                default -> true;
                            };
                        })
                        .filter(acc -> kw.isEmpty() || VietnameseSearchUtil.matchesAny(
                                kw,
                                acc.getId(),
                                acc.getFullname(),
                                acc.getEmail(),
                                acc.getPhone(),
                                acc.getAddress(),
                                accountLockReasons.get(acc.getId())))
                        .toList());

                if ("NAME_ASC".equals(normSort)) {
                    filtered.sort(Comparator.comparing(acc ->
                            VietnameseSearchUtil.normalize(acc.getFullname() != null ? acc.getFullname() : acc.getId())));
                } else {
                    Comparator<Account> byLockDate = Comparator.comparing(acc -> {
                        Date d = accountLockDates.getOrDefault(acc.getId(), acc.getCreatedDate());
                        return d != null ? d.getTime() : 0L;
                    });
                    filtered.sort("OLDEST".equals(normSort) ? byLockDate : byLockDate.reversed());
                }

                page = VietnameseSearchUtil.toPage(filtered, pageable);
            } else {
                page = accountDao.findByStatusExcludingRole(0, ERole.ADMIN, pageable);
            }

            List<Map<String, Object>> result = new ArrayList<>();
            for (Account account : page.getContent()) {
                Account unwrapped = (Account) Hibernate.unproxy(account);
                Map<String, Object> accountInfo = new HashMap<>();
                accountInfo.put("account", unwrapped);
                accountInfo.put("lockReason", accountLockReasons.get(unwrapped.getId()));
                accountInfo.put("lockDate", accountLockDates.get(unwrapped.getId()));
                result.add(accountInfo);
            }

            ResponseDTO<Map<String, Object>> responseDTO = new ResponseDTO<>();
            responseDTO.setData(result);
            responseDTO.setTotalItems(page.getTotalElements());
            responseDTO.setTotalPages(page.getTotalPages());

            return ResponseEntity.ok(responseDTO);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Không thể tải danh sách tài khoản bị khóa."));
        }
    }


    @Transactional
    @PutMapping("/lock/{accountId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<?> lockAccount(
            @PathVariable String accountId,
            @RequestBody(required = false) Map<String, String> payload,
            HttpServletRequest request) {
        try {
            String reason = payload != null && payload.get("reason") != null
                    ? payload.get("reason").trim()
                    : "";
            if (reason.isEmpty()) {
                return ResponseEntity.badRequest()
                        .body(new MessageResponse("Vui lòng nhập lý do khóa tài khoản."));
            }
            if (reason.length() > 255) {
                reason = reason.substring(0, 255);
            }

            String currentUserId = getCurrentUserId();
            if (currentUserId != null && currentUserId.equals(accountId)) {
                return ResponseEntity.badRequest()
                        .body(new MessageResponse("Bạn không thể tự khóa tài khoản đang đăng nhập."));
            }

            Optional<Account> accountOpt = accountDao.findByIdWithRoles(accountId);
            if (accountOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(new MessageResponse("Tài khoản không tồn tại."));
            }

            Account account = accountOpt.get();
            if (account.getDeletedAt() != null) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(new MessageResponse("Không thể khóa tài khoản đang nằm trong Thùng rác."));
            }
            if (isAdminAccount(account)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new MessageResponse("Tài khoản quản trị tối cao (ADMIN) được bảo vệ và không thể bị khóa."));
            }
            if (!isCurrentUserStrictAdmin() && isManagerOrHigherAccount(account)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new MessageResponse("Chỉ ADMIN mới có quyền khóa tài khoản Quản lý vận hành (MANAGER)."));
            }
            account.setStatus(0);
            accountDao.save(account);
            // VULN-H02 FIX: Immediately terminate JWTs, RefreshTokens, and SSE streams
            sessionRevocationService.revokeAllSessions(accountId);

            lockReasonRepository.deleteByAccountId(accountId);
            LockReasons lockReason = new LockReasons();
            lockReason.setAccount(account);
            lockReason.setReason(reason);
            lockReason.setCreatedAt(new Date());
            lockReasonRepository.save(lockReason);

            if (currentUserId != null) {
                AuditLogBuilder.logSafely(
                        userHistoryService,
                        currentUserId,
                        request,
                        UserActionType.LOCK_ACCOUNT,
                        "Khóa tài khoản #" + account.getId() + " (" + (account.getFullname() != null ? account.getFullname() : account.getId()) + ")",
                        "Quản lý tài khoản",
                        "Khóa tài khoản",
                        "#" + account.getId() + " — " + (account.getFullname() != null ? account.getFullname() : account.getId()),
                        List.of(AuditLogBuilder.kv("Lý do khóa", reason)),
                        List.of(AuditLogBuilder.diff("Trạng thái", "Hoạt động", "Bị khóa")),
                        1);
            }

            return ResponseEntity.ok(new MessageResponse("Khóa tài khoản thành công."));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Không thể khóa tài khoản lúc này."));
        }
    }

    @Transactional
    @PutMapping("/unlock/{accountId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<?> unlockAccount(@PathVariable String accountId, HttpServletRequest request) {
        try {
            Optional<Account> accountOpt = accountDao.findByIdWithRoles(accountId);
            if (accountOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(new MessageResponse("Tài khoản không tồn tại"));
            }

            Account account = accountOpt.get();
            if (account.getDeletedAt() != null) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(new MessageResponse("Tài khoản đang ở trong Thùng rác. Vui lòng khôi phục từ Thùng rác (chỉ ADMIN)."));
            }
            if (isAdminAccount(account)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new MessageResponse("Tài khoản quản trị tối cao (ADMIN) được bảo vệ."));
            }
            if (!isCurrentUserStrictAdmin() && isManagerOrHigherAccount(account)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new MessageResponse("Chỉ ADMIN mới có quyền mở khóa tài khoản Quản lý vận hành (MANAGER)."));
            }
            account.setStatus(1);
            accountDao.save(account);

            lockReasonRepository.deleteByAccountId(accountId);

            String currentUserId = getCurrentUserId();
            if (currentUserId != null) {
                AuditLogBuilder.logSafely(
                        userHistoryService,
                        currentUserId,
                        request,
                        UserActionType.UNLOCK_ACCOUNT,
                        "Mở khóa tài khoản #" + account.getId() + " (" + (account.getFullname() != null ? account.getFullname() : account.getId()) + ")",
                        "Tài khoản bị khóa",
                        "Mở khóa tài khoản",
                        "#" + account.getId() + " — " + (account.getFullname() != null ? account.getFullname() : account.getId()),
                        null,
                        List.of(AuditLogBuilder.diff("Trạng thái", "Bị khóa", "Hoạt động")),
                        1);
            }

            return ResponseEntity.ok(new MessageResponse("Mở khóa tài khoản thành công"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Không thể mở khóa tài khoản lúc này."));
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

    private boolean isCurrentUserStrictAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }

    private String getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getName())) {
            return auth.getName();
        }
        return null;
    }
}
