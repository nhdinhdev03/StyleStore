package com.shopethethao.auth.security.oauth2google;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import com.shopethethao.auth.security.jwt.util.JwtUtils;
import com.shopethethao.auth.security.token.RefreshTokenService;
import com.shopethethao.auth.security.token.TokenManager;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.refreshToken.RefreshToken;
import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.service.UserHistoryService;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class OAuth2AuthenticationSuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    private static final Logger logger = LoggerFactory.getLogger(OAuth2AuthenticationSuccessHandler.class);

    @Autowired
    private JwtUtils jwtUtils;

    @Autowired
    private RefreshTokenService refreshTokenService;

    @Autowired
    private GoogleAuthService googleAuthService;

    @Autowired
    private TokenManager tokenManager;

    @Autowired
    private UserHistoryService userHistoryService;

    @Value("${app.frontend.url:http://localhost:3000}")
    private String frontendUrl;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
            Authentication authentication) throws IOException, ServletException {

        try {
            String targetUrl = determineTargetUrl(request, response, authentication);
            if (response.isCommitted()) {
                logger.debug("Response has already been committed. Unable to redirect.");
                return;
            }
            clearAuthenticationAttributes(request);
            getRedirectStrategy().sendRedirect(request, response, targetUrl);
        } catch (Exception e) {
            logger.error("OAuth2 authentication error: {}", e.getMessage());
            String errorUrl = UriComponentsBuilder.fromUriString(frontendUrl + "/Cnhdinh/auth/login")
                    .queryParam("error", "google_auth_failed")
                    .build()
                    .toUriString();
            getRedirectStrategy().sendRedirect(request, response, errorUrl);
        }
    }

    protected String determineTargetUrl(HttpServletRequest request, HttpServletResponse response,
            Authentication authentication) {
        String targetUrl = frontendUrl + "/oauth2/redirect";

        if (!(authentication.getPrincipal() instanceof OAuth2User oauth2User)) {
            return UriComponentsBuilder.fromUriString(frontendUrl + "/Cnhdinh/auth/login")
                    .queryParam("error", "invalid_principal")
                    .build()
                    .toUriString();
        }

        Map<String, Object> attrs = oauth2User.getAttributes();
        String sub = attrs.get("sub") != null ? String.valueOf(attrs.get("sub")) : null;
        String email = attrs.get("email") != null ? String.valueOf(attrs.get("email")) : null;
        String name = attrs.get("name") != null ? String.valueOf(attrs.get("name")) : null;
        String picture = attrs.get("picture") != null ? String.valueOf(attrs.get("picture")) : null;
        boolean emailVerified = Boolean.TRUE.equals(attrs.get("email_verified"));

        if (sub == null || email == null || !emailVerified) {
            return UriComponentsBuilder.fromUriString(frontendUrl + "/Cnhdinh/auth/login")
                    .queryParam("error", "unverified_email")
                    .build()
                    .toUriString();
        }

        GoogleAuthService.GoogleAuthResult result = googleAuthService.authenticateOrRegister(
                new VerifiedGoogleUser(sub, email, name, picture, true));
        Account account = result.account();

        String jwt = jwtUtils.generateTokenFromUsername(account.getId());
        RefreshToken refreshToken = refreshTokenService.createRefreshToken(account.getId());
        tokenManager.saveToken(account.getId(), jwt,
                System.currentTimeMillis() + jwtUtils.getJwtExpirationMs());

        List<String> roles = account.getRoles() != null
                ? account.getRoles().stream()
                        .map(r -> r.getName().name())
                        .collect(Collectors.toList())
                : List.of("USER");

        if (result.isNewUser()) {
            userHistoryService.logUserActionSafely(
                    account.getId(),
                    UserActionType.SIGNUP,
                    String.format("""
                            Đăng ký tài khoản mới qua Google OAuth
                            Chi tiết:
                            - Phương thức: Google OAuth
                            - ID: %s
                            - Họ tên: %s
                            - Email: %s
                            - Vai trò: %s""",
                            account.getId(),
                            account.getFullname() != null ? account.getFullname() : account.getId(),
                            account.getEmail() != null ? account.getEmail() : "Chưa cập nhật",
                            String.join(", ", roles)),
                    request.getRemoteAddr(),
                    request.getHeader("User-Agent"),
                    1);
        }

        userHistoryService.logUserActionSafely(
                account.getId(),
                UserActionType.LOGIN,
                String.format("""
                        Đăng nhập thành công qua Google OAuth
                        Chi tiết:
                        - Phương thức: Google OAuth
                        - ID: %s
                        - Họ tên: %s
                        - Email: %s
                        - Vai trò: %s""",
                        account.getId(),
                        account.getFullname() != null ? account.getFullname() : account.getId(),
                        account.getEmail() != null ? account.getEmail() : "Chưa cập nhật",
                        String.join(", ", roles)),
                request.getRemoteAddr(),
                request.getHeader("User-Agent"),
                1);

        // Pass tokens in URL fragment (#...) instead of query string so they are not sent in Referer/server logs
        StringBuilder fragment = new StringBuilder();
        fragment.append("token=").append(encode(jwt));
        fragment.append("&refreshToken=").append(encode(refreshToken != null ? refreshToken.getToken() : ""));
        fragment.append("&userId=").append(encode(account.getId()));
        fragment.append("&email=").append(encode(account.getEmail()));
        fragment.append("&name=").append(encode(account.getFullname() != null ? account.getFullname() : ""));
        fragment.append("&image=").append(encode(account.getImage() != null ? account.getImage() : ""));
        fragment.append("&roles=").append(encode(String.join(",", roles)));
        fragment.append("&authProvider=").append(encode(account.getAuthProvider() != null ? account.getAuthProvider() : "GOOGLE"));
        fragment.append("&isNewUser=").append(result.isNewUser());

        return targetUrl + "#" + fragment;
    }

    private String encode(String value) {
        return URLEncoder.encode(value != null ? value : "", StandardCharsets.UTF_8);
    }
}
