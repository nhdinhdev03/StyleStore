package com.shopethethao.auth.security.token;

import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Bounded in-memory active session cache (replaces insecure ObjectInputStream temp-file serialization).
 * Authoritative multi-instance & restart-safe revocation is enforced via DB Accounts.token_version.
 */
@Component
public class TokenManager {

    private static final Logger logger = LoggerFactory.getLogger(TokenManager.class);
    private static final int MAX_ENTRIES = 10_000;

    private final ConcurrentHashMap<String, TokenInfo> tokenStore = new ConcurrentHashMap<>();

    public void saveToken(String username, String token, long expirationTime) {
        if (username == null || username.isBlank() || token == null || token.isBlank()) {
            return;
        }
        if (tokenStore.size() >= MAX_ENTRIES) {
            pruneExpired();
        }
        tokenStore.put(username, new TokenInfo(token, expirationTime));
    }

    public String getToken(String username) {
        if (username == null) {
            return null;
        }
        TokenInfo info = tokenStore.get(username);
        if (info == null) {
            return null;
        }
        if (System.currentTimeMillis() > info.expirationTime) {
            tokenStore.remove(username);
            return null;
        }
        return info.token;
    }

    public String removeAndReturnToken(String username) {
        if (username == null) {
            return null;
        }
        TokenInfo removed = tokenStore.remove(username);
        return removed != null ? removed.token : null;
    }

    public void removeToken(String username) {
        if (username != null) {
            tokenStore.remove(username);
        }
    }

    public void removeAllTokensForUser(String username) {
        removeToken(username);
    }

    private void pruneExpired() {
        long now = System.currentTimeMillis();
        tokenStore.entrySet().removeIf(e -> e.getValue().expirationTime < now);
        if (tokenStore.size() >= MAX_ENTRIES) {
            Iterator<Map.Entry<String, TokenInfo>> it = tokenStore.entrySet().iterator();
            int drop = MAX_ENTRIES / 5;
            while (it.hasNext() && drop-- > 0) {
                it.next();
                it.remove();
            }
            logger.debug("Pruned oldest in-memory session cache entries");
        }
    }

    public static final class TokenInfo {
        public final String token;
        public final long expirationTime;

        public TokenInfo(String token, long expirationTime) {
            this.token = token;
            this.expirationTime = expirationTime;
        }
    }
}
