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

        // 2. Existing account with same verified email -> safe account linking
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
            existing.setGoogleId(googleId);
            existing.setVerified(true);
            existing.setAuthProvider(existing.getHasPassword() ? "LOCAL_GOOGLE" : "GOOGLE");
            fillMissingProfileFields(existing, verified);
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
            // Concurrent first-login race condition: re-fetch existing record
            Optional<Account> raceMatch = accountDAO.findByGoogleIdWithRoles(googleId)
                    .or(() -> accountDAO.findByEmailWithRoles(email));
            if (raceMatch.isPresent()) {
                Account existing = raceMatch.get();
                assertAccountUsable(existing);
                return new GoogleAuthResult(existing, false);
            }
            throw ex;
        }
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
