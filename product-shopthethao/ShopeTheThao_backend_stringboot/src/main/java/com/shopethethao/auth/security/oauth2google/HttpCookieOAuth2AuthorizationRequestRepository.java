package com.shopethethao.auth.security.oauth2google;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.oauth2.client.web.AuthorizationRequestRepository;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Stateless, HMAC-SHA256-signed HttpOnly cookie repository for OAuth2 authorization requests
 * (stores CSRF state and PKCE code_verifier safely under SessionCreationPolicy.STATELESS).
 * Uses strict JSON serialization — never Java ObjectInputStream deserialization.
 */
@Component
public class HttpCookieOAuth2AuthorizationRequestRepository
        implements AuthorizationRequestRepository<OAuth2AuthorizationRequest> {

    private static final Logger logger = LoggerFactory.getLogger(HttpCookieOAuth2AuthorizationRequestRepository.class);
    public static final String OAUTH2_AUTH_REQUEST_COOKIE_NAME = "ss_oauth2_auth_req";
    private static final long COOKIE_EXPIRE_SECONDS = 300L; // 5 minutes
    private static final String HMAC_ALG = "HmacSHA256";

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final byte[] hmacKey;

    public HttpCookieOAuth2AuthorizationRequestRepository(
            @Value("${bezkoder.app.jwtSecret}") String secretMaterial) {
        try {
            MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
            this.hmacKey = sha256.digest(("oauth2-cookie-v1|" + secretMaterial).getBytes(StandardCharsets.UTF_8));
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to initialize OAuth2 cookie HMAC key", ex);
        }
    }

    @Override
    public OAuth2AuthorizationRequest loadAuthorizationRequest(HttpServletRequest request) {
        Cookie cookie = findCookie(request, OAUTH2_AUTH_REQUEST_COOKIE_NAME);
        if (cookie == null || cookie.getValue() == null || cookie.getValue().isBlank()) {
            return null;
        }
        return verifyAndDeserialize(cookie.getValue());
    }

    @Override
    public void saveAuthorizationRequest(
            OAuth2AuthorizationRequest authorizationRequest,
            HttpServletRequest request,
            HttpServletResponse response) {
        if (authorizationRequest == null) {
            deleteCookie(request, response, OAUTH2_AUTH_REQUEST_COOKIE_NAME);
            return;
        }
        String signedValue = serializeAndSign(authorizationRequest);
        if (signedValue == null) {
            return;
        }
        ResponseCookie cookie = ResponseCookie.from(OAUTH2_AUTH_REQUEST_COOKIE_NAME, signedValue)
                .httpOnly(true)
                .secure(isSecureRequest(request))
                .sameSite("Lax")
                .path("/login/oauth2/code")
                .maxAge(COOKIE_EXPIRE_SECONDS)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    @Override
    public OAuth2AuthorizationRequest removeAuthorizationRequest(
            HttpServletRequest request,
            HttpServletResponse response) {
        OAuth2AuthorizationRequest existing = loadAuthorizationRequest(request);
        deleteCookie(request, response, OAUTH2_AUTH_REQUEST_COOKIE_NAME);
        return existing;
    }

    public void removeAuthorizationRequestCookies(HttpServletRequest request, HttpServletResponse response) {
        deleteCookie(request, response, OAUTH2_AUTH_REQUEST_COOKIE_NAME);
    }

    private void deleteCookie(HttpServletRequest request, HttpServletResponse response, String name) {
        ResponseCookie cleared = ResponseCookie.from(name, "")
                .httpOnly(true)
                .secure(isSecureRequest(request))
                .sameSite("Lax")
                .path("/login/oauth2/code")
                .maxAge(0)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cleared.toString());
    }

    private boolean isSecureRequest(HttpServletRequest request) {
        if (request == null) {
            return false;
        }
        if (request.isSecure()) {
            return true;
        }
        String proto = request.getHeader("X-Forwarded-Proto");
        return proto != null && "https".equalsIgnoreCase(proto.split(",")[0].trim());
    }

    private Cookie findCookie(HttpServletRequest request, String name) {
        if (request == null || request.getCookies() == null) {
            return null;
        }
        for (Cookie c : request.getCookies()) {
            if (name.equals(c.getName())) {
                return c;
            }
        }
        return null;
    }

    private String serializeAndSign(OAuth2AuthorizationRequest req) {
        try {
            Map<String, Object> data = new LinkedHashMap<>();
            data.put("exp", System.currentTimeMillis() + (COOKIE_EXPIRE_SECONDS * 1000L));
            data.put("authorizationUri", req.getAuthorizationUri());
            data.put("clientId", req.getClientId());
            data.put("redirectUri", req.getRedirectUri());
            data.put("state", req.getState());
            data.put("authorizationRequestUri", req.getAuthorizationRequestUri());
            data.put("scopes", req.getScopes() != null ? List.copyOf(req.getScopes()) : List.of());
            data.put("additionalParameters", req.getAdditionalParameters());
            data.put("attributes", req.getAttributes());

            byte[] jsonBytes = objectMapper.writeValueAsBytes(data);
            String payload = Base64.getUrlEncoder().withoutPadding().encodeToString(jsonBytes);
            String sig = sign(payload);
            return payload + "." + sig;
        } catch (Exception ex) {
            logger.error("Failed to serialize OAuth2 authorization request cookie: {}", ex.getMessage());
            return null;
        }
    }

    @SuppressWarnings("unchecked")
    private OAuth2AuthorizationRequest verifyAndDeserialize(String cookieValue) {
        try {
            String[] parts = cookieValue.split("\\.");
            if (parts.length != 2) {
                return null;
            }
            String payload = parts[0];
            String providedSig = parts[1];
            String expectedSig = sign(payload);
            if (!MessageDigest.isEqual(
                    providedSig.getBytes(StandardCharsets.UTF_8),
                    expectedSig.getBytes(StandardCharsets.UTF_8))) {
                logger.warn("Rejected tampered OAuth2 state cookie signature.");
                return null;
            }

            byte[] jsonBytes = Base64.getUrlDecoder().decode(payload);
            Map<String, Object> data = objectMapper.readValue(jsonBytes, new TypeReference<>() {});

            Object expRaw = data.get("exp");
            long exp = expRaw instanceof Number n ? n.longValue() : 0L;
            if (System.currentTimeMillis() > exp) {
                return null;
            }

            List<String> scopeList = data.get("scopes") instanceof List<?> rawList
                    ? rawList.stream().map(String::valueOf).toList()
                    : List.of();
            Set<String> scopes = new LinkedHashSet<>(scopeList);

            Map<String, Object> additionalParams = data.get("additionalParameters") instanceof Map<?, ?> m
                    ? (Map<String, Object>) m
                    : Map.of();
            Map<String, Object> attributes = data.get("attributes") instanceof Map<?, ?> m
                    ? (Map<String, Object>) m
                    : Map.of();

            OAuth2AuthorizationRequest.Builder builder = OAuth2AuthorizationRequest.authorizationCode()
                    .authorizationUri((String) data.get("authorizationUri"))
                    .clientId((String) data.get("clientId"))
                    .redirectUri((String) data.get("redirectUri"))
                    .state((String) data.get("state"))
                    .scopes(scopes)
                    .additionalParameters(additionalParams)
                    .attributes(attributes);

            if (data.get("authorizationRequestUri") instanceof String authUri && !authUri.isBlank()) {
                builder.authorizationRequestUri(authUri);
            }
            return builder.build();
        } catch (Exception ex) {
            logger.warn("Invalid OAuth2 authorization request cookie: {}", ex.getMessage());
            return null;
        }
    }

    private String sign(String payload) throws Exception {
        Mac mac = Mac.getInstance(HMAC_ALG);
        mac.init(new SecretKeySpec(hmacKey, HMAC_ALG));
        byte[] digest = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
        return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
    }
}
