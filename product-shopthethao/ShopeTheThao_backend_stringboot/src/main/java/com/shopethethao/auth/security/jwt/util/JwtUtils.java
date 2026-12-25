package com.shopethethao.auth.security.jwt.util;

import java.security.Key;
import java.util.Date;
import java.util.HashMap;
import java.util.Iterator;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Component;

import com.shopethethao.auth.security.oauth2google.OAuth2UserPrincipal;
import com.shopethethao.auth.security.token.TokenManager;
import com.shopethethao.auth.security.user.entity.UserDetailsImpl;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.SecurityException;
import jakarta.annotation.PostConstruct;
import jakarta.servlet.http.HttpServletRequest;

@Component
public class JwtUtils {

    private static final Logger logger = LoggerFactory.getLogger(JwtUtils.class);
    private static final int MAX_REVOKED_JTIS = 20_000;

    @Value("${bezkoder.app.jwtSecret:}")
    private String jwtSecret;

    @Value("${bezkoder.app.jwtExpirationMs:1800000}")
    private int jwtExpirationMs;

    @Value("${bezkoder.app.jwtClockSkew:30}")
    private long clockSkewSeconds;

    @Value("${app.security.jwt-issuer:stylestore-vn}")
    private String jwtIssuer;

    @Value("${app.security.jwt-audience:stylestore-api}")
    private String jwtAudience;

    @Autowired
    private TokenManager tokenManager;

    @Autowired(required = false)
    private AccountDAO accountDAO;

    // Bounded JTI -> expirationTimeMs revocation table (auto-pruned)
    private final ConcurrentHashMap<String, Long> revokedJtis = new ConcurrentHashMap<>();

    @PostConstruct
    public void init() {
        logger.info("Khởi tạo JwtUtils và xác thực khóa ký JWT");
        validateSecretKey(jwtSecret);
        logger.info("JWT configured: expiration={} ms, issuer={}, audience={}", jwtExpirationMs, jwtIssuer, jwtAudience);
    }

    public void revokeToken(String token) {
        if (token == null || token.isBlank()) {
            return;
        }
        try {
            Claims claims = parseClaimsAllowExpired(token);
            String jti = claims != null ? claims.getId() : null;
            long expMs = (claims != null && claims.getExpiration() != null)
                    ? claims.getExpiration().getTime()
                    : (System.currentTimeMillis() + jwtExpirationMs);
            recordRevokedKey(jti != null && !jti.isBlank() ? jti : token, expMs);
        } catch (Exception e) {
            recordRevokedKey(token, System.currentTimeMillis() + jwtExpirationMs);
        }
    }

    private void recordRevokedKey(String key, long expMs) {
        if (revokedJtis.size() >= MAX_REVOKED_JTIS) {
            long now = System.currentTimeMillis();
            revokedJtis.entrySet().removeIf(e -> e.getValue() < now);
            if (revokedJtis.size() >= MAX_REVOKED_JTIS) {
                Iterator<Map.Entry<String, Long>> it = revokedJtis.entrySet().iterator();
                int drop = MAX_REVOKED_JTIS / 5;
                while (it.hasNext() && drop-- > 0) {
                    it.next();
                    it.remove();
                }
            }
        }
        revokedJtis.put(key, expMs);
    }

    public String generateJwtToken(Authentication authentication) {
        String username;
        Integer tokenVersion = null;

        if (authentication.getPrincipal() instanceof UserDetailsImpl userPrincipal) {
            username = userPrincipal.getUsername();
            tokenVersion = userPrincipal.getTokenVersion();
        } else if (authentication.getPrincipal() instanceof OAuth2UserPrincipal oauth2Principal) {
            username = oauth2Principal.getName();
        } else if (authentication.getPrincipal() instanceof OAuth2User oauth2User) {
            Map<String, Object> attributes = oauth2User.getAttributes();
            username = (String) attributes.getOrDefault("sub",
                    attributes.getOrDefault("email", oauth2User.getName()));
        } else {
            username = authentication.getName();
        }

        int resolvedVersion = tokenVersion != null ? tokenVersion : resolveCurrentTokenVersion(username);
        return generateTokenFromUsername(username, resolvedVersion);
    }

    public String generateTokenFromUsername(String username) {
        return generateTokenFromUsername(username, resolveCurrentTokenVersion(username));
    }

    public String generateTokenFromUsername(String username, int tokenVersion) {
        Date now = new Date();
        Date exp = new Date(now.getTime() + jwtExpirationMs);
        Map<String, Object> claims = new HashMap<>();
        claims.put("tv", tokenVersion);

        String token = Jwts.builder()
                .setClaims(claims)
                .setId(UUID.randomUUID().toString())
                .setIssuer(jwtIssuer)
                .setAudience(jwtAudience)
                .setSubject(username)
                .setIssuedAt(now)
                .setExpiration(exp)
                .signWith(key(), SignatureAlgorithm.HS256)
                .compact();

        if (tokenManager != null) {
            tokenManager.saveToken(username, token, exp.getTime());
        }
        return token;
    }

    private int resolveCurrentTokenVersion(String username) {
        if (accountDAO == null || username == null || username.isBlank()) {
            return 0;
        }
        try {
            return accountDAO.findById(username)
                    .map(Account::getTokenVersion)
                    .orElse(0);
        } catch (Exception e) {
            return 0;
        }
    }

    private Key key() {
        byte[] keyBytes = Decoders.BASE64.decode(jwtSecret);
        return Keys.hmacShaKeyFor(keyBytes);
    }

    private void validateSecretKey(String secret) {
        if (secret == null || secret.isBlank()) {
            throw new SecurityException("JWT_SECRET chưa được cấu hình. Vui lòng thiết lập biến môi trường JWT_SECRET (>= 256-bit Base64).");
        }
        byte[] decoded;
        try {
            decoded = Decoders.BASE64.decode(secret.trim());
        } catch (IllegalArgumentException e) {
            throw new SecurityException("Khóa bí mật JWT không phải định dạng Base64 hợp lệ", e);
        }
        if (decoded.length < 32) {
            throw new SecurityException("Khóa bí mật JWT không đủ độ dài (yêu cầu tối thiểu 32 bytes / 256 bits sau khi giải mã Base64)");
        }
    }

    public String getUserNameFromJwtToken(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(key())
                .requireIssuer(jwtIssuer)
                .requireAudience(jwtAudience)
                .setAllowedClockSkewSeconds(clockSkewSeconds)
                .build()
                .parseClaimsJws(token)
                .getBody()
                .getSubject();
    }

    public String getUserNameAllowExpired(String token) {
        Claims claims = parseClaimsAllowExpired(token);
        return claims != null ? claims.getSubject() : null;
    }

    private Claims parseClaimsAllowExpired(String token) {
        try {
            return Jwts.parserBuilder()
                    .setSigningKey(key())
                    .requireIssuer(jwtIssuer)
                    .requireAudience(jwtAudience)
                    .build()
                    .parseClaimsJws(token)
                    .getBody();
        } catch (ExpiredJwtException e) {
            return e.getClaims();
        }
    }

    public Map<String, Object> validateJwtTokenWithDetails(String authToken) {
        Map<String, Object> result = new HashMap<>();
        result.put("valid", false);
        result.put("requireLogin", false);

        if (authToken == null || authToken.isBlank() || revokedJtis.containsKey(authToken)) {
            result.put("requireLogin", true);
            result.put("message", "Phiên đăng nhập đã kết thúc, vui lòng đăng nhập lại");
            return result;
        }

        try {
            var parser = Jwts.parserBuilder()
                    .setSigningKey(key())
                    .requireIssuer(jwtIssuer)
                    .requireAudience(jwtAudience)
                    .setAllowedClockSkewSeconds(clockSkewSeconds)
                    .build();

            Claims body = parser.parseClaimsJws(authToken).getBody();
            String userId = body.getSubject();
            String jti = body.getId();
            result.put("userId", userId);

            if (jti != null && revokedJtis.containsKey(jti)) {
                result.put("requireLogin", true);
                result.put("message", "Phiên đăng nhập đã bị thu hồi, vui lòng đăng nhập lại");
                return result;
            }

            Date expiration = body.getExpiration();
            Date now = new Date();
            long skewMillis = clockSkewSeconds * 1000L;
            if (expiration == null || expiration.before(new Date(now.getTime() - skewMillis))) {
                if (tokenManager != null) {
                    tokenManager.removeToken(userId);
                }
                result.put("requireLogin", true);
                result.put("message", "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại");
                return result;
            }

            // Never resurrect invalidated tokens if storedToken is absent; only compare when present
            if (tokenManager != null) {
                String storedToken = tokenManager.getToken(userId);
                if (storedToken != null && !storedToken.equals(authToken)) {
                    result.put("requireLogin", true);
                    result.put("message", "Phiên đăng nhập không còn hiệu lực, vui lòng đăng nhập lại");
                    return result;
                }
            }

            Object tvClaim = body.get("tv");
            if (tvClaim instanceof Number num) {
                result.put("tokenVersion", num.intValue());
            } else {
                result.put("tokenVersion", -1);
            }

            result.put("valid", true);
            return result;

        } catch (ExpiredJwtException e) {
            try {
                String userId = e.getClaims().getSubject();
                if (tokenManager != null) {
                    tokenManager.removeToken(userId);
                }
                result.put("userId", userId);
            } catch (Exception ignored) {
                // ignore
            }
            result.put("requireLogin", true);
            result.put("message", "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại");
            return result;
        } catch (Exception e) {
            logger.debug("JWT validation failed: {}", e.getClass().getSimpleName());
            result.put("requireLogin", true);
            result.put("message", "Phiên xác thực không hợp lệ, vui lòng đăng nhập lại");
            return result;
        }
    }

    public boolean validateJwtToken(String authToken) {
        Map<String, Object> details = validateJwtTokenWithDetails(authToken);
        return Boolean.TRUE.equals(details.get("valid"));
    }

    public String getJwtFromRequest(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        if (bearerToken != null && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        return null;
    }

    public int getJwtExpirationMs() {
        return jwtExpirationMs;
    }

    public void invalidateToken(String userId) {
        if (tokenManager != null) {
            String previous = tokenManager.removeAndReturnToken(userId);
            if (previous != null) {
                revokeToken(previous);
            }
        }
    }
}
