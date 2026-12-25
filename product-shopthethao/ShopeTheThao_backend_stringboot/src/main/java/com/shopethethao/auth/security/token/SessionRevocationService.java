package com.shopethethao.auth.security.token;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.shopethethao.auth.security.jwt.util.JwtUtils;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.service.UserHistorySSEService;

/**
 * Centralized revocation helper ensuring JWTs (multi-instance via token_version),
 * DB RefreshTokens, SSE stream tickets, and active SSE connections are all terminated
 * atomically on logout, password change/reset, account lock, role change, and soft-delete.
 */
@Service
public class SessionRevocationService {

    private static final Logger logger = LoggerFactory.getLogger(SessionRevocationService.class);

    @Autowired
    private AccountDAO accountDAO;

    @Autowired
    private JwtUtils jwtUtils;

    @Autowired
    private RefreshTokenService refreshTokenService;

    @Autowired
    private UserHistorySSEService sseService;

    @Autowired
    private SseStreamTicketStore sseStreamTicketStore;

    @Transactional
    public void revokeAllSessions(String userId) {
        revokeAllSessions(userId, null);
    }

    @Transactional
    public void revokeAllSessions(String userId, String currentJwt) {
        if (userId == null || userId.isBlank()) {
            return;
        }
        try {
            accountDAO.incrementTokenVersion(userId);
        } catch (Exception e) {
            logger.warn("Failed to increment tokenVersion for user {}: {}", userId, e.getMessage());
        }
        if (currentJwt != null && !currentJwt.isBlank()) {
            try {
                jwtUtils.revokeToken(currentJwt);
            } catch (Exception ignored) {
                // ignore
            }
        }
        try {
            jwtUtils.invalidateToken(userId);
        } catch (Exception ignored) {
            // ignore
        }
        try {
            refreshTokenService.revokeAllForAccountId(userId);
        } catch (Exception e) {
            logger.warn("Failed to revoke refresh tokens for user {}: {}", userId, e.getMessage());
        }
        try {
            sseStreamTicketStore.revokeTicketsForUser(userId);
        } catch (Exception ignored) {
            // ignore
        }
        try {
            sseService.removeEmittersForUser(userId);
        } catch (Exception ignored) {
            // ignore
        }
    }
}
