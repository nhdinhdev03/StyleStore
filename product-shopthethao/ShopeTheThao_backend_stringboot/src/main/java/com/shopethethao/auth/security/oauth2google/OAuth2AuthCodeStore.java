package com.shopethethao.auth.security.oauth2google;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

/**
 * Single-use, short-lived opaque authorization code store for OAuth2 redirect handoff.
 * Prevents leaking JWTs, refresh tokens, or PII in browser URLs/fragments/history.
 */
@Component
public class OAuth2AuthCodeStore {

    private static final long CODE_TTL_MS = 60_000L; // 60 seconds
    private static final int MAX_PENDING_CODES = 2000;
    private static final int CODE_BYTE_LENGTH = 32; // 256-bit entropy

    public record PendingAuthCode(String accountId, boolean isNewUser, long expiresAtMs) {
    }

    private final SecureRandom secureRandom = new SecureRandom();
    private final ConcurrentHashMap<String, PendingAuthCode> store = new ConcurrentHashMap<>();

    public String issue(String accountId, boolean isNewUser) {
        if (accountId == null || accountId.isBlank()) {
            throw new IllegalArgumentException("accountId must not be blank");
        }
        evictExpired();
        if (store.size() >= MAX_PENDING_CODES) {
            // Reject new issuance instead of wiping valid users' in-flight OAuth2 handoffs
            throw new IllegalStateException("Hệ thống đang xử lý quá nhiều phiên đăng nhập Google. Vui lòng thử lại sau giây lát.");
        }
        byte[] bytes = new byte[CODE_BYTE_LENGTH];
        secureRandom.nextBytes(bytes);
        String code = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        store.put(code, new PendingAuthCode(accountId, isNewUser, System.currentTimeMillis() + CODE_TTL_MS));
        return code;
    }

    /**
     * Atomically retrieves and deletes the code so replay attempts always fail.
     */
    public Optional<PendingAuthCode> consume(String rawCode) {
        if (rawCode == null || rawCode.length() < 32 || rawCode.length() > 128) {
            return Optional.empty();
        }
        PendingAuthCode entry = store.remove(rawCode.trim());
        if (entry == null) {
            return Optional.empty();
        }
        if (System.currentTimeMillis() > entry.expiresAtMs()) {
            return Optional.empty();
        }
        return Optional.of(entry);
    }

    private void evictExpired() {
        long now = System.currentTimeMillis();
        for (Map.Entry<String, PendingAuthCode> e : store.entrySet()) {
            if (now > e.getValue().expiresAtMs()) {
                store.remove(e.getKey(), e.getValue());
            }
        }
    }
}
