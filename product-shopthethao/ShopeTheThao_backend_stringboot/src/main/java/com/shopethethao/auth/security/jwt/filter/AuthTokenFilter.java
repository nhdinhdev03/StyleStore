package com.shopethethao.auth.security.jwt.filter;

import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.shopethethao.auth.otp.util.AccountValidationUtil;
import com.shopethethao.auth.security.jwt.util.JwtUtils;
import com.shopethethao.auth.security.token.SseStreamTicketStore;
import com.shopethethao.auth.security.user.entity.UserDetailsImpl;
import com.shopethethao.auth.security.user.service.UserDetailsServiceImpl;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

public class AuthTokenFilter extends OncePerRequestFilter {

    private static final Logger logger = LoggerFactory.getLogger(AuthTokenFilter.class);
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    @Autowired
    private JwtUtils jwtUtils;

    @Autowired
    private UserDetailsServiceImpl userDetailsService;

    @Autowired
    private SseStreamTicketStore sseStreamTicketStore;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        try {
            if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
                filterChain.doFilter(request, response);
                return;
            }

            // 1. Short-lived single-use SSE ticket authentication strictly on SSE stream paths (no JWT in URL!)
            String path = request.getServletPath();
            if (path != null && path.startsWith("/api/userhistory-sse/stream/")) {
                String ticketParam = request.getParameter("ticket");
                if (StringUtils.hasText(ticketParam)) {
                    String expectedStream = path.contains("admin-activities") ? "ADMIN" : "AUTH";
                    SseStreamTicketStore.TicketPayload payload = sseStreamTicketStore.consumeTicket(ticketParam, expectedStream);
                    if (payload == null) {
                        sendAuthErrorResponse(response, "Vé kết nối SSE không hợp lệ hoặc đã hết hạn.", "SSE_TICKET_INVALID", true);
                        return;
                    }
                    UserDetails userDetails = userDetailsService.loadUserByUsername(payload.userId());
                    if (!verifyActiveAccountAndVersion(userDetails, payload.tokenVersion(), response)) {
                        return;
                    }
                    setAuthentication(userDetails, request);
                    filterChain.doFilter(request, response);
                    return;
                }
            }

            // 2. Standard Authorization: Bearer <JWT> authentication
            String jwt = parseBearerJwt(request);
            if (jwt != null) {
                Map<String, Object> tokenValidation = jwtUtils.validateJwtTokenWithDetails(jwt);
                boolean isValid = Boolean.TRUE.equals(tokenValidation.get("valid"));

                if (isValid) {
                    String username = (String) tokenValidation.get("userId");
                    int tokenVersion = tokenValidation.get("tokenVersion") instanceof Number n ? n.intValue() : -1;
                    UserDetails userDetails = userDetailsService.loadUserByUsername(username);

                    if (!verifyActiveAccountAndVersion(userDetails, tokenVersion, response)) {
                        return;
                    }

                    setAuthentication(userDetails, request);
                } else {
                    if (path != null && path.startsWith("/api/") && !isPublicAuthRefreshOrLogout(path)) {
                        boolean requireLogin = Boolean.TRUE.equals(tokenValidation.get("requireLogin"));
                        String message = (String) tokenValidation.getOrDefault("message", "Token không hợp lệ hoặc đã hết hạn");
                        sendAuthErrorResponse(
                                response,
                                message,
                                requireLogin ? "TOKEN_EXPIRED" : "TOKEN_INVALID",
                                requireLogin);
                        return;
                    }
                }
            }
            filterChain.doFilter(request, response);
        } catch (Exception e) {
            logger.error("Cannot set user authentication: {}", e.getMessage());
            if (!response.isCommitted()) {
                filterChain.doFilter(request, response);
            }
        }
    }

    private boolean isPublicAuthRefreshOrLogout(String path) {
        return "/api/auth/refreshtoken".equals(path) || "/api/auth/logout".equals(path);
    }

    private boolean verifyActiveAccountAndVersion(
            UserDetails userDetails,
            int tokenVersion,
            HttpServletResponse response) throws IOException {
        if (!userDetails.isAccountNonLocked() || !userDetails.isEnabled()) {
            if (userDetails instanceof UserDetailsImpl details && details.isAccountRestricted()) {
                sendAuthErrorResponse(
                        response,
                        AccountValidationUtil.ACCOUNT_RESTRICTED_MESSAGE,
                        AccountValidationUtil.ACCOUNT_RESTRICTED_CODE,
                        true);
                return false;
            }
            sendAuthErrorResponse(
                    response,
                    "Tài khoản đã bị khóa hoặc chưa được xác thực",
                    "ACCOUNT_DISABLED",
                    true);
            return false;
        }

        if (userDetails instanceof UserDetailsImpl details && tokenVersion != details.getTokenVersion()) {
            sendAuthErrorResponse(
                    response,
                    "Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại.",
                    "TOKEN_REVOKED",
                    true);
            return false;
        }
        return true;
    }

    private void setAuthentication(UserDetails userDetails, HttpServletRequest request) {
        UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                userDetails, null, userDetails.getAuthorities());
        authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }

    private void sendAuthErrorResponse(HttpServletResponse response, String message, String code, boolean requireLogin) throws IOException {
        if (response.isCommitted()) {
            return;
        }
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        Map<String, Object> errorResponse = new HashMap<>();
        errorResponse.put("success", false);
        errorResponse.put("status", "UNAUTHORIZED");
        errorResponse.put("message", message);
        errorResponse.put("code", code);
        errorResponse.put("requireLogin", requireLogin);
        errorResponse.put("timestamp", System.currentTimeMillis());

        OBJECT_MAPPER.writeValue(response.getOutputStream(), errorResponse);
    }

    private String parseBearerJwt(HttpServletRequest request) {
        String headerAuth = request.getHeader("Authorization");
        if (StringUtils.hasText(headerAuth) && headerAuth.startsWith("Bearer ")) {
            return headerAuth.substring(7).trim();
        }
        return null;
    }
}
