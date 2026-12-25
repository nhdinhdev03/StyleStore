package com.shopethethao.modules.payments;

import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Locale;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/**
 * Cryptographic helpers for webhook HMAC-SHA256 signing and constant-time comparison.
 */
public final class PaymentSignatureUtil {

    private static final String HMAC_SHA256 = "HmacSHA256";

    private PaymentSignatureUtil() {
    }

    public static String hmacSha256Hex(String data, String secret) {
        if (data == null || secret == null || secret.isEmpty()) {
            throw new IllegalArgumentException("Data and secret must not be empty.");
        }
        try {
            Mac mac = Mac.getInstance(HMAC_SHA256);
            SecretKeySpec keySpec = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), HMAC_SHA256);
            mac.init(keySpec);
            byte[] digest = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException | InvalidKeyException ex) {
            throw new IllegalStateException("Cannot compute HMAC-SHA256 signature.", ex);
        }
    }

    public static boolean constantTimeEquals(String expected, String actual) {
        if (expected == null || actual == null) {
            return false;
        }
        byte[] a = expected.getBytes(StandardCharsets.UTF_8);
        byte[] b = actual.getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(a, b);
    }

    public static boolean constantTimeEqualsIgnoreCase(String expected, String actual) {
        if (expected == null || actual == null) {
            return false;
        }
        return constantTimeEquals(expected.toLowerCase(Locale.ROOT), actual.toLowerCase(Locale.ROOT));
    }

    /**
     * Verifies SePay HMAC-SHA256 header: X-SePay-Signature: sha256={hex}
     * signed over "{timestamp}.{rawBody}" with replay drift check.
     */
    public static boolean verifySePayHmac(
            String rawBody,
            String timestampHeader,
            String signatureHeader,
            String secret,
            long nowEpochSeconds,
            long maxDriftSeconds) {
        if (isBlank(secret) || isBlank(timestampHeader) || isBlank(signatureHeader) || rawBody == null) {
            return false;
        }
        long ts;
        try {
            ts = Long.parseLong(timestampHeader.trim());
        } catch (NumberFormatException ex) {
            return false;
        }
        long drift = Math.abs(nowEpochSeconds - ts);
        if (drift > Math.max(30L, maxDriftSeconds)) {
            return false;
        }
        String payloadToSign = ts + "." + rawBody;
        String computedHex = hmacSha256Hex(payloadToSign, secret.trim());
        String expectedHeader = "sha256=" + computedHex;
        return constantTimeEqualsIgnoreCase(expectedHeader, signatureHeader.trim());
    }

    /**
     * Verifies SePay API Key header: Authorization: Apikey {key}
     */
    public static boolean verifySePayApiKey(String authorizationHeader, String configuredApiKey) {
        if (isBlank(configuredApiKey) || isBlank(authorizationHeader)) {
            return false;
        }
        String expected = "Apikey " + configuredApiKey.trim();
        return constantTimeEquals(expected, authorizationHeader.trim());
    }

    private static boolean isBlank(String val) {
        return val == null || val.trim().isEmpty();
    }
}
