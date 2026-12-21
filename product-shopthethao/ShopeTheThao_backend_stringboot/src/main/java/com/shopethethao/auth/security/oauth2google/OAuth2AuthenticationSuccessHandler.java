package com.shopethethao.auth.security.oauth2google;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Issues a single-use, 60-second opaque authorization code in the URL fragment
 * instead of exposing JWTs, refresh tokens, or PII in browser URLs/history.
 */
@Component
public class OAuth2AuthenticationSuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    private static final Logger logger = LoggerFactory.getLogger(OAuth2AuthenticationSuccessHandler.class);

    @Autowired
    private GoogleAuthService googleAuthService;

    @Autowired
    private OAuth2AuthCodeStore authCodeStore;

    @Autowired
    private HttpCookieOAuth2AuthorizationRequestRepository authorizationRequestRepository;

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
            authorizationRequestRepository.removeAuthorizationRequestCookies(request, response);
            getRedirectStrategy().sendRedirect(request, response, targetUrl);
        } catch (Exception e) {
            logger.error("OAuth2 authentication error: {}", e.getMessage());
            authorizationRequestRepository.removeAuthorizationRequestCookies(request, response);
            String errorUrl = UriComponentsBuilder.fromUriString(frontendUrl + "/login")
                    .queryParam("error", "google_auth_failed")
                    .build()
                    .toUriString();
            getRedirectStrategy().sendRedirect(request, response, errorUrl);
        }
    }

    protected String determineTargetUrl(HttpServletRequest request, HttpServletResponse response,
            Authentication authentication) {
        String targetUrl = frontendUrl + "/oauth2/redirect";

        String accountId;
        boolean isNewUser;

        if (authentication.getPrincipal() instanceof OAuth2UserPrincipal principal) {
            // Reuses the account already authenticated/registered by CustomOAuth2UserService (no duplicate DB write)
            accountId = principal.getId();
            isNewUser = principal.isNewUser();
        } else if (authentication.getPrincipal() instanceof OAuth2User oauth2User) {
            Map<String, Object> attrs = oauth2User.getAttributes();
            String sub = attrs.get("sub") != null ? String.valueOf(attrs.get("sub")) : null;
            String email = attrs.get("email") != null ? String.valueOf(attrs.get("email")) : null;
            String name = attrs.get("name") != null ? String.valueOf(attrs.get("name")) : null;
            String picture = attrs.get("picture") != null ? String.valueOf(attrs.get("picture")) : null;
            boolean emailVerified = Boolean.TRUE.equals(attrs.get("email_verified"));

            if (sub == null || email == null || !emailVerified) {
                return UriComponentsBuilder.fromUriString(frontendUrl + "/login")
                        .queryParam("error", "unverified_email")
                        .build()
                        .toUriString();
            }

            GoogleAuthService.GoogleAuthResult result = googleAuthService.authenticateOrRegister(
                    new VerifiedGoogleUser(sub, email, name, picture, true));
            accountId = result.account().getId();
            isNewUser = result.isNewUser();
        } else {
            return UriComponentsBuilder.fromUriString(frontendUrl + "/login")
                    .queryParam("error", "invalid_principal")
                    .build()
                    .toUriString();
        }

        String opaqueCode = authCodeStore.issue(accountId, isNewUser);
        return targetUrl + "#code=" + URLEncoder.encode(opaqueCode, StandardCharsets.UTF_8);
    }
}
