package com.shopethethao.auth.security.oauth2google;

import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

import com.shopethethao.utils.TokenHashUtil;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Service;

import com.shopethethao.auth.otp.util.InvalidCredentialsException;

@Service
public class GoogleIdTokenVerifierService {

    private static final Logger logger = LoggerFactory.getLogger(GoogleIdTokenVerifierService.class);
    private static final String GOOGLE_JWK_SET_URI = "https://www.googleapis.com/oauth2/v3/certs";
    private static final Set<String> VALID_ISSUERS = Set.of(
            "https://accounts.google.com",
            "accounts.google.com");

    private static final int MAX_REPLAY_ENTRIES = 10_000;
    private final String googleClientId;
    private final ConcurrentHashMap<String, Long> consumedTokenHashes = new ConcurrentHashMap<>();
    private volatile JwtDecoder jwtDecoder;

    @Autowired
    public GoogleIdTokenVerifierService(
            @Value("${spring.security.oauth2.client.registration.google.client-id:}") String googleClientId) {
        this.googleClientId = googleClientId != null ? googleClientId.trim() : "";
    }

    // Constructor for offline unit testing with stub/mock JwtDecoder
    public GoogleIdTokenVerifierService(String googleClientId, JwtDecoder customDecoder) {
        this.googleClientId = googleClientId != null ? googleClientId.trim() : "";
        this.jwtDecoder = customDecoder;
    }

    public boolean isConfigured() {
        return !googleClientId.isEmpty() && !"placeholder".equalsIgnoreCase(googleClientId);
    }

    public String getConfiguredClientId() {
        return isConfigured() ? googleClientId : "";
    }

    public VerifiedGoogleUser verify(String idToken) {
        if (!isConfigured()) {
            throw new IllegalStateException("Đăng nhập Google chưa được cấu hình trên máy chủ.");
        }
        if (idToken == null || idToken.trim().isEmpty()) {
            throw new IllegalArgumentException("Thiếu mã xác thực Google.");
        }

        Jwt jwt;
        try {
            jwt = getOrBuildDecoder().decode(idToken.trim());
        } catch (JwtException ex) {
            logger.warn("Google ID token verification failed: {}", ex.getMessage());
            throw new InvalidCredentialsException("Mã xác thực Google không hợp lệ hoặc đã hết hạn.");
        }

        // Defense-in-depth explicit claim verification (also enforced in custom JwtDecoder tests)
        String issuer = jwt.getIssuer() != null ? jwt.getIssuer().toString() : jwt.getClaimAsString("iss");
        if (issuer == null || !VALID_ISSUERS.contains(issuer)) {
            logger.warn("Google ID token rejected: invalid issuer");
            throw new InvalidCredentialsException("Nguồn phát hành mã xác thực Google không hợp lệ.");
        }

        List<String> audiences = jwt.getAudience();
        if (audiences == null || !audiences.contains(googleClientId)) {
            logger.warn("Google ID token rejected: audience mismatch");
            throw new InvalidCredentialsException("Mã xác thực Google không khớp với ứng dụng này.");
        }

        String azp = jwt.getClaimAsString("azp");
        if (azp != null && !azp.isBlank() && !googleClientId.equals(azp)) {
            logger.warn("Google ID token rejected: authorized party (azp) mismatch");
            throw new InvalidCredentialsException("Mã xác thực Google không khớp với client đã cấp phép.");
        }

        Boolean emailVerified = jwt.getClaimAsBoolean("email_verified");
        if (!Boolean.TRUE.equals(emailVerified)) {
            throw new InvalidCredentialsException("Email Google chưa được xác minh. Vui lòng xác minh email trước khi đăng nhập.");
        }

        String sub = jwt.getSubject();
        String email = jwt.getClaimAsString("email");
        if (sub == null || sub.isBlank() || email == null || email.isBlank()) {
            throw new InvalidCredentialsException("Thông tin tài khoản Google không đầy đủ.");
        }

        String name = jwt.getClaimAsString("name");
        String picture = jwt.getClaimAsString("picture");

        // Anti-replay: reject reuse of an already-consumed Google ID token during its validity window
        String replayKey = jwt.getId() != null && !jwt.getId().isBlank()
                ? "jti:" + jwt.getId()
                : "h:" + Base64.getUrlEncoder().withoutPadding().encodeToString(TokenHashUtil.sha256(idToken.trim()));
        long expMs = jwt.getExpiresAt() != null
                ? jwt.getExpiresAt().toEpochMilli()
                : Instant.now().plusSeconds(3600).toEpochMilli();
        pruneConsumedTokens();
        if (consumedTokenHashes.putIfAbsent(replayKey, expMs) != null) {
            logger.warn("Rejected replayed Google ID token");
            throw new InvalidCredentialsException("Mã xác thực Google đã được sử dụng. Vui lòng đăng nhập lại.");
        }

        return new VerifiedGoogleUser(
                sub.trim(),
                email.trim().toLowerCase(),
                name != null ? name.trim() : null,
                picture != null ? picture.trim() : null,
                true);
    }

    private void pruneConsumedTokens() {
        long now = System.currentTimeMillis();
        if (consumedTokenHashes.size() >= MAX_REPLAY_ENTRIES) {
            consumedTokenHashes.entrySet().removeIf(e -> e.getValue() < now);
            if (consumedTokenHashes.size() >= MAX_REPLAY_ENTRIES) {
                Iterator<Map.Entry<String, Long>> it = consumedTokenHashes.entrySet().iterator();
                int drop = MAX_REPLAY_ENTRIES / 5;
                while (it.hasNext() && drop-- > 0) {
                    it.next();
                    it.remove();
                }
            }
        }
    }

    protected JwtDecoder getOrBuildDecoder() {
        JwtDecoder current = this.jwtDecoder;
        if (current != null) {
            return current;
        }
        synchronized (this) {
            if (this.jwtDecoder == null) {
                NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(GOOGLE_JWK_SET_URI)
                        .jwsAlgorithm(SignatureAlgorithm.RS256)
                        .build();

                OAuth2TokenValidator<Jwt> timestampValidator = new JwtTimestampValidator(Duration.ofSeconds(60));
                OAuth2TokenValidator<Jwt> issuerValidator = token -> {
                    String iss = token.getIssuer() != null
                            ? token.getIssuer().toString()
                            : token.getClaimAsString("iss");
                    if (iss != null && VALID_ISSUERS.contains(iss)) {
                        return OAuth2TokenValidatorResult.success();
                    }
                    return OAuth2TokenValidatorResult.failure(
                            new OAuth2Error("invalid_issuer", "Invalid Google token issuer", null));
                };
                OAuth2TokenValidator<Jwt> audienceValidator = token -> {
                    List<String> aud = token.getAudience();
                    if (aud != null && aud.contains(googleClientId)) {
                        return OAuth2TokenValidatorResult.success();
                    }
                    return OAuth2TokenValidatorResult.failure(
                            new OAuth2Error("invalid_audience", "Invalid Google token audience", null));
                };

                decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                        timestampValidator, issuerValidator, audienceValidator));
                this.jwtDecoder = decoder;
            }
            return this.jwtDecoder;
        }
    }
}
