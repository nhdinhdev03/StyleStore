package com.shopethethao.auth.security.turnstile;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.Arrays;
import java.util.Base64;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class TurnstileService {

    private static final Logger logger = LoggerFactory.getLogger(TurnstileService.class);
    public static final String SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
    public static final String SITE_ENTRY_ACTION = "site_entry";
    private static final int MAX_TOKEN_LENGTH = 2048;
    private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(4);
    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(8);
    private static final String HMAC_ALGO = "HmacSHA256";

    private final String siteKey;
    private final String secret;
    private final Set<String> expectedHostnames;
    private final long clearanceTtlMinutes;
    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;

    @FunctionalInterface
    public interface SiteverifyCaller {
        String postForm(String formBody) throws Exception;
    }

    private final SiteverifyCaller siteverifyCaller;

    public record ClearanceResult(boolean valid, String token, long expiresAt, String message) {}

    @Autowired
    public TurnstileService(
            @Value("${app.turnstile.site-key:}") String siteKey,
            @Value("${app.turnstile.secret:}") String secret,
            @Value("${app.turnstile.hostnames:localhost,127.0.0.1}") String hostnames,
            @Value("${app.turnstile.clearance-ttl-minutes:30}") long clearanceTtlMinutes,
            ObjectMapper objectMapper) {
        this(siteKey, secret, hostnames, clearanceTtlMinutes, objectMapper, null);
    }

    public TurnstileService(
            String siteKey,
            String secret,
            String hostnames,
            long clearanceTtlMinutes,
            ObjectMapper objectMapper,
            SiteverifyCaller customCaller) {
        this.siteKey = siteKey != null ? siteKey.trim() : "";
        this.secret = secret != null ? secret.trim() : "";
        this.expectedHostnames = Arrays.stream((hostnames != null ? hostnames : "").split(","))
                .map(s -> s.trim().toLowerCase(Locale.ROOT))
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toUnmodifiableSet());
        this.clearanceTtlMinutes = clearanceTtlMinutes > 0 ? clearanceTtlMinutes : 30;
        this.objectMapper = objectMapper != null ? objectMapper : new ObjectMapper();
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(CONNECT_TIMEOUT)
                .build();
        this.siteverifyCaller = customCaller != null ? customCaller : this::defaultPostForm;
    }

    public boolean isEnabled() {
        return !secret.isEmpty()
                && !"placeholder".equalsIgnoreCase(secret)
                && !siteKey.isEmpty()
                && !"placeholder".equalsIgnoreCase(siteKey)
                && !expectedHostnames.isEmpty();
    }

    public String getSiteKey() {
        return isEnabled() ? siteKey : "";
    }

    public long getClearanceTtlMinutes() {
        return clearanceTtlMinutes;
    }

    public ClearanceResult verifySiteEntry(String token, String remoteIp) {
        if (!isEnabled()) {
            long exp = System.currentTimeMillis() + clearanceTtlMinutes * 60_000L;
            return new ClearanceResult(true, "", exp, "Xác minh Turnstile đang tắt.");
        }

        if (token == null) {
            return new ClearanceResult(false, null, 0L, "Thiếu mã xác minh bảo mật.");
        }
        String trimmed = token.trim();
        if (trimmed.isEmpty() || trimmed.length() > MAX_TOKEN_LENGTH) {
            return new ClearanceResult(false, null, 0L, "Mã xác minh bảo mật không hợp lệ.");
        }

        StringBuilder form = new StringBuilder();
        form.append("secret=").append(encode(secret));
        form.append("&response=").append(encode(trimmed));
        String publicIp = filterPublicClientIp(remoteIp);
        if (!publicIp.isEmpty()) {
            form.append("&remoteip=").append(encode(publicIp));
        }

        Map<String, Object> result;
        long startedAt = System.currentTimeMillis();
        try {
            String body = siteverifyCaller.postForm(form.toString());
            logger.debug("Turnstile siteverify completed in {} ms", System.currentTimeMillis() - startedAt);
            if (body == null || body.isBlank()) {
                return new ClearanceResult(false, null, 0L, "Không nhận được phản hồi xác minh từ Cloudflare.");
            }
            result = objectMapper.readValue(body, new TypeReference<Map<String, Object>>() {});
        } catch (Exception ex) {
            logger.warn("Turnstile siteverify request failed after {} ms: {}",
                    System.currentTimeMillis() - startedAt, ex.getClass().getSimpleName());
            return new ClearanceResult(false, null, 0L, "Không thể xác minh bảo mật lúc này. Vui lòng thử lại.");
        }

        boolean success = Boolean.TRUE.equals(result.get("success"));
        String action = result.get("action") != null ? String.valueOf(result.get("action")).trim() : "";
        String hostname = result.get("hostname") != null
                ? String.valueOf(result.get("hostname")).trim().toLowerCase(Locale.ROOT)
                : "";

        if (!success) {
            logger.warn("Turnstile verification rejected by Cloudflare (codes={})", result.get("error-codes"));
            return new ClearanceResult(false, null, 0L, "Xác minh bảo mật không thành công hoặc đã hết hạn. Vui lòng thử lại.");
        }

        if (!SITE_ENTRY_ACTION.equals(action)) {
            logger.warn("Turnstile verification rejected: unexpected action '{}'", action);
            return new ClearanceResult(false, null, 0L, "Hành động xác minh bảo mật không hợp lệ.");
        }

        if (!expectedHostnames.contains(hostname)) {
            logger.warn("Turnstile verification rejected: hostname '{}' not in allowlist", hostname);
            return new ClearanceResult(false, null, 0L, "Tên miền xác minh bảo mật không được phép.");
        }

        long expiresAt = System.currentTimeMillis() + clearanceTtlMinutes * 60_000L;
        String clearanceToken = issueClearanceToken(expiresAt);
        return new ClearanceResult(true, clearanceToken, expiresAt, "Xác minh bảo mật thành công.");
    }

    public ClearanceResult verifyClearanceToken(String clearanceToken) {
        if (!isEnabled()) {
            long exp = System.currentTimeMillis() + clearanceTtlMinutes * 60_000L;
            return new ClearanceResult(true, "", exp, "OK");
        }
        if (clearanceToken == null || clearanceToken.isBlank()) {
            return new ClearanceResult(false, null, 0L, "Chưa xác minh.");
        }
        String[] parts = clearanceToken.trim().split("\\.");
        if (parts.length != 2) {
            return new ClearanceResult(false, null, 0L, "Phiên xác minh không hợp lệ.");
        }
        try {
            byte[] expectedSig = hmacSha256(parts[0].getBytes(StandardCharsets.UTF_8));
            byte[] actualSig = Base64.getUrlDecoder().decode(parts[1]);
            if (!MessageDigest.isEqual(expectedSig, actualSig)) {
                return new ClearanceResult(false, null, 0L, "Phiên xác minh không hợp lệ.");
            }
            String payloadJson = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
            Map<String, Object> payload = objectMapper.readValue(payloadJson, new TypeReference<Map<String, Object>>() {});
            Object expObj = payload.get("exp");
            String act = payload.get("act") != null ? String.valueOf(payload.get("act")) : "";
            long exp = expObj instanceof Number n ? n.longValue() : 0L;
            if (!SITE_ENTRY_ACTION.equals(act) || exp <= System.currentTimeMillis()) {
                return new ClearanceResult(false, null, 0L, "Phiên xác minh đã hết hạn.");
            }
            return new ClearanceResult(true, clearanceToken.trim(), exp, "OK");
        } catch (Exception ex) {
            return new ClearanceResult(false, null, 0L, "Phiên xác minh không hợp lệ.");
        }
    }

    private String issueClearanceToken(long expiresAt) {
        String payloadJson = "{\"act\":\"" + SITE_ENTRY_ACTION + "\",\"exp\":" + expiresAt + "}";
        String payloadB64 = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payloadJson.getBytes(StandardCharsets.UTF_8));
        String sigB64 = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(hmacSha256(payloadB64.getBytes(StandardCharsets.UTF_8)));
        return payloadB64 + "." + sigB64;
    }

    private byte[] hmacSha256(byte[] data) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGO);
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), HMAC_ALGO));
            return mac.doFinal(data);
        } catch (Exception ex) {
            throw new IllegalStateException("HMAC calculation failed", ex);
        }
    }

    private String defaultPostForm(String formBody) throws Exception {
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(SITEVERIFY_URL))
                .timeout(REQUEST_TIMEOUT)
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(formBody, StandardCharsets.UTF_8))
                .build();
        HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
            throw new IllegalStateException("siteverify HTTP " + resp.statusCode());
        }
        return resp.body();
    }

    private static String filterPublicClientIp(String remoteIp) {
        if (remoteIp == null) {
            return "";
        }
        String ip = remoteIp.trim();
        if (ip.isEmpty()
                || "127.0.0.1".equals(ip)
                || "::1".equals(ip)
                || "0:0:0:0:0:0:0:1".equals(ip)
                || "localhost".equalsIgnoreCase(ip)) {
            return "";
        }
        return ip;
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
