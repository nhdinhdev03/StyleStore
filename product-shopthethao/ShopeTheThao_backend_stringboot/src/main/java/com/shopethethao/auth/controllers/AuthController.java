package com.shopethethao.auth.controllers;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.auth.otp.util.AccountLockedException;
import com.shopethethao.auth.otp.util.AccountNotVerifiedException;
import com.shopethethao.auth.otp.util.AccountValidationUtil;
import com.shopethethao.auth.otp.util.EmailUtil;
import com.shopethethao.auth.otp.util.InvalidCredentialsException;
import com.shopethethao.auth.otp.util.OtpUtil;
import com.shopethethao.auth.payload.auth.request.LoginRequest;
import com.shopethethao.auth.payload.auth.request.SignupRequest;
import com.shopethethao.auth.payload.otp.request.NewOtp;
import com.shopethethao.auth.payload.password.request.ChangePasswordRequest;
import com.shopethethao.auth.payload.password.request.ForgotPassword;
import com.shopethethao.auth.payload.response.JwtResponseDTO;
import com.shopethethao.auth.payload.response.MessageResponse;
import com.shopethethao.auth.payload.response.TokenRefreshResponse;
import com.shopethethao.auth.security.AuthRateLimitService;
import com.shopethethao.auth.security.jwt.util.JwtUtils;
import com.shopethethao.auth.security.oauth2google.GoogleAuthService;
import com.shopethethao.auth.security.oauth2google.GoogleIdTokenVerifierService;
import com.shopethethao.auth.security.oauth2google.OAuth2AuthCodeStore;
import com.shopethethao.auth.security.oauth2google.VerifiedGoogleUser;
import com.shopethethao.auth.security.token.RefreshTokenService;
import com.shopethethao.auth.security.token.SessionRevocationService;
import com.shopethethao.auth.security.token.TokenManager;
import com.shopethethao.auth.security.token.TokenRefreshException;
import com.shopethethao.auth.security.user.entity.UserDetailsImpl;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.refreshToken.RefreshToken;
import com.shopethethao.modules.role.ERole;
import com.shopethethao.modules.role.Role;
import com.shopethethao.modules.role.RoleDAO;
import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.modules.verification.Verifications;
import com.shopethethao.modules.verification.VerificationsDAO;
import com.shopethethao.service.UserHistoryService;
import com.shopethethao.utils.TokenHashUtil;

import jakarta.mail.MessagingException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final Logger logger = LoggerFactory.getLogger(AuthController.class);
    public static final String REFRESH_COOKIE_NAME = "ss_refresh_token";
    private static final long OTP_RESEND_COOLDOWN_MS = 60_000L;
    private static final Set<String> RESERVED_ACCOUNT_IDS = Set.of(
            "me", "summary", "get", "all", "anonymoususer", "admin", "system", "root");
    private static final String STRICT_EMAIL_REGEX = "^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$";

    @Value("${app.security.otp-pepper:}")
    private String configuredOtpPepper;

    @Value("${bezkoder.app.jwtSecret:}")
    private String jwtSecretFallback;

    @Autowired
    AccountDAO accountDAO;

    @Autowired
    RoleDAO roleRepository;

    @Autowired
    private VerificationsDAO verificationDAO;

    @Autowired
    PasswordEncoder encoder;

    @Autowired
    JwtUtils jwtUtils;

    @Autowired
    private OtpUtil otpUtil;

    @Autowired
    private EmailUtil emailUtil;

    @Autowired
    TokenManager tokenManager;

    @Autowired
    private RefreshTokenService refreshTokenService;

    @Autowired
    private SessionRevocationService sessionRevocationService;

    @Autowired
    private AuthRateLimitService rateLimitService;

    @Autowired
    private UserHistoryService userHistoryService;

    @Autowired
    private GoogleIdTokenVerifierService googleIdTokenVerifierService;

    @Autowired
    private GoogleAuthService googleAuthService;

    @Autowired
    private OAuth2AuthCodeStore oauth2AuthCodeStore;

    @Autowired
    private PlatformTransactionManager transactionManager;

    private String resolveOtpPepper() {
        if (configuredOtpPepper != null && !configuredOtpPepper.isBlank()) {
            return configuredOtpPepper.trim();
        }
        return "otp-pepper-v2|" + (jwtSecretFallback != null ? jwtSecretFallback : "fallback");
    }

    private byte[] hashOtpForAccount(String accountId, String purpose, String rawOtp) {
        return TokenHashUtil.hashOtp(resolveOtpPepper(), accountId, purpose, rawOtp);
    }

    private void incrementOtpAttemptInNewTx(Long verificationId) {
        if (verificationId == null) return;
        TransactionTemplate tt = new TransactionTemplate(transactionManager);
        tt.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        tt.executeWithoutResult(status -> verificationDAO.incrementAttemptCount(verificationId));
    }

    private boolean isSecureRequest(HttpServletRequest request) {
        if (request == null) return false;
        return request.isSecure();
    }

    private void setRefreshTokenCookie(HttpServletRequest request, HttpServletResponse response, String rawRefreshToken) {
        if (response == null || rawRefreshToken == null || rawRefreshToken.isBlank()) {
            return;
        }
        long maxAgeSec = Math.max(60L, refreshTokenService.getRefreshTokenDurationMs() / 1000L);
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE_NAME, rawRefreshToken)
                .httpOnly(true)
                .secure(isSecureRequest(request))
                .sameSite("Lax")
                .path("/api/auth")
                .maxAge(maxAgeSec)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void clearRefreshTokenCookie(HttpServletRequest request, HttpServletResponse response) {
        if (response == null) return;
        ResponseCookie cleared = ResponseCookie.from(REFRESH_COOKIE_NAME, "")
                .httpOnly(true)
                .secure(isSecureRequest(request))
                .sameSite("Lax")
                .path("/api/auth")
                .maxAge(0)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cleared.toString());
    }

    private String extractRefreshCookie(HttpServletRequest request) {
        if (request == null || request.getCookies() == null) {
            return null;
        }
        for (Cookie c : request.getCookies()) {
            if (REFRESH_COOKIE_NAME.equals(c.getName()) && c.getValue() != null && !c.getValue().isBlank()) {
                return c.getValue().trim();
            }
        }
        return null;
    }

    private boolean isPrivilegedAccount(Account account) {
        if (account == null || account.getRoles() == null) return false;
        return account.getRoles().stream().anyMatch(r -> r != null && r.getName() != null
                && (r.getName() == ERole.ADMIN || r.getName() == ERole.MANAGER || r.getName() == ERole.STAFF));
    }

    @PostMapping("/signin")
    public ResponseEntity<?> authenticateUser(
            @Valid @RequestBody LoginRequest loginRequest,
            HttpServletRequest request,
            HttpServletResponse response) {
        String clientIp = request.getRemoteAddr();
        String rawId = loginRequest.getId() != null ? loginRequest.getId().trim() : "";

        if (!rateLimitService.allowRequest("signin-ip", clientIp, 30, 5 * 60_000L)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Bạn đã gửi quá nhiều yêu cầu đăng nhập. Vui lòng thử lại sau ít phút."));
        }
        long lockoutSec = rateLimitService.getLoginLockoutRemainingSeconds(rawId);
        if (lockoutSec > 0) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Tài khoản tạm thời bị giới hạn đăng nhập do nhập sai nhiều lần. Vui lòng thử lại sau "
                            + ((lockoutSec + 59) / 60) + " phút."));
        }

        try {
            Account account = AccountValidationUtil.findAndValidateAccount(rawId, accountDAO);
            AccountValidationUtil.validateAccount(account, loginRequest.getPassword(), encoder);

            // Single BCrypt verification above — build SecurityContext authentication directly (avoids duplicate BCrypt)
            Account loaded = accountDAO.findByIdWithRoles(account.getId()).orElse(account);
            UserDetailsImpl userDetails = UserDetailsImpl.build(loaded);
            Authentication authentication = new UsernamePasswordAuthenticationToken(
                    userDetails, null, userDetails.getAuthorities());
            SecurityContextHolder.getContext().setAuthentication(authentication);

            rateLimitService.clearFailedLogin(rawId);
            rateLimitService.clearFailedLogin(loaded.getId());
            if (loaded.getEmail() != null) {
                rateLimitService.clearFailedLogin(loaded.getEmail());
            }

            JwtResponseDTO jwtResponse = issueJwtSession(loaded, request, response, "Tài khoản & mật khẩu");
            return ResponseEntity.ok(jwtResponse);

        } catch (UsernameNotFoundException e) {
            rateLimitService.recordFailedLogin(rawId);
            // Uniform 401 message prevents account enumeration
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Tài khoản hoặc mật khẩu không chính xác."));
        } catch (AccountNotVerifiedException e) {
            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse(e.getMessage()));
        } catch (AccountLockedException e) {
            String prefix = AccountValidationUtil.ACCOUNT_RESTRICTED_CODE.equals(e.getCode())
                    ? "Tài khoản đang bị hạn chế: "
                    : "Tài khoản bị khóa: ";
            logFailedLoginSafely(rawId, prefix + e.getMessage(), request);
            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse(e.getMessage(), e.getCode()));
        } catch (InvalidCredentialsException e) {
            rateLimitService.recordFailedLogin(rawId);
            logFailedLoginSafely(rawId, "Sai thông tin đăng nhập", request);
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Tài khoản hoặc mật khẩu không chính xác."));
        } catch (Exception e) {
            logger.error("Lỗi đăng nhập không mong muốn: ", e);
            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Có lỗi xảy ra trong quá trình đăng nhập. Vui lòng thử lại sau."));
        }
    }

    private void logFailedLoginSafely(String identifier, String reason, HttpServletRequest request) {
        if (identifier == null || identifier.trim().isEmpty()) {
            return;
        }
        try {
            String trimmed = identifier.trim();
            Optional<Account> accOpt = accountDAO.findById(trimmed);
            if (accOpt.isEmpty()) {
                accOpt = accountDAO.findByEmail(trimmed.toLowerCase(Locale.ROOT));
            }
            accOpt.ifPresent(acc -> userHistoryService.logUserActionSafely(
                    acc.getId(),
                    UserActionType.LOGIN_FAILED,
                    String.format("""
                            Đăng nhập thất bại
                            Chi tiết:
                            - Phương thức: Tài khoản & mật khẩu
                            - Tài khoản nhập: %s
                            - Email: %s
                            - Lý do: %s""",
                            trimmed,
                            acc.getEmail() != null ? acc.getEmail() : "Chưa cập nhật",
                            reason),
                    request.getRemoteAddr(),
                    request.getHeader("User-Agent"),
                    0));
        } catch (Exception e) {
            logger.debug("Skipped failed login audit log for {}: {}", identifier, e.getMessage());
        }
    }

    private void logSuccessfulLogin(UserDetailsImpl userDetails, List<String> roles, HttpServletRequest request,
            String loginMethod) {
        try {
            String methodLabel = (loginMethod != null && !loginMethod.isBlank())
                    ? loginMethod
                    : "Tài khoản & mật khẩu";
            String displayName = (userDetails.getFullname() != null && !userDetails.getFullname().isBlank())
                    ? userDetails.getFullname()
                    : userDetails.getId();
            String email = (userDetails.getEmail() != null && !userDetails.getEmail().isBlank())
                    ? userDetails.getEmail()
                    : "Chưa cập nhật";
            userHistoryService.logUserAction(
                    userDetails.getId(),
                    UserActionType.LOGIN,
                    String.format("""
                            Đăng nhập thành công qua %s
                            Chi tiết:
                            - Phương thức: %s
                            - ID: %s
                            - Họ tên: %s
                            - Email: %s
                            - Vai trò: %s""",
                            methodLabel,
                            methodLabel,
                            userDetails.getId(),
                            displayName,
                            email,
                            String.join(", ", roles)),
                    request.getRemoteAddr(),
                    request.getHeader("User-Agent"));
        } catch (Exception e) {
            logger.error("Không ghi được log đăng nhập cho người dùng {}: {}",
                    userDetails.getId(), e.getMessage());
        }
    }

    @GetMapping("/google/config")
    public ResponseEntity<?> getGoogleAuthConfig() {
        return ResponseEntity.ok(Map.of(
                "enabled", googleIdTokenVerifierService.isConfigured(),
                "clientId", googleIdTokenVerifierService.getConfiguredClientId()));
    }

    @PostMapping("/oauth2/exchange")
    public ResponseEntity<?> exchangeOAuth2Code(
            @RequestBody(required = false) Map<String, String> payload,
            HttpServletRequest request,
            HttpServletResponse response) {
        if (!rateLimitService.allowRequest("oauth2-exchange", request.getRemoteAddr(), 20, 60_000L)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Quá nhiều yêu cầu xác thực. Vui lòng thử lại sau."));
        }
        String rawCode = payload != null ? payload.get("code") : null;
        Optional<OAuth2AuthCodeStore.PendingAuthCode> pendingOpt = oauth2AuthCodeStore.consume(rawCode);
        if (pendingOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Mã xác thực Google không hợp lệ, đã sử dụng hoặc đã hết hạn."));
        }

        OAuth2AuthCodeStore.PendingAuthCode pending = pendingOpt.get();
        Account account = accountDAO.findByIdWithRoles(pending.accountId()).orElse(null);
        if (AccountValidationUtil.isAccountRestricted(account)) {
            return restrictedAccountResponse();
        }
        if (account == null || !Integer.valueOf(1).equals(account.getStatus())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Tài khoản này hiện đang bị khóa hoặc đã bị vô hiệu hóa."));
        }

        if (pending.isNewUser()) {
            userHistoryService.logUserActionSafely(
                    account.getId(),
                    UserActionType.SIGNUP,
                    "Đăng ký tài khoản mới qua Google OAuth (" + account.getEmail() + ")",
                    request.getRemoteAddr(),
                    request.getHeader("User-Agent"),
                    1);
        }

        JwtResponseDTO jwtResponse = issueJwtSession(account, request, response, "Google OAuth");
        jwtResponse.setAuthProvider(account.getAuthProvider() != null ? account.getAuthProvider() : "GOOGLE");
        jwtResponse.setIsNewUser(pending.isNewUser());
        return ResponseEntity.ok(jwtResponse);
    }

    @PostMapping("/google")
    public ResponseEntity<?> authenticateWithGoogle(
            @RequestBody(required = false) Map<String, String> payload,
            HttpServletRequest request,
            HttpServletResponse response) {
        if (!rateLimitService.allowRequest("google-auth", request.getRemoteAddr(), 20, 60_000L)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Quá nhiều yêu cầu đăng nhập Google. Vui lòng thử lại sau."));
        }
        try {
            String credential = payload != null
                    ? payload.getOrDefault("credential", payload.get("idToken"))
                    : null;

            VerifiedGoogleUser verified = googleIdTokenVerifierService.verify(credential);
            GoogleAuthService.GoogleAuthResult result = googleAuthService.authenticateOrRegister(verified);
            Account account = result.account();

            if (result.isNewUser()) {
                userHistoryService.logUserActionSafely(
                        account.getId(),
                        UserActionType.SIGNUP,
                        "Đăng ký tài khoản mới qua Google (" + account.getEmail() + ")",
                        request.getRemoteAddr(),
                        request.getHeader("User-Agent"),
                        1);
            }

            JwtResponseDTO jwtResponse = issueJwtSession(account, request, response, "Google OAuth");
            jwtResponse.setAuthProvider(account.getAuthProvider() != null ? account.getAuthProvider() : "GOOGLE");
            jwtResponse.setIsNewUser(result.isNewUser());
            return ResponseEntity.ok(jwtResponse);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        } catch (IllegalStateException e) {
            HttpStatus status = e.getMessage() != null && e.getMessage().contains("chưa được cấu hình")
                    ? HttpStatus.SERVICE_UNAVAILABLE
                    : HttpStatus.CONFLICT;
            return ResponseEntity.status(status).body(new MessageResponse(e.getMessage()));
        } catch (InvalidCredentialsException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new MessageResponse(e.getMessage()));
        } catch (AccountLockedException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse(e.getMessage(), e.getCode()));
        } catch (Exception e) {
            logger.error("Unexpected error during Google authentication: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Không thể xác thực bằng Google vào lúc này. Vui lòng thử lại sau."));
        }
    }

    /**
     * Đăng ký siêu gọn chỉ bằng Email + OTP (đã bổ sung @Transactional, rate limit & cooldown).
     */
    @Transactional
    @PostMapping("/signup-email")
    public ResponseEntity<?> registerByEmail(@RequestBody Map<String, String> payload, HttpServletRequest request) {
        if (!rateLimitService.allowRequest("signup-ip", request.getRemoteAddr(), 10, 10 * 60_000L)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Quá nhiều yêu cầu đăng ký. Vui lòng thử lại sau ít phút."));
        }
        try {
            String rawEmail = payload != null ? payload.get("email") : null;
            String email = rawEmail != null ? rawEmail.trim().toLowerCase(Locale.ROOT) : "";
            if (email.isEmpty() || !email.matches(STRICT_EMAIL_REGEX)) {
                return ResponseEntity.badRequest().body(new MessageResponse("Vui lòng nhập địa chỉ email hợp lệ."));
            }

            long cd = rateLimitService.getRemainingCooldownSeconds("otp-signup", email, OTP_RESEND_COOLDOWN_MS);
            if (cd > 0) {
                return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                        .body(new MessageResponse("Vui lòng chờ " + cd + " giây trước khi yêu cầu mã OTP mới."));
            }

            Optional<Account> existingOpt = accountDAO.findByEmail(email);
            Account account;
            if (existingOpt.isPresent()) {
                Account existing = existingOpt.get();
                if (AccountValidationUtil.isAccountRestricted(existing)) {
                    return restrictedAccountResponse();
                }
                if (!Integer.valueOf(1).equals(existing.getStatus())) {
                    return ResponseEntity.status(HttpStatus.FORBIDDEN)
                            .body(new MessageResponse("Tài khoản gắn với email này hiện đã bị khóa."));
                }
                if (Boolean.TRUE.equals(existing.getVerified())) {
                    return ResponseEntity.status(HttpStatus.CONFLICT)
                            .body(new MessageResponse("Email này đã được đăng ký. Vui lòng chuyển sang Đăng nhập."));
                }
                account = existing;
            } else {
                String generatedId = generateUniqueAccountIdFromEmail(email);
                String defaultDisplayName = email.substring(0, email.indexOf('@'));
                if (defaultDisplayName.length() > 100) {
                    defaultDisplayName = defaultDisplayName.substring(0, 100);
                }

                account = new Account();
                account.setId(generatedId);
                account.setEmail(email);
                account.setFullname(defaultDisplayName);
                account.setPhone(null);
                account.setPassword(Account.OTP_ONLY_PASSWORD_PREFIX + UUID.randomUUID());
                account.setStatus(1);
                account.setVerified(false);
                account.setCreatedDate(new Date());
                account.setUpdatedDate(new Date());

                Set<Role> roles = new HashSet<>();
                Role userRole = roleRepository.findByName(ERole.USER)
                        .orElseThrow(() -> new IllegalStateException("Không tìm thấy vai trò USER trong bảng Roles"));
                roles.add(userRole);
                account.setRoles(roles);
                account = accountDAO.save(account);
            }

            // Invalidate previous unused VERIFY_EMAIL OTPs before issuing a fresh code
            verificationDAO.invalidateUnusedByAccountAndPurpose(
                    account.getId(), Verifications.PURPOSE_VERIFY_EMAIL, LocalDateTime.now());

            String otp = otpUtil.generateOtp();
            try {
                emailUtil.sendOtpEmail(email, otp, EmailUtil.OtpEmailType.REGISTER);
            } catch (MessagingException e) {
                logger.error("Không gửi được email OTP tới {}: {}", email, e.getMessage());
                throw new IllegalStateException("SMTP_SEND_FAILED");
            }

            Verifications verifications = new Verifications();
            verifications.setAccount(account);
            verifications.setPurpose(Verifications.PURPOSE_VERIFY_EMAIL);
            verifications.setCodeHash(hashOtpForAccount(account.getId(), Verifications.PURPOSE_VERIFY_EMAIL, otp));
            verifications.setAttemptCount(0);
            verifications.setCreatedAt(LocalDateTime.now());
            verifications.setExpiresAt(LocalDateTime.now().plusMinutes(10));
            verificationDAO.save(verifications);
            rateLimitService.markCooldown("otp-signup", email);

            userHistoryService.logUserAction(
                    account.getId(),
                    UserActionType.SIGNUP,
                    String.format("Yêu cầu đăng ký nhanh qua Email OTP (%s)", email),
                    request.getRemoteAddr(),
                    request.getHeader("User-Agent"));

            return ResponseEntity.ok(Map.of(
                    "message", "Đã gửi mã OTP xác thực đến email của bạn. Vui lòng nhập mã để hoàn tất đăng ký.",
                    "email", account.getEmail(),
                    "requiresOtp", true));
        } catch (IllegalStateException e) {
            if ("SMTP_SEND_FAILED".equals(e.getMessage())) {
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                        .body(new MessageResponse("Không thể gửi mã OTP qua email, vui lòng thử lại sau."));
            }
            logger.error("Đăng ký nhanh bằng email thất bại: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Đăng ký thất bại, vui lòng thử lại sau."));
        } catch (Exception e) {
            logger.error("Đăng ký nhanh bằng email thất bại: ", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Đăng ký thất bại, vui lòng thử lại sau."));
        }
    }

    /**
     * Đăng nhập nhanh bằng Email OTP — Bước 1 (dùng PURPOSE_LOGIN_OTP riêng, chặn ADMIN/MANAGER/STAFF).
     */
    @Transactional
    @PostMapping("/login-otp/request")
    public ResponseEntity<?> requestLoginOtp(@RequestBody Map<String, String> payload, HttpServletRequest request) {
        if (!rateLimitService.allowRequest("login-otp-ip", request.getRemoteAddr(), 12, 10 * 60_000L)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Quá nhiều yêu cầu mã đăng nhập. Vui lòng thử lại sau ít phút."));
        }
        String rawEmail = payload != null ? payload.get("email") : null;
        String email = rawEmail != null ? rawEmail.trim().toLowerCase(Locale.ROOT) : "";
        if (email.isEmpty() || !email.matches(STRICT_EMAIL_REGEX)) {
            return ResponseEntity.badRequest().body(new MessageResponse("Vui lòng nhập địa chỉ email hợp lệ."));
        }

        long cd = rateLimitService.getRemainingCooldownSeconds("otp-login", email, OTP_RESEND_COOLDOWN_MS);
        if (cd > 0) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Vui lòng chờ " + cd + " giây trước khi yêu cầu mã OTP mới."));
        }

        Optional<Account> accountOpt = accountDAO.findByEmailWithRoles(email);
        if (accountOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new MessageResponse("Email chưa được đăng ký trong hệ thống. Bạn có thể chuyển sang tab Đăng ký."));
        }

        Account account = accountOpt.get();
        if (AccountValidationUtil.isAccountRestricted(account)) {
            return restrictedAccountResponse();
        }
        if (!Integer.valueOf(1).equals(account.getStatus())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Tài khoản của bạn đã bị khóa hoặc ngừng hoạt động."));
        }
        // VULN-H05 FIX: Never allow passwordless email-only login for ADMIN / MANAGER / STAFF
        if (isPrivilegedAccount(account)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Tài khoản quản trị và nhân viên phải đăng nhập bằng mật khẩu chính thức."));
        }

        verificationDAO.invalidateUnusedByAccountAndPurpose(
                account.getId(), Verifications.PURPOSE_LOGIN_OTP, LocalDateTime.now());

        String otp = otpUtil.generateOtp();
        try {
            emailUtil.sendOtpEmail(account.getEmail(), otp, EmailUtil.OtpEmailType.LOGIN);
        } catch (MessagingException e) {
            logger.error("Không gửi được OTP đăng nhập tới {}: {}", account.getEmail(), e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Không thể gửi mã OTP qua email, vui lòng thử lại sau."));
        }

        Verifications verification = new Verifications();
        verification.setAccount(account);
        verification.setPurpose(Verifications.PURPOSE_LOGIN_OTP);
        verification.setCodeHash(hashOtpForAccount(account.getId(), Verifications.PURPOSE_LOGIN_OTP, otp));
        verification.setAttemptCount(0);
        verification.setCreatedAt(LocalDateTime.now());
        verification.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        verificationDAO.save(verification);
        rateLimitService.markCooldown("otp-login", email);

        return ResponseEntity.ok(Map.of(
                "message", "Mã OTP đăng nhập đã được gửi đến email của bạn (hiệu lực 10 phút).",
                "email", account.getEmail()));
    }

    /**
     * Đăng nhập nhanh bằng Email OTP — Bước 2 (chỉ chấp nhận PURPOSE_LOGIN_OTP và chặn tài khoản đặc quyền).
     */
    @Transactional
    @PostMapping("/login-otp/verify")
    public ResponseEntity<?> verifyLoginOtp(
            @RequestBody Map<String, String> payload,
            HttpServletRequest request,
            HttpServletResponse response) {
        if (!rateLimitService.allowRequest("login-otp-verify", request.getRemoteAddr(), 20, 5 * 60_000L)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Quá nhiều lần xác thực OTP. Vui lòng thử lại sau."));
        }
        String rawEmail = payload != null ? payload.get("email") : null;
        String rawId = payload != null ? payload.get("id") : null;
        String rawOtp = payload != null ? payload.get("otp") : null;

        if (rawOtp == null || rawOtp.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(new MessageResponse("Vui lòng nhập mã OTP."));
        }

        Optional<Account> accountOpt = Optional.empty();
        if (rawEmail != null && !rawEmail.trim().isEmpty()) {
            accountOpt = accountDAO.findByEmailWithRoles(rawEmail.trim().toLowerCase(Locale.ROOT));
        } else if (rawId != null && !rawId.trim().isEmpty()) {
            accountOpt = accountDAO.findByIdWithRoles(rawId.trim());
        }

        if (accountOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new MessageResponse("Mã OTP hoặc thông tin tài khoản không chính xác."));
        }

        Account account = accountOpt.get();
        if (AccountValidationUtil.isAccountRestricted(account)) {
            return restrictedAccountResponse();
        }
        if (!Integer.valueOf(1).equals(account.getStatus())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Tài khoản của bạn đã bị khóa hoặc ngừng hoạt động."));
        }
        if (isPrivilegedAccount(account)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Tài khoản quản trị và nhân viên phải đăng nhập bằng mật khẩu chính thức."));
        }

        ResponseEntity<?> otpError = validateAndConsumeOtp(account, Verifications.PURPOSE_LOGIN_OTP, rawOtp.trim());
        if (otpError != null) {
            return otpError;
        }

        if (!Boolean.TRUE.equals(account.getVerified())) {
            account.setVerified(true);
            account = accountDAO.save(account);
        }

        return ResponseEntity.ok(issueJwtSession(account, request, response, "Email OTP"));
    }

    @Transactional
    @PostMapping("/signup")
    public ResponseEntity<?> registerUser(@Valid @RequestBody SignupRequest signUpRequest, HttpServletRequest request) {
        if (!rateLimitService.allowRequest("signup-ip", request.getRemoteAddr(), 10, 10 * 60_000L)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Quá nhiều yêu cầu đăng ký. Vui lòng thử lại sau ít phút."));
        }
        try {
            String cleanId = signUpRequest.getId() != null ? signUpRequest.getId().trim() : "";
            String cleanEmail = signUpRequest.getEmail() != null ? signUpRequest.getEmail().trim().toLowerCase(Locale.ROOT) : "";
            String cleanPhone = signUpRequest.getPhone() != null ? signUpRequest.getPhone().trim() : "";
            String cleanFullname = signUpRequest.getFullname() != null ? signUpRequest.getFullname().trim() : "";

            if (cleanId.isEmpty() || !cleanId.matches("^[a-zA-Z0-9._-]{3,50}$")
                    || RESERVED_ACCOUNT_IDS.contains(cleanId.toLowerCase(Locale.ROOT))) {
                return ResponseEntity.badRequest().body(new MessageResponse("ID tài khoản không hợp lệ hoặc thuộc từ khóa hệ thống."));
            }
            if (cleanFullname.isEmpty()) {
                return ResponseEntity.badRequest().body(new MessageResponse("Họ tên không được để trống"));
            }
            if (signUpRequest.getPassword() == null || signUpRequest.getPassword().length() < 8
                    || signUpRequest.getPassword().length() > 72) {
                return ResponseEntity.badRequest().body(new MessageResponse("Mật khẩu phải từ 8 đến 72 ký tự"));
            }
            if (!cleanEmail.matches(STRICT_EMAIL_REGEX)) {
                return ResponseEntity.badRequest().body(new MessageResponse("Email không hợp lệ"));
            }
            if (!cleanPhone.matches("^[0-9]{10}$")) {
                return ResponseEntity.badRequest().body(new MessageResponse("Số điện thoại phải có 10 chữ số"));
            }

            Optional<Account> existingById = accountDAO.findById(cleanId);
            if (existingById.isPresent()) {
                if (AccountValidationUtil.isAccountRestricted(existingById.get())) {
                    return restrictedAccountResponse();
                }
                return ResponseEntity.badRequest().body(new MessageResponse("ID đã tồn tại trong hệ thống!"));
            }
            Optional<Account> existingByEmail = accountDAO.findByEmail(cleanEmail);
            if (existingByEmail.isPresent()) {
                if (AccountValidationUtil.isAccountRestricted(existingByEmail.get())) {
                    return restrictedAccountResponse();
                }
                return ResponseEntity.badRequest().body(new MessageResponse("Email đã được sử dụng!"));
            }
            Optional<Account> existingByPhone = accountDAO.findByPhone(cleanPhone);
            if (existingByPhone.isPresent()) {
                if (AccountValidationUtil.isAccountRestricted(existingByPhone.get())) {
                    return restrictedAccountResponse();
                }
                return ResponseEntity.badRequest().body(new MessageResponse("Số điện thoại đã được sử dụng!"));
            }

            Account account = new Account(
                    cleanId,
                    cleanPhone,
                    cleanFullname,
                    cleanEmail,
                    encoder.encode(signUpRequest.getPassword()));
            account.setGender(signUpRequest.getGender());
            account.setStatus(1);
            account.setCreatedDate(new Date());
            account.setVerified(false);

            Set<Role> roles = new HashSet<>();
            Role userRole = roleRepository.findByName(ERole.USER)
                    .orElseThrow(() -> new IllegalStateException("Không tìm thấy vai trò USER trong bảng Roles"));
            roles.add(userRole);
            account.setRoles(roles);

            String otp = otpUtil.generateOtp();
            try {
                emailUtil.sendOtpEmail(cleanEmail, otp, EmailUtil.OtpEmailType.REGISTER);
            } catch (MessagingException e) {
                logger.error("Không gửi được email OTP tới {}: {}", cleanEmail, e.getMessage());
                throw new IllegalStateException("SMTP_SEND_FAILED");
            }

            Verifications verifications = new Verifications();
            verifications.setAccount(account);
            verifications.setPurpose(Verifications.PURPOSE_VERIFY_EMAIL);
            verifications.setCodeHash(hashOtpForAccount(cleanId, Verifications.PURPOSE_VERIFY_EMAIL, otp));
            verifications.setAttemptCount(0);
            verifications.setCreatedAt(LocalDateTime.now());
            verifications.setExpiresAt(LocalDateTime.now().plusMinutes(10));
            account.setVerifications(Collections.singletonList(verifications));

            account = accountDAO.save(account);
            rateLimitService.markCooldown("otp-signup", cleanEmail);

            userHistoryService.logUserAction(
                    account.getId(),
                    UserActionType.SIGNUP,
                    String.format("""
                            Đăng ký tài khoản thành công
                            Chi tiết:
                            - ID: %s
                            - Họ tên: %s
                            - Vai trò: USER""",
                            account.getId(),
                            account.getFullname()),
                    request.getRemoteAddr(),
                    request.getHeader("User-Agent"));

            return ResponseEntity
                    .ok(new MessageResponse("Đăng ký thành công! Vui lòng kiểm tra email để xác thực tài khoản."));
        } catch (IllegalStateException e) {
            if ("SMTP_SEND_FAILED".equals(e.getMessage())) {
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                        .body(new MessageResponse("Không thể gửi mã OTP qua email, vui lòng thử lại sau."));
            }
            logger.error("Đăng ký không thành công: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Đăng ký thất bại, vui lòng thử lại sau."));
        } catch (Exception e) {
            logger.error("Đăng ký không thành công: ", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Đăng ký thất bại, vui lòng thử lại sau."));
        }
    }

    @Transactional
    @PutMapping("/change-password")
    public ResponseEntity<?> changePassword(
            @RequestBody ChangePasswordRequest changePasswordRequest,
            HttpServletRequest request,
            HttpServletResponse response) {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication == null || !authentication.isAuthenticated()
                    || "anonymousUser".equals(authentication.getName())) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(new MessageResponse("Vui lòng đăng nhập để đổi mật khẩu"));
            }
            String currentUserId = authentication.getName();
            boolean isAdmin = authentication.getAuthorities().stream()
                    .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));

            String targetId = (changePasswordRequest.getId() != null && !changePasswordRequest.getId().trim().isEmpty())
                    ? changePasswordRequest.getId().trim()
                    : currentUserId;

            if (!isAdmin && !currentUserId.equals(targetId)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new MessageResponse("Bạn không có quyền đổi mật khẩu cho tài khoản khác"));
            }

            Account securityAccount = accountDAO.findByIdWithRoles(targetId)
                    .orElseThrow(() -> new UsernameNotFoundException("Không tìm thấy tài khoản."));

            if (AccountValidationUtil.isAccountRestricted(securityAccount)) {
                return restrictedAccountResponse();
            }
            if (!Integer.valueOf(1).equals(securityAccount.getStatus())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new MessageResponse("Tài khoản đã bị khóa hoặc ngừng hoạt động."));
            }

            boolean accountHasPassword = securityAccount.getHasPassword();
            boolean isSelfChange = currentUserId.equals(targetId);

            if (accountHasPassword && isSelfChange) {
                if (changePasswordRequest.getOldPassword() == null
                        || changePasswordRequest.getOldPassword().trim().isEmpty()) {
                    return ResponseEntity.badRequest().body(new MessageResponse("Mật khẩu hiện tại không được để trống"));
                }
                if (!encoder.matches(changePasswordRequest.getOldPassword(), securityAccount.getPassword())) {
                    return ResponseEntity.badRequest().body(new MessageResponse("Mật khẩu hiện tại không đúng"));
                }
            }

            if (changePasswordRequest.getNewPassword() == null
                    || changePasswordRequest.getNewPassword().length() < 8
                    || changePasswordRequest.getNewPassword().length() > 72) {
                return ResponseEntity.badRequest().body(new MessageResponse("Mật khẩu mới phải từ 8 đến 72 ký tự"));
            }
            if (!changePasswordRequest.getNewPassword().equals(changePasswordRequest.getConfirmNewPassword())) {
                return ResponseEntity.badRequest().body(new MessageResponse("Mật khẩu mới và mật khẩu xác nhận không khớp"));
            }

            securityAccount.setPassword(encoder.encode(changePasswordRequest.getNewPassword()));
            accountDAO.save(securityAccount);

            // VULN-H02 FIX: Revoke ALL prior sessions (JWT via token_version++, RefreshTokens, SSE)
            String currentJwt = jwtUtils.getJwtFromRequest(request);
            sessionRevocationService.revokeAllSessions(securityAccount.getId(), currentJwt);

            userHistoryService.logUserActionSafely(
                    securityAccount.getId(),
                    UserActionType.CHANGE_PASSWORD,
                    accountHasPassword ? "Đổi mật khẩu tài khoản thành công" : "Tạo mật khẩu mới cho tài khoản OTP",
                    request.getRemoteAddr(),
                    request.getHeader("User-Agent"),
                    1);

            String successMsg = accountHasPassword
                    ? "Đổi mật khẩu thành công"
                    : "Tạo mật khẩu thành công! Bạn có thể dùng mật khẩu này để đăng nhập lần sau.";

            Map<String, Object> body = new HashMap<>();
            body.put("message", successMsg);
            body.put("hasPassword", true);

            // Re-issue a fresh session solely for the caller's active tab while all other devices remain revoked
            if (isSelfChange) {
                Account refreshed = accountDAO.findByIdWithRoles(securityAccount.getId()).orElse(securityAccount);
                int nextVersion = refreshed.getTokenVersion() != null ? refreshed.getTokenVersion() : 0;
                String freshJwt = jwtUtils.generateTokenFromUsername(refreshed.getId(), nextVersion);
                RefreshToken freshRefresh = refreshTokenService.createRefreshToken(refreshed.getId());
                setRefreshTokenCookie(request, response, freshRefresh.getToken());
                body.put("token", freshJwt);
                body.put("type", "Bearer");
            }
            return ResponseEntity.ok(body);
        } catch (UsernameNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse(e.getMessage()));
        } catch (Exception e) {
            logger.error("Error changing password: ", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Có lỗi xảy ra trong quá trình đổi mật khẩu. Vui lòng thử lại sau."));
        }
    }

    @Transactional
    @PostMapping("/verify-account")
    public ResponseEntity<?> verifyOtp(
            @RequestBody Map<String, String> payload,
            HttpServletRequest request,
            HttpServletResponse response) {
        if (!rateLimitService.allowRequest("verify-otp", request.getRemoteAddr(), 20, 5 * 60_000L)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Quá nhiều lần xác thực OTP. Vui lòng thử lại sau."));
        }
        String otp = payload != null ? payload.get("otp") : null;
        String id = payload != null ? payload.get("id") : null;
        String email = payload != null ? payload.get("email") : null;

        if (otp == null || otp.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(new MessageResponse("Vui lòng nhập mã OTP."));
        }

        Optional<Account> accountOpt = Optional.empty();
        if (email != null && !email.trim().isEmpty()) {
            accountOpt = accountDAO.findByEmailWithRoles(email.trim().toLowerCase(Locale.ROOT));
        }
        if (accountOpt.isEmpty() && id != null && !id.trim().isEmpty()) {
            accountOpt = accountDAO.findByIdWithRoles(id.trim());
            if (accountOpt.isEmpty()) {
                accountOpt = accountDAO.findByEmailWithRoles(id.trim().toLowerCase(Locale.ROOT));
            }
        }

        if (accountOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new MessageResponse("Mã OTP hoặc tài khoản không hợp lệ."));
        }

        Account securityAccount = accountOpt.get();
        if (AccountValidationUtil.isAccountRestricted(securityAccount)) {
            return restrictedAccountResponse();
        }
        if (!Integer.valueOf(1).equals(securityAccount.getStatus())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Tài khoản đã bị khóa hoặc ngừng hoạt động."));
        }
        // VULN-H05 FIX: Reject already-verified accounts so /verify-account cannot be abused for login
        if (Boolean.TRUE.equals(securityAccount.getVerified())) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Tài khoản này đã được xác thực trước đó. Vui lòng đăng nhập."));
        }

        ResponseEntity<?> otpError = validateAndConsumeOtp(securityAccount, Verifications.PURPOSE_VERIFY_EMAIL, otp.trim());
        if (otpError != null) {
            return otpError;
        }

        securityAccount.setVerified(true);
        securityAccount = accountDAO.save(securityAccount);

        return ResponseEntity.ok(issueJwtSession(securityAccount, request, response, "Xác thực OTP đăng ký"));
    }

    private ResponseEntity<?> validateAndConsumeOtp(Account account, String purpose, String rawOtp) {
        Optional<Verifications> latestOpt = verificationDAO
                .findFirstByAccountIdAndPurposeAndUsedAtIsNullOrderByCreatedAtDesc(account.getId(), purpose);

        if (latestOpt.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Chưa có mã xác thực hợp lệ cho tài khoản này. Vui lòng yêu cầu gửi lại OTP."));
        }

        // Lock the row inside the transaction to prevent concurrent brute-force / double-redemption races
        Verifications latest = verificationDAO.findByIdForUpdate(latestOpt.get().getId()).orElse(latestOpt.get());
        if (latest.getUsedAt() != null) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Mã OTP này đã được sử dụng. Vui lòng yêu cầu mã mới."));
        }
        int attempts = latest.getAttemptCount() != null ? latest.getAttemptCount() : 0;
        if (attempts >= 5) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Bạn đã nhập sai quá 5 lần. Vui lòng yêu cầu mã OTP mới."));
        }
        boolean isExpired = latest.getExpiresAt() != null
                ? latest.getExpiresAt().isBefore(LocalDateTime.now())
                : Duration.between(latest.getCreatedAt(), LocalDateTime.now()).toMinutes() > 10;
        if (isExpired) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Mã OTP đã hết hạn. Vui lòng yêu cầu mã mới."));
        }

        byte[] expectedHmac = hashOtpForAccount(account.getId(), purpose, rawOtp);
        boolean matches = TokenHashUtil.constantTimeEqualsBytes(latest.getCodeHash(), expectedHmac);
        if (!matches) {
            incrementOtpAttemptInNewTx(latest.getId());
            int nextAttempts = attempts + 1;
            if (nextAttempts >= 5) {
                return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                        .body(new MessageResponse("Bạn đã nhập sai quá 5 lần. Mã OTP đã bị khóa, vui lòng yêu cầu mã mới."));
            }
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Mã OTP không chính xác."));
        }

        latest.setUsedAt(LocalDateTime.now());
        verificationDAO.save(latest);
        return null;
    }

    private JwtResponseDTO issueJwtSession(
            Account account,
            HttpServletRequest request,
            HttpServletResponse response,
            String loginMethod) {
        String userId = account.getId();
        refreshTokenService.revokeAllForAccountId(userId);
        tokenManager.removeAllTokensForUser(userId);

        Account loaded = accountDAO.findByIdWithRoles(userId).orElse(account);
        loaded.setLastLogin(LocalDateTime.now());
        accountDAO.save(loaded);
        UserDetailsImpl userDetails = UserDetailsImpl.build(loaded);

        int tokenVersion = loaded.getTokenVersion() != null ? loaded.getTokenVersion() : 0;
        String jwt = jwtUtils.generateTokenFromUsername(userId, tokenVersion);
        RefreshToken refreshToken = refreshTokenService.createRefreshToken(userId);
        setRefreshTokenCookie(request, response, refreshToken.getToken());

        List<String> roles = userDetails.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .map(role -> role.replaceFirst("^ROLE_", ""))
                .collect(Collectors.toList());

        String gender = (userDetails.getGender() != null) ? userDetails.getGender().toString() : "Không xác định";
        logSuccessfulLogin(userDetails, roles, request, loginMethod);

        // Refresh token is delivered strictly via HttpOnly cookie (never persisted in browser localStorage)
        JwtResponseDTO dto = new JwtResponseDTO(
                userDetails.getId(),
                userDetails.getPhone(),
                userDetails.getFullname(),
                userDetails.getEmail(),
                userDetails.getAddress(),
                userDetails.getBirthday(),
                gender,
                userDetails.getImage(),
                jwt,
                null,
                "Bearer",
                roles);
        dto.setHasPassword(loaded.getHasPassword());
        dto.setAuthProvider(loaded.getAuthProvider() != null ? loaded.getAuthProvider() : "LOCAL");
        return dto;
    }

    private String generateUniqueAccountIdFromEmail(String email) {
        String local = email.contains("@") ? email.substring(0, email.indexOf('@')) : email;
        String base = local.replaceAll("[^a-zA-Z0-9_]", "").toLowerCase(Locale.ROOT);
        if (base.length() < 3 || RESERVED_ACCOUNT_IDS.contains(base)) {
            base = "user_" + base;
        }
        if (base.length() > 40) {
            base = base.substring(0, 40);
        }
        String candidate = base;
        int suffix = 1;
        while (accountDAO.existsById(candidate) || RESERVED_ACCOUNT_IDS.contains(candidate)) {
            candidate = base + "_" + (1000 + (suffix * 37) % 8999);
            suffix++;
        }
        return candidate;
    }

    @Transactional
    @PutMapping("/regenerate-otp")
    public ResponseEntity<?> regenerateOtp(@RequestBody Map<String, String> requestBody, HttpServletRequest request) {
        if (!rateLimitService.allowRequest("regen-otp-ip", request.getRemoteAddr(), 10, 10 * 60_000L)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Quá nhiều yêu cầu gửi lại OTP. Vui lòng thử lại sau ít phút."));
        }
        String rawEmail = requestBody != null ? requestBody.get("email") : null;
        String email = rawEmail != null ? rawEmail.trim().toLowerCase(Locale.ROOT) : "";
        if (email.isEmpty() || !email.matches(STRICT_EMAIL_REGEX)) {
            return ResponseEntity.badRequest().body(new MessageResponse("Email không hợp lệ!"));
        }

        long cd = rateLimitService.getRemainingCooldownSeconds("otp-regen", email, OTP_RESEND_COOLDOWN_MS);
        if (cd > 0) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Vui lòng chờ " + cd + " giây trước khi yêu cầu mã OTP mới."));
        }

        Optional<Account> securityAccountOpt = accountDAO.findByEmail(email);
        if (securityAccountOpt.isEmpty()) {
            return ResponseEntity.ok(new MessageResponse(
                    "Nếu tài khoản chưa xác thực tồn tại, mã OTP mới đã được gửi đến email của bạn."));
        }

        Account securityAccount = securityAccountOpt.get();
        if (AccountValidationUtil.isAccountRestricted(securityAccount)) {
            return restrictedAccountResponse();
        }
        if (!Integer.valueOf(1).equals(securityAccount.getStatus())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Tài khoản đã bị khóa hoặc ngừng hoạt động."));
        }
        if (Boolean.TRUE.equals(securityAccount.getVerified())) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Tài khoản này đã được xác thực trước đó."));
        }

        verificationDAO.invalidateUnusedByAccountAndPurpose(
                securityAccount.getId(), Verifications.PURPOSE_VERIFY_EMAIL, LocalDateTime.now());

        String otp = otpUtil.generateOtp();
        try {
            emailUtil.sendOtpEmail(email, otp, EmailUtil.OtpEmailType.VERIFY);
        } catch (MessagingException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Không thể gửi OTP qua email, vui lòng thử lại sau."));
        }

        Verifications newVerification = new Verifications();
        newVerification.setAccount(securityAccount);
        newVerification.setPurpose(Verifications.PURPOSE_VERIFY_EMAIL);
        newVerification.setCodeHash(hashOtpForAccount(securityAccount.getId(), Verifications.PURPOSE_VERIFY_EMAIL, otp));
        newVerification.setAttemptCount(0);
        newVerification.setCreatedAt(LocalDateTime.now());
        newVerification.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        verificationDAO.save(newVerification);
        rateLimitService.markCooldown("otp-regen", email);

        return ResponseEntity
                .ok(new MessageResponse("Mã OTP đã được cập nhật. Vui lòng xác minh tài khoản trong vòng 10 phút."));
    }

    /**
     * VULN-C03 FIX: Rate-limited, 60s cooldown, invalidates all previous unused RESET_PASSWORD OTPs,
     * blocks locked & restricted accounts, and avoids leaking account existence for unknown emails.
     */
    @Transactional
    @PutMapping("/forgot-password")
    public ResponseEntity<?> sendForgotPasswordEmail(@RequestBody NewOtp newOtp, HttpServletRequest request) {
        if (!rateLimitService.allowRequest("forgot-ip", request.getRemoteAddr(), 10, 10 * 60_000L)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Bạn đã gửi quá nhiều yêu cầu đặt lại mật khẩu. Vui lòng thử lại sau."));
        }
        String rawEmail = newOtp != null ? newOtp.getEmail() : null;
        String email = rawEmail != null ? rawEmail.trim().toLowerCase(Locale.ROOT) : "";
        if (email.isEmpty() || !email.matches(STRICT_EMAIL_REGEX)) {
            return ResponseEntity.badRequest().body(new MessageResponse("Vui lòng nhập địa chỉ email hợp lệ."));
        }

        long cd = rateLimitService.getRemainingCooldownSeconds("otp-reset", email, OTP_RESEND_COOLDOWN_MS);
        if (cd > 0) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Vui lòng chờ " + cd + " giây trước khi gửi lại mã OTP."));
        }

        Optional<Account> userOpt = accountDAO.findByEmail(email);
        if (userOpt.isEmpty()) {
            rateLimitService.markCooldown("otp-reset", email);
            return ResponseEntity.ok(new MessageResponse(
                    "Nếu email tồn tại trong hệ thống, mã OTP đặt lại mật khẩu đã được gửi đến hộp thư của bạn."));
        }

        Account user = userOpt.get();
        if (AccountValidationUtil.isAccountRestricted(user)) {
            return restrictedAccountResponse();
        }
        if (!Integer.valueOf(1).equals(user.getStatus())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Tài khoản đã bị khóa. Vui lòng liên hệ bộ phận hỗ trợ."));
        }

        // Invalidate ALL previous unused RESET_PASSWORD OTPs so attacker cannot stack active codes
        verificationDAO.invalidateUnusedByAccountAndPurpose(
                user.getId(), Verifications.PURPOSE_RESET_PASSWORD, LocalDateTime.now());

        String code = otpUtil.generateOtp();
        Verifications verification = new Verifications();
        verification.setAccount(user);
        verification.setPurpose(Verifications.PURPOSE_RESET_PASSWORD);
        verification.setCodeHash(hashOtpForAccount(user.getId(), Verifications.PURPOSE_RESET_PASSWORD, code));
        verification.setAttemptCount(0);
        verification.setCreatedAt(LocalDateTime.now());
        verification.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        verificationDAO.save(verification);

        try {
            emailUtil.sendOtpEmail(email, code, EmailUtil.OtpEmailType.RESET_PASSWORD);
        } catch (MessagingException e) {
            logger.error("Không gửi được email đặt lại mật khẩu tới {}: {}", email, e.getMessage());
            throw new IllegalStateException("Không thể gửi email. Vui lòng thử lại sau.");
        }
        rateLimitService.markCooldown("otp-reset", email);

        return ResponseEntity
                .ok(new MessageResponse("Nếu email tồn tại trong hệ thống, mã OTP đặt lại mật khẩu đã được gửi đến hộp thư của bạn."));
    }

    /**
     * VULN-C03 & VULN-C04 FIX: Strictly bound to email, transactional with row lock,
     * HMAC-SHA256 verification, atomic persistent attempt lockout (max 5 attempts),
     * blocks locked & restricted accounts, and revokes all active sessions upon reset.
     */
    @Transactional
    @PutMapping("/reset-password")
    public ResponseEntity<?> resetPassword(
            @RequestBody ForgotPassword forgotPassword,
            HttpServletRequest request) {
        if (!rateLimitService.allowRequest("reset-ip", request.getRemoteAddr(), 15, 10 * 60_000L)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Quá nhiều lần thử đặt lại mật khẩu. Vui lòng thử lại sau."));
        }
        if (forgotPassword == null
                || forgotPassword.getEmail() == null || forgotPassword.getEmail().trim().isEmpty()
                || !forgotPassword.getEmail().trim().matches(STRICT_EMAIL_REGEX)) {
            return ResponseEntity.badRequest().body(new MessageResponse("Vui lòng cung cấp email tài khoản hợp lệ."));
        }
        if (forgotPassword.getCode() == null || forgotPassword.getCode().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(new MessageResponse("Vui lòng nhập mã OTP."));
        }
        String newPassword = forgotPassword.getNewPassword();
        if (newPassword == null || newPassword.trim().length() < 8 || newPassword.length() > 72) {
            return ResponseEntity.badRequest().body(new MessageResponse("Mật khẩu mới phải từ 8 đến 72 ký tự."));
        }

        String normalizedEmail = forgotPassword.getEmail().trim().toLowerCase(Locale.ROOT);
        Optional<Account> userOpt = accountDAO.findByEmail(normalizedEmail);
        if (userOpt.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("OTP không hợp lệ hoặc đã hết hạn."));
        }

        Account user = userOpt.get();
        if (AccountValidationUtil.isAccountRestricted(user)) {
            return restrictedAccountResponse();
        }
        if (!Integer.valueOf(1).equals(user.getStatus())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Tài khoản đã bị khóa. Vui lòng liên hệ bộ phận hỗ trợ."));
        }

        ResponseEntity<?> otpError = validateAndConsumeOtp(
                user, Verifications.PURPOSE_RESET_PASSWORD, forgotPassword.getCode().trim());
        if (otpError != null) {
            return otpError;
        }

        user.setPassword(encoder.encode(newPassword));
        accountDAO.save(user);

        // Revoke EVERY active JWT (via token_version++), RefreshToken, and SSE connection
        sessionRevocationService.revokeAllSessions(user.getId());

        userHistoryService.logUserActionSafely(
                user.getId(),
                UserActionType.RESET_PASSWORD,
                "Đặt lại mật khẩu thành công qua mã OTP email",
                request.getRemoteAddr(),
                request.getHeader("User-Agent"),
                1);

        return ResponseEntity.ok(new MessageResponse("Mật khẩu đã được cập nhật thành công."));
    }

    /**
     * VULN-H01 & VULN-H02 FIX: Revokes sessions even when Access JWT is expired or missing
     * by inspecting both the Authorization header (allow-expired) and the HttpOnly refresh cookie.
     */
    @PostMapping("/logout")
    public ResponseEntity<?> logoutUser(HttpServletRequest request, HttpServletResponse response) {
        String rawJwt = jwtUtils.getJwtFromRequest(request);
        String rawRefreshCookie = extractRefreshCookie(request);
        String userId = null;

        try {
            if (rawJwt != null) {
                try {
                    userId = jwtUtils.getUserNameAllowExpired(rawJwt);
                } catch (Exception e) {
                    logger.debug("Could not extract subject from logout JWT: {}", e.getMessage());
                }
            }
            if (userId == null && rawRefreshCookie != null) {
                userId = refreshTokenService.revokeByRawTokenAndGetUserId(rawRefreshCookie);
            }

            if (userId != null) {
                final String resolvedUserId = userId;
                accountDAO.findByIdWithRoles(resolvedUserId).ifPresent(account -> {
                    String rolesStr = getRolesAsString(account);
                    try {
                        userHistoryService.logUserAction(
                                resolvedUserId,
                                UserActionType.LOGOUT,
                                String.format("""
                                        Đăng xuất khỏi hệ thống
                                        Chi tiết:
                                        - ID: %s
                                        - Họ tên: %s
                                        - Email: %s
                                        - Vai trò: %s
                                        - Thời gian: %s""",
                                        account.getId(),
                                        account.getFullname() != null ? account.getFullname() : account.getId(),
                                        account.getEmail() != null ? account.getEmail() : "Chưa cập nhật",
                                        rolesStr,
                                        LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss"))),
                                request.getRemoteAddr(),
                                request.getHeader("User-Agent"));
                    } catch (Exception e) {
                        logger.warn("Error logging logout action: {}", e.getMessage());
                    }
                });

                sessionRevocationService.revokeAllSessions(resolvedUserId, rawJwt);
            } else if (rawJwt != null) {
                jwtUtils.revokeToken(rawJwt);
            }

            clearRefreshTokenCookie(request, response);
            SecurityContextHolder.clearContext();
            return ResponseEntity.ok(new MessageResponse("Đăng xuất thành công"));
        } catch (Exception e) {
            logger.error("Error during logout: {}", e.getMessage());
            clearRefreshTokenCookie(request, response);
            SecurityContextHolder.clearContext();
            return ResponseEntity.ok(new MessageResponse("Đăng xuất hoàn tất"));
        }
    }

    private String getRolesAsString(Account account) {
        return account.getRoles().stream()
                .map(role -> role.getName().name())
                .collect(Collectors.joining(", "));
    }

    private ResponseEntity<MessageResponse> restrictedAccountResponse() {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(new MessageResponse(
                        AccountValidationUtil.ACCOUNT_RESTRICTED_MESSAGE,
                        AccountValidationUtil.ACCOUNT_RESTRICTED_CODE));
    }

    /**
     * VULN-H02 FIX: Atomic Refresh Token Rotation + Replay Detection with HttpOnly cookie.
     * Supports cookie-first extraction (and optional JSON body fallback for API tests).
     */
    @PostMapping("/refreshtoken")
    public ResponseEntity<?> refreshtoken(
            @RequestBody(required = false) Map<String, String> payload,
            HttpServletRequest request,
            HttpServletResponse response) {
        if (!rateLimitService.allowRequest("refresh-ip", request.getRemoteAddr(), 40, 5 * 60_000L)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Quá nhiều yêu cầu làm mới phiên. Vui lòng thử lại sau."));
        }

        String rawRefreshToken = extractRefreshCookie(request);
        if ((rawRefreshToken == null || rawRefreshToken.isBlank()) && payload != null) {
            rawRefreshToken = payload.get("refreshToken");
        }
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            clearRefreshTokenCookie(request, response);
            throw new TokenRefreshException("Không tìm thấy phiên làm mới hợp lệ. Vui lòng đăng nhập lại.");
        }

        try {
            RefreshTokenService.RotationResult rotated = refreshTokenService.rotateRefreshToken(rawRefreshToken);
            Account account = rotated.account();
            int tokenVersion = account.getTokenVersion() != null ? account.getTokenVersion() : 0;
            String newAccessToken = jwtUtils.generateTokenFromUsername(account.getId(), tokenVersion);
            setRefreshTokenCookie(request, response, rotated.newRefreshToken().getToken());

            // Refresh token is kept strictly inside HttpOnly cookie (omit raw value from JSON response)
            return ResponseEntity.ok(new TokenRefreshResponse(newAccessToken, null));
        } catch (TokenRefreshException ex) {
            clearRefreshTokenCookie(request, response);
            throw ex;
        }
    }
}
