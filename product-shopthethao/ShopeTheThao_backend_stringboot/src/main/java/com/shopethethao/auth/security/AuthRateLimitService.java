package com.shopethethao.auth.security;

import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Service;

/**
 * Bounded in-memory sliding-window rate limiter & login brute-force guard.
 * Uses remote socket address (never trusting unverified X-Forwarded-For headers)
 * and bounded map capacity to prevent memory exhaustion.
 */
@Service
public class AuthRateLimitService {

    private static final int MAX_BUCKETS = 10_000;
    private static final int MAX_FAILED_LOGIN_ATTEMPTS = 8;
    private static final long LOGIN_LOCKOUT_MS = 10 * 60 * 1000L; // 10 minutes

    private static final class WindowBucket {
        long windowStartMs;
        int count;
        long lastSeenMs;

        WindowBucket(long now) {
            this.windowStartMs = now;
            this.count = 0;
            this.lastSeenMs = now;
        }
    }

    private static final class LoginFailureState {
        int failedCount;
        long lockedUntilMs;
        long lastSeenMs;
    }

    private final ConcurrentHashMap<String, WindowBucket> buckets = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, LoginFailureState> loginFailures = new ConcurrentHashMap<>();

    public boolean allowRequest(String namespace, String key, int maxRequests, long windowMs) {
        if (key == null || key.isBlank()) {
            return true;
        }
        long now = System.currentTimeMillis();
        String compositeKey = namespace + ":" + key.trim().toLowerCase();

        if (buckets.size() >= MAX_BUCKETS) {
            pruneOldBuckets(now, Math.max(windowMs * 2, 120_000L));
        }

        WindowBucket bucket = buckets.computeIfAbsent(compositeKey, k -> new WindowBucket(now));
        synchronized (bucket) {
            bucket.lastSeenMs = now;
            if (now - bucket.windowStartMs >= windowMs) {
                bucket.windowStartMs = now;
                bucket.count = 1;
                return true;
            }
            if (bucket.count >= maxRequests) {
                return false;
            }
            bucket.count++;
            return true;
        }
    }

    /**
     * Enforces minimum cooldown between OTP dispatches for a given account/email.
     */
    public long getRemainingCooldownSeconds(String namespace, String key, long cooldownMs) {
        if (key == null || key.isBlank()) {
            return 0L;
        }
        long now = System.currentTimeMillis();
        String compositeKey = "cd:" + namespace + ":" + key.trim().toLowerCase();
        WindowBucket bucket = buckets.get(compositeKey);
        if (bucket == null) {
            return 0L;
        }
        synchronized (bucket) {
            long elapsed = now - bucket.windowStartMs;
            if (elapsed < cooldownMs) {
                return Math.max(1L, (cooldownMs - elapsed + 999L) / 1000L);
            }
            return 0L;
        }
    }

    public void markCooldown(String namespace, String key) {
        if (key == null || key.isBlank()) {
            return;
        }
        long now = System.currentTimeMillis();
        String compositeKey = "cd:" + namespace + ":" + key.trim().toLowerCase();
        if (buckets.size() >= MAX_BUCKETS) {
            pruneOldBuckets(now, 300_000L);
        }
        buckets.put(compositeKey, new WindowBucket(now));
    }

    public long getLoginLockoutRemainingSeconds(String identifier) {
        if (identifier == null || identifier.isBlank()) {
            return 0L;
        }
        LoginFailureState state = loginFailures.get(identifier.trim().toLowerCase());
        if (state == null) {
            return 0L;
        }
        long now = System.currentTimeMillis();
        synchronized (state) {
            if (state.lockedUntilMs > now) {
                return Math.max(1L, (state.lockedUntilMs - now + 999L) / 1000L);
            }
            return 0L;
        }
    }

    public void recordFailedLogin(String identifier) {
        if (identifier == null || identifier.isBlank()) {
            return;
        }
        long now = System.currentTimeMillis();
        if (loginFailures.size() >= MAX_BUCKETS) {
            loginFailures.entrySet().removeIf(e -> now - e.getValue().lastSeenMs > LOGIN_LOCKOUT_MS * 2);
        }
        LoginFailureState state = loginFailures.computeIfAbsent(identifier.trim().toLowerCase(), k -> new LoginFailureState());
        synchronized (state) {
            state.lastSeenMs = now;
            if (state.lockedUntilMs > 0 && now >= state.lockedUntilMs) {
                state.failedCount = 0;
                state.lockedUntilMs = 0;
            }
            state.failedCount++;
            if (state.failedCount >= MAX_FAILED_LOGIN_ATTEMPTS) {
                state.lockedUntilMs = now + LOGIN_LOCKOUT_MS;
            }
        }
    }

    public void clearFailedLogin(String identifier) {
        if (identifier != null && !identifier.isBlank()) {
            loginFailures.remove(identifier.trim().toLowerCase());
        }
    }

    public void resetAllForTests() {
        buckets.clear();
        loginFailures.clear();
    }

    private void pruneOldBuckets(long now, long maxAgeMs) {
        buckets.entrySet().removeIf(e -> now - e.getValue().lastSeenMs > maxAgeMs);
        if (buckets.size() >= MAX_BUCKETS) {
            Iterator<Map.Entry<String, WindowBucket>> it = buckets.entrySet().iterator();
            int toDrop = MAX_BUCKETS / 5;
            while (it.hasNext() && toDrop-- > 0) {
                it.next();
                it.remove();
            }
        }
    }
}
