package com.shopethethao.utils;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

public final class TokenHashUtil {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private TokenHashUtil() {
    }

    public static String generateOpaqueToken(int numBytes) {
        byte[] bytes = new byte[Math.max(16, numBytes)];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public static byte[] sha256(String raw) {
        if (raw == null) {
            throw new IllegalArgumentException("Input to hash cannot be null");
        }
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return digest.digest(raw.trim().getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm not available", e);
        }
    }

    public static byte[] hmacSha256(String pepper, String contextAndValue) {
        if (pepper == null || pepper.isBlank()) {
            throw new IllegalArgumentException("HMAC pepper cannot be blank");
        }
        if (contextAndValue == null) {
            throw new IllegalArgumentException("Input to HMAC cannot be null");
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            SecretKeySpec keySpec = new SecretKeySpec(pepper.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
            mac.init(keySpec);
            return mac.doFinal(contextAndValue.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("HmacSHA256 not available", e);
        }
    }

    public static byte[] hashOtp(String pepper, String accountId, String purpose, String rawOtp) {
        String cleanOtp = rawOtp == null ? "" : rawOtp.trim();
        String normalizedAccount = accountId == null ? "" : accountId.trim().toLowerCase();
        String normalizedPurpose = purpose == null ? "" : purpose.trim().toUpperCase();
        return hmacSha256(pepper, normalizedAccount + ":" + normalizedPurpose + ":" + cleanOtp);
    }

    public static boolean constantTimeEquals(byte[] expected, String candidateRaw) {
        if (expected == null || candidateRaw == null) {
            return false;
        }
        return MessageDigest.isEqual(expected, sha256(candidateRaw));
    }

    public static boolean constantTimeEqualsBytes(byte[] expected, byte[] candidate) {
        if (expected == null || candidate == null) {
            return false;
        }
        return MessageDigest.isEqual(expected, candidate);
    }
}
