package com.shopethethao.utils;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

public final class TokenHashUtil {

    private TokenHashUtil() {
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

    public static boolean constantTimeEquals(byte[] expected, String candidateRaw) {
        if (expected == null || candidateRaw == null) {
            return false;
        }
        return MessageDigest.isEqual(expected, sha256(candidateRaw));
    }
}
