package com.shopethethao.auth.security.oauth2google;

import java.io.IOException;
import java.util.Locale;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationFailureHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import com.shopethethao.auth.otp.util.AccountLockedException;
import com.shopethethao.auth.otp.util.AccountValidationUtil;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Cleanly redirects OAuth2 errors back to the frontend login page without leaking
 * internal exception text or leaving the user stranded on the backend port.
 */
@Component
public class OAuth2AuthenticationFailureHandler extends SimpleUrlAuthenticationFailureHandler {

    private static final Logger logger = LoggerFactory.getLogger(OAuth2AuthenticationFailureHandler.class);

    @Autowired
    private HttpCookieOAuth2AuthorizationRequestRepository authorizationRequestRepository;

    @Value("${app.frontend.url:http://localhost:3000}")
    private String frontendUrl;

    @Override
    public void onAuthenticationFailure(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException exception) throws IOException, ServletException {
        authorizationRequestRepository.removeAuthorizationRequestCookies(request, response);

        String errorCode = classifyError(exception);
        logger.warn("OAuth2 authentication failed (code={}): {}", errorCode,
                exception != null ? exception.getMessage() : "unknown");

        String targetUrl = UriComponentsBuilder.fromUriString(frontendUrl + "/login")
                .queryParam("error", errorCode)
                .build()
                .toUriString();
        getRedirectStrategy().sendRedirect(request, response, targetUrl);
    }

    private String classifyError(AuthenticationException exception) {
        if (exception == null) {
            return "google_auth_failed";
        }
        for (Throwable t = exception; t != null; t = t.getCause()) {
            if (t instanceof AccountLockedException ale) {
                return AccountValidationUtil.ACCOUNT_RESTRICTED_CODE.equals(ale.getCode())
                        ? "account_restricted"
                        : "account_locked";
            }
            String msg = t.getMessage() != null ? t.getMessage().toLowerCase(Locale.ROOT) : "";
            if (msg.contains("xác minh") || msg.contains("verified")) {
                return "unverified_email";
            }
            if (msg.contains("hạn chế")) {
                return "account_restricted";
            }
            if (msg.contains("khóa") || msg.contains("vô hiệu")) {
                return "account_locked";
            }
            if (msg.contains("liên kết")) {
                return "google_email_conflict";
            }
        }
        return "google_auth_failed";
    }
}
