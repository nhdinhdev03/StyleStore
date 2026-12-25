package com.shopethethao.auth.security.token;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.shopethethao.auth.otp.util.AccountValidationUtil;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.refreshToken.RefreshToken;
import com.shopethethao.modules.refreshToken.RefreshTokenRepository;
import com.shopethethao.utils.TokenHashUtil;

@Service
public class RefreshTokenService {

    private static final Logger logger = LoggerFactory.getLogger(RefreshTokenService.class);

    @Value("${bezkoder.app.jwtRefreshExpirationMs:3600000}")
    private Long refreshTokenDurationMs;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private AccountDAO accountDAO;

    public record RotationResult(Account account, RefreshToken newRefreshToken) {}

    public Optional<RefreshToken> findByToken(String rawToken) {
        if (rawToken == null || rawToken.trim().isEmpty()) {
            return Optional.empty();
        }
        Optional<RefreshToken> found = refreshTokenRepository
                .findByTokenHashAndRevokedAtIsNull(TokenHashUtil.sha256(rawToken));
        found.ifPresent(rt -> rt.setToken(rawToken));
        return found;
    }

    @Transactional
    public RefreshToken createRefreshToken(String userId) {
        Account account = accountDAO.findById(userId)
                .orElseThrow(() -> new IllegalStateException("Không tìm thấy tài khoản để tạo phiên làm mới."));

        String rawToken = TokenHashUtil.generateOpaqueToken(32);
        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setAccount(account);
        refreshToken.setExpiryDate(Instant.now().plusMillis(refreshTokenDurationMs));
        refreshToken.setTokenHash(TokenHashUtil.sha256(rawToken));
        refreshToken.setTokenFamily(UUID.randomUUID().toString());
        refreshToken.setToken(rawToken);
        RefreshToken saved = refreshTokenRepository.save(refreshToken);
        saved.setToken(rawToken);
        return saved;
    }

    /**
     * Rotates a refresh token atomically under a PESSIMISTIC_WRITE lock.
     * Detects reuse/replay of already-revoked tokens and revokes the entire token family + user sessions.
     */
    @Transactional(noRollbackFor = TokenRefreshException.class)
    public RotationResult rotateRefreshToken(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new TokenRefreshException("Mã làm mới phiên không hợp lệ. Vui lòng đăng nhập lại.");
        }

        byte[] hash = TokenHashUtil.sha256(rawToken);
        RefreshToken existing = refreshTokenRepository.findByTokenHashForUpdate(hash)
                .orElseThrow(() -> new TokenRefreshException("Phiên làm mới không tồn tại. Vui lòng đăng nhập lại."));

        Instant now = Instant.now();
        Account account = existing.getAccount();

        // Replay detection: token was already rotated/revoked -> compromise detected!
        if (existing.getRevokedAt() != null) {
            logger.warn("Refresh token replay detected for account {} (family={}). Revoking all active sessions.",
                    account != null ? account.getId() : "unknown", existing.getTokenFamily());
            if (existing.getTokenFamily() != null && !existing.getTokenFamily().isBlank()) {
                refreshTokenRepository.revokeByTokenFamily(existing.getTokenFamily(), now);
            }
            if (account != null && account.getId() != null) {
                refreshTokenRepository.revokeAllActiveByAccountId(account.getId(), now);
                accountDAO.incrementTokenVersion(account.getId());
            }
            throw new TokenRefreshException("Phát hiện tái sử dụng phiên làm mới bất thường. Toàn bộ phiên đã bị thu hồi, vui lòng đăng nhập lại.");
        }

        if (existing.getExpiryDate() == null || existing.getExpiryDate().isBefore(now)) {
            existing.setRevokedAt(now);
            refreshTokenRepository.save(existing);
            throw new TokenRefreshException("Phiên làm mới đã hết hạn. Vui lòng đăng nhập lại.");
        }

        if (account == null || AccountValidationUtil.isAccountRestricted(account)
                || !Integer.valueOf(1).equals(account.getStatus())
                || !Boolean.TRUE.equals(account.getVerified())) {
            existing.setRevokedAt(now);
            refreshTokenRepository.save(existing);
            if (account != null && AccountValidationUtil.isAccountRestricted(account)) {
                throw new TokenRefreshException(AccountValidationUtil.ACCOUNT_RESTRICTED_MESSAGE);
            }
            throw new TokenRefreshException("Tài khoản đã bị khóa hoặc chưa được xác thực.");
        }

        // Rotate: mint new opaque token in the same family and revoke the old token
        String nextRaw = TokenHashUtil.generateOpaqueToken(32);
        byte[] nextHash = TokenHashUtil.sha256(nextRaw);
        String family = (existing.getTokenFamily() != null && !existing.getTokenFamily().isBlank())
                ? existing.getTokenFamily()
                : UUID.randomUUID().toString();

        existing.setRevokedAt(now);
        existing.setReplacedByHash(nextHash);
        existing.setTokenFamily(family);
        refreshTokenRepository.save(existing);

        RefreshToken nextToken = new RefreshToken();
        nextToken.setAccount(account);
        nextToken.setTokenHash(nextHash);
        nextToken.setTokenFamily(family);
        nextToken.setExpiryDate(now.plusMillis(refreshTokenDurationMs));
        RefreshToken savedNext = refreshTokenRepository.save(nextToken);
        savedNext.setToken(nextRaw);

        return new RotationResult(account, savedNext);
    }

    @Transactional
    public String revokeByRawTokenAndGetUserId(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            return null;
        }
        Optional<RefreshToken> found = refreshTokenRepository.findByTokenHash(TokenHashUtil.sha256(rawToken));
        if (found.isEmpty()) {
            return null;
        }
        RefreshToken rt = found.get();
        Instant now = Instant.now();
        if (rt.getTokenFamily() != null && !rt.getTokenFamily().isBlank()) {
            refreshTokenRepository.revokeByTokenFamily(rt.getTokenFamily(), now);
        } else if (rt.getRevokedAt() == null) {
            rt.setRevokedAt(now);
            refreshTokenRepository.save(rt);
        }
        return rt.getAccount() != null ? rt.getAccount().getId() : null;
    }

    @Transactional
    public int revokeAllForAccountId(String userId) {
        if (userId == null || userId.isBlank()) {
            return 0;
        }
        return refreshTokenRepository.revokeAllActiveByAccountId(userId, Instant.now());
    }

    @Transactional
    public int deleteByAccountId(String userId) {
        if (userId == null || userId.isBlank()) {
            return 0;
        }
        return accountDAO.findById(userId)
                .map(refreshTokenRepository::deleteByAccount)
                .orElse(0);
    }

    public long getRefreshTokenDurationMs() {
        return refreshTokenDurationMs != null ? refreshTokenDurationMs : 3600000L;
    }
}
