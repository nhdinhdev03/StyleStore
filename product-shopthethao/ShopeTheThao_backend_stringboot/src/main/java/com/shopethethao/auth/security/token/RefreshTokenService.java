package com.shopethethao.auth.security.token;

import java.time.Instant;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.refreshToken.RefreshToken;
import com.shopethethao.modules.refreshToken.RefreshTokenRepository;
import com.shopethethao.utils.TokenHashUtil;

import jakarta.transaction.Transactional;

@Service
public class RefreshTokenService {
    private static final Logger logger = LoggerFactory.getLogger(RefreshTokenService.class);

    @Value("${bezkoder.app.jwtRefreshExpirationMs}")
    private Long refreshTokenDurationMs;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private AccountDAO dao;

    public Optional<RefreshToken> findByToken(String rawToken) {
        if (rawToken == null || rawToken.trim().isEmpty()) {
            return Optional.empty();
        }
        Optional<RefreshToken> found = refreshTokenRepository
                .findByTokenHashAndRevokedAtIsNull(TokenHashUtil.sha256(rawToken));
        found.ifPresent(rt -> rt.setToken(rawToken));
        return found;
    }

    public RefreshToken createRefreshToken(String userId) {
        Optional<Account> accountOpt = dao.findById(userId);
        if (accountOpt.isEmpty()) {
            logger.warn("Account not found for ID: {}", userId);
            return null;
        }

        try {
            String rawToken = UUID.randomUUID().toString();
            RefreshToken refreshToken = new RefreshToken();
            refreshToken.setAccount(accountOpt.get());
            refreshToken.setExpiryDate(Instant.now().plusMillis(refreshTokenDurationMs));
            refreshToken.setTokenHash(TokenHashUtil.sha256(rawToken));
            refreshToken.setToken(rawToken);
            RefreshToken saved = refreshTokenRepository.save(refreshToken);
            saved.setToken(rawToken);
            return saved;
        } catch (Exception e) {
            logger.error("Error creating refresh token: {}", e.getMessage());
            return null;
        }
    }

    public RefreshToken createRefreshTokenForOAuth2User(String userId, String email, String fullname) {
        Account account = dao.findById(userId).orElseGet(() -> {
            Account newAccount = new Account();
            newAccount.setId(userId);
            newAccount.setEmail(email);
            newAccount.setFullname(fullname);
            newAccount.setVerified(true);
            newAccount.setCreatedDate(new Date());
            newAccount.setPassword(UUID.randomUUID().toString());
            return dao.save(newAccount);
        });

        String rawToken = UUID.randomUUID().toString();
        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setAccount(account);
        refreshToken.setExpiryDate(Instant.now().plusMillis(refreshTokenDurationMs));
        refreshToken.setTokenHash(TokenHashUtil.sha256(rawToken));
        RefreshToken saved = refreshTokenRepository.save(refreshToken);
        saved.setToken(rawToken);
        return saved;
    }

    public RefreshToken verifyExpiration(RefreshToken token) {
        if (token.getRevokedAt() != null || token.getExpiryDate().compareTo(Instant.now()) < 0) {
            refreshTokenRepository.delete(token);
            throw new TokenRefreshException(token.getToken(),
                    "Mã thông báo làm mới đã hết hạn. Vui lòng thực hiện yêu cầu đăng nhập mới");
        }
        return token;
    }

    @Transactional
    public int deleteByAccountId(String userId) {
        return dao.findById(userId)
                .map(refreshTokenRepository::deleteByAccount)
                .orElse(0);
    }
}
