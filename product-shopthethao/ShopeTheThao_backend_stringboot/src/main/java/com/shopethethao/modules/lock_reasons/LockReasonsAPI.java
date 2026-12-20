package com.shopethethao.modules.lock_reasons;

import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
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
    

    @GetMapping
    public ResponseEntity<?> getLockedAccounts(
            @RequestParam("page") Optional<Integer> pageNo,
            @RequestParam("limit") Optional<Integer> limit,
            @RequestParam("search") Optional<String> search) {
        try {
            if (pageNo.isPresent() && pageNo.get() == 0) {
                return new ResponseEntity<>("Trang không tồn tại", HttpStatus.NOT_FOUND);
            }
            
            Sort sort = Sort.by(Sort.Order.desc("createdDate"));
            Pageable pageable = PageRequest.of(pageNo.orElse(1) - 1, limit.orElse(10), sort);
            
            Page<Account> page;
            if (search.isPresent() && !search.get().trim().isEmpty()) {
                String kw = search.get().trim();
                List<Account> allLocked = accountDao
                        .findByStatusExcludingRole(0, ERole.ADMIN, PageRequest.of(0, 5000, sort))
                        .getContent();
                List<Account> filtered = allLocked.stream()
                        .filter(acc -> VietnameseSearchUtil.matchesAny(
                                kw,
                                acc.getId(),
                                acc.getFullname(),
                                acc.getEmail(),
                                acc.getPhone(),
                                acc.getAddress()))
                        .toList();
                page = VietnameseSearchUtil.toPage(filtered, pageable);
            } else {
                page = accountDao.findByStatusExcludingRole(0, ERole.ADMIN, pageable);
            }

            // Get all lock reasons
            List<LockReasons> lockReasons = lockReasonRepository.findAll();
            Map<String, String> accountLockReasons = new HashMap<>();
            for (LockReasons lockReason : lockReasons) {
                accountLockReasons.put(lockReason.getAccount().getId(), lockReason.getReason());
            }
            
            List<Map<String, Object>> result = new ArrayList<>();
            for (Account account : page.getContent()) {
                Map<String, Object> accountInfo = new HashMap<>();
                accountInfo.put("account", account);
                accountInfo.put("lockReason", accountLockReasons.get(account.getId()));
                result.add(accountInfo);
            }
            
            ResponseDTO<Map<String, Object>> responseDTO = new ResponseDTO<>();
            responseDTO.setData(result);
            responseDTO.setTotalItems(page.getTotalElements());
            responseDTO.setTotalPages(page.getTotalPages());
            
            return ResponseEntity.ok(responseDTO);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Lỗi hệ thống: " + e.getMessage()));
        }
    }


    @Transactional
    @PutMapping("/lock/{accountId}")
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
            if (isAdminAccount(account)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new MessageResponse("Tài khoản quản trị tối cao (ADMIN) được bảo vệ và không thể bị khóa."));
            }
            account.setStatus(0);
            accountDao.save(account);

            lockReasonRepository.deleteByAccountId(accountId);
            LockReasons lockReason = new LockReasons();
            lockReason.setAccount(account);
            lockReason.setReason(reason);
            lockReason.setCreatedAt(new Date());
            lockReasonRepository.save(lockReason);

            if (currentUserId != null) {
                userHistoryService.logUserActionSafely(
                        currentUserId,
                        UserActionType.LOCK_ACCOUNT,
                        String.format("Khóa tài khoản #%s (%s) — Lý do: %s",
                                account.getId(),
                                account.getFullname() != null ? account.getFullname() : account.getId(),
                                reason),
                        request.getRemoteAddr(),
                        request.getHeader("User-Agent"),
                        1);
            }

            return ResponseEntity.ok(new MessageResponse("Khóa tài khoản thành công."));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Lỗi khi khóa tài khoản: " + e.getMessage()));
        }
    }

    @Transactional
    @PutMapping("/unlock/{accountId}")
    public ResponseEntity<?> unlockAccount(@PathVariable String accountId, HttpServletRequest request) {
        try {
            Optional<Account> accountOpt = accountDao.findByIdWithRoles(accountId);
            if (accountOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(new MessageResponse("Tài khoản không tồn tại"));
            }

            Account account = accountOpt.get();
            if (isAdminAccount(account)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new MessageResponse("Tài khoản quản trị tối cao (ADMIN) được bảo vệ."));
            }
            account.setStatus(1); // Set to active
            accountDao.save(account);

            // Delete lock reasons
            lockReasonRepository.deleteByAccountId(accountId);

            String currentUserId = getCurrentUserId();
            if (currentUserId != null) {
                userHistoryService.logUserActionSafely(
                        currentUserId,
                        UserActionType.UNLOCK_ACCOUNT,
                        String.format("Mở khóa tài khoản #%s (%s)",
                                account.getId(),
                                account.getFullname() != null ? account.getFullname() : account.getId()),
                        request.getRemoteAddr(),
                        request.getHeader("User-Agent"),
                        1);
            }

            return ResponseEntity.ok(new MessageResponse("Mở khóa tài khoản thành công"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Lỗi khi mở khóa tài khoản: " + e.getMessage()));
        }
    }

    private boolean isAdminAccount(Account account) {
        return account != null
                && account.getRoles() != null
                && account.getRoles().stream().anyMatch(r -> r.getName() == ERole.ADMIN);
    }

    private String getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getName())) {
            return auth.getName();
        }
        return null;
    }
}
