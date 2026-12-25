package com.shopethethao.auth.security.oauth2google;

import java.time.LocalDateTime;
import java.util.Date;
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.shopethethao.auth.otp.util.AccountLockedException;
import com.shopethethao.auth.otp.util.AccountValidationUtil;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.role.ERole;
import com.shopethethao.modules.role.Role;
import com.shopethethao.modules.role.RoleDAO;

@Service
public class GoogleAuthService {

    private static final Logger logger = LoggerFactory.getLogger(GoogleAuthService.class);

    public record GoogleAuthResult(Account account, boolean isNewUser) {
    }

    @Autowired
    private AccountDAO accountDAO;

    @Autowired
    private RoleDAO roleRepository;

    @Transactional
    public GoogleAuthResult authenticateOrRegister(VerifiedGoogleUser verified) {
        String googleId = verified.googleId().trim();
        String email = verified.email().trim().toLowerCase();

        // 1. Existing Google-linked account (lookup by immutable Google sub)
        Optional<Account> byGoogleId = accountDAO.findByGoogleIdWithRoles(googleId);
        if (byGoogleId.isPresent()) {
            Account existing = byGoogleId.get();
            assertAccountUsable(existing);
            fillMissingProfileFields(existing, verified);
            existing.setLastLogin(LocalDateTime.now());
            existing.setUpdatedDate(new Date());
            Account saved = accountDAO.save(existing);
            logger.info("Google login matched existing google_id for account: {}", saved.getId());
            return new GoogleAuthResult(saved, false);
        }

        // 2. Existing account with same verified email -> hardened linking (prevents Pre-ATO & privileged takeover)
        Optional<Account> byEmail = accountDAO.findByEmailWithRoles(email);
        if (byEmail.isPresent()) {
            Account existing = byEmail.get();
            if (existing.getGoogleId() != null
                    && !existing.getGoogleId().isBlank()
                    && !existing.getGoogleId().equals(googleId)) {
                throw new IllegalStateException(
                        "Email này đã được liên kết với một tài khoản Google khác.");
            }
            assertAccountUsable(existing);

            // Prevent silent OAuth auto-linking onto privileged accounts (ADMIN / MANAGER / STAFF)
            if (isPrivilegedAccount(existing)) {
                throw new IllegalStateException(
                        "Tài khoản quản trị/nhân viên phải đăng nhập bằng mật khẩu chính thức và không tự động liên kết Google.");
            }

            // VULN-H04 Pre-ATO mitigation: if the matching local account was NEVER verified,
            // wipe any attacker-planted local password & profile data before activating via Google.
            if (!Boolean.TRUE.equals(existing.getVerified())) {
                existing.setPassword(Account.OAUTH_ONLY_PASSWORD_PREFIX + UUID.randomUUID());
                existing.setAuthProvider("GOOGLE");
                if (verified.fullName() != null && !verified.fullName().isBlank()) {
                    existing.setFullname(truncate(verified.fullName(), 100));
                }
                if (verified.avatarUrl() != null && !verified.avatarUrl().isBlank()) {
                    existing.setImage(truncate(verified.avatarUrl(), 1000));
                }
                existing.setPhone(null);
            } else {
                existing.setAuthProvider(existing.getHasPassword() ? "LOCAL_GOOGLE" : "GOOGLE");
                fillMissingProfileFields(existing, verified);
            }

            existing.setGoogleId(googleId);
            existing.setVerified(true);
            existing.setLastLogin(LocalDateTime.now());
            existing.setUpdatedDate(new Date());
            Account saved = accountDAO.save(existing);
            logger.info("Safely linked Google account to existing email account: {}", saved.getId());
            return new GoogleAuthResult(saved, false);
        }

        // 3. First-time Google Sign-Up
        Account created = buildNewGoogleAccount(googleId, email, verified);
        try {
            Account saved = accountDAO.saveAndFlush(created);
            logger.info("Registered new Google account: {}", saved.getId());
            return new GoogleAuthResult(saved, true);
        } catch (DataIntegrityViolationException ex) {
            // Concurrent first-login race condition: re-fetch ONLY matching googleId or safe unlinked account
            Optional<Account> raceMatch = accountDAO.findByGoogleIdWithRoles(googleId);
            if (raceMatch.isPresent()) {
                Account existing = raceMatch.get();
                assertAccountUsable(existing);
                return new GoogleAuthResult(existing, false);
            }
            Optional<Account> emailMatch = accountDAO.findByEmailWithRoles(email);
            if (emailMatch.isPresent()) {
                Account existing = emailMatch.get();
                if (existing.getGoogleId() != null && !existing.getGoogleId().equals(googleId)) {
                    throw new IllegalStateException("Email này đã được liên kết với một tài khoản Google khác.");
                }
                if (isPrivilegedAccount(existing)) {
                    throw new IllegalStateException("Tài khoản quản trị/nhân viên không hỗ trợ tự động liên kết Google.");
                }
                assertAccountUsable(existing);
                return new GoogleAuthResult(existing, false);
            }
            throw ex;
        }
    }

    private boolean isPrivilegedAccount(Account account) {
        if (account == null || account.getRoles() == null) {
            return false;
        }
        return account.getRoles().stream().anyMatch(r -> {
            if (r == null || r.getName() == null) return false;
            ERole name = r.getName();
            return name == ERole.ADMIN || name == ERole.MANAGER || name == ERole.STAFF;
        });
    }

    private void assertAccountUsable(Account account) {
        if (AccountValidationUtil.isAccountRestricted(account)) {
            throw new AccountLockedException(
                    AccountValidationUtil.ACCOUNT_RESTRICTED_MESSAGE,
                    AccountValidationUtil.ACCOUNT_RESTRICTED_CODE);
        }
        if (account.getStatus() != null && account.getStatus() == 0) {
            throw new AccountLockedException(
                    "Tài khoản của bạn hiện đang bị khóa. Vui lòng liên hệ bộ phận hỗ trợ.");
        }
    }

    private void fillMissingProfileFields(Account account, VerifiedGoogleUser verified) {
        if ((account.getFullname() == null || account.getFullname().isBlank())
                && verified.fullName() != null && !verified.fullName().isBlank()) {
            account.setFullname(truncate(verified.fullName(), 100));
        }
        if ((account.getImage() == null || account.getImage().isBlank())
                && verified.avatarUrl() != null && !verified.avatarUrl().isBlank()) {
            account.setImage(truncate(verified.avatarUrl(), 1000));
        }
    }

    private Account buildNewGoogleAccount(String googleId, String email, VerifiedGoogleUser verified) {
        String generatedId = generateUniqueAccountIdFromEmail(email);
        String defaultName = (verified.fullName() != null && !verified.fullName().isBlank())
                ? verified.fullName().trim()
                : (email.contains("@") ? email.substring(0, email.indexOf('@')) : generatedId);

        Account account = new Account();
        account.setId(generatedId);
        account.setGoogleId(googleId);
        account.setEmail(email);
        account.setFullname(truncate(defaultName, 100));
        account.setImage(verified.avatarUrl() != null ? truncate(verified.avatarUrl(), 1000) : null);
        account.setPhone(null);
        account.setPassword(Account.OAUTH_ONLY_PASSWORD_PREFIX + UUID.randomUUID());
        account.setAuthProvider("GOOGLE");
        account.setStatus(1);
        account.setVerified(true);
        account.setCreatedDate(new Date());
        account.setUpdatedDate(new Date());
        account.setLastLogin(LocalDateTime.now());

        Set<Role> roles = new HashSet<>();
        Role userRole = roleRepository.findByName(ERole.USER)
                .orElseThrow(() -> new IllegalStateException("Không tìm thấy vai trò USER trong hệ thống."));
        roles.add(userRole);
        account.setRoles(roles);
        return account;
    }

    private String generateUniqueAccountIdFromEmail(String email) {
        String local = email.contains("@") ? email.substring(0, email.indexOf('@')) : email;
        String base = local.replaceAll("[^a-zA-Z0-9_]", "").toLowerCase();
        if (base.length() < 3) {
            base = "user_" + base;
        }
        if (base.length() > 40) {
            base = base.substring(0, 40);
        }
        String candidate = base;
        int suffix = 1;
        while (accountDAO.existsById(candidate)) {
            candidate = base + "_" + (1000 + (suffix * 37) % 8999);
            suffix++;
        }
        return candidate;
    }

    private String truncate(String value, int maxLen) {
        if (value == null) return null;
        return value.length() > maxLen ? value.substring(0, maxLen) : value;
    }
}
