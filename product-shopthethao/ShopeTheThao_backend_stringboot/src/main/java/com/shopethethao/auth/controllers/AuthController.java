package com.shopethethao.auth.controllers;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Collections;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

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
import com.shopethethao.auth.security.jwt.util.JwtUtils;
import com.shopethethao.auth.security.oauth2google.GoogleAuthService;
import com.shopethethao.auth.security.oauth2google.GoogleIdTokenVerifierService;
import com.shopethethao.auth.security.oauth2google.OAuth2AuthCodeStore;
import com.shopethethao.auth.security.oauth2google.VerifiedGoogleUser;
import com.shopethethao.auth.security.token.RefreshTokenService;
import com.shopethethao.auth.security.token.TokenManager;
import com.shopethethao.auth.security.token.TokenRefreshException;
import com.shopethethao.auth.security.token.TokenRefreshRequest;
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
import com.shopethethao.service.UserHistorySSEService;
import com.shopethethao.service.UserHistoryService;
import com.shopethethao.utils.TokenHashUtil;

import jakarta.mail.MessagingException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    AuthenticationManager authenticationManager;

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
    private UserHistoryService userHistoryService;

    @Autowired
    private UserHistorySSEService sseService;

    @Autowired
    private GoogleIdTokenVerifierService googleIdTokenVerifierService;

    @Autowired
    private GoogleAuthService googleAuthService;

    @Autowired
    private OAuth2AuthCodeStore oauth2AuthCodeStore;

    @PostMapping("/signin")
    public ResponseEntity<?> authenticateUser(
            @Valid @RequestBody LoginRequest loginRequest, HttpServletRequest request) {
        try {
            // Find and validate account
            Account account = AccountValidationUtil.findAndValidateAccount(loginRequest.getId(), accountDAO);

            // Basic account validation (verified, not locked, correct password)
            AccountValidationUtil.validateAccount(account, loginRequest.getPassword(), encoder);

            // Authenticate
            Authentication authentication = AccountValidationUtil.authenticateUser(
                    account, loginRequest.getPassword(), authenticationManager);

            UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();

            // Token management
            String userId = userDetails.getId();
            cleanupExistingTokens(userId);

            String jwt = jwtUtils.generateJwtToken(authentication);
            RefreshToken refreshToken = refreshTokenService.createRefreshToken(userId);
            
            tokenManager.saveToken(userId, jwt, System.currentTimeMillis() + jwtUtils.getJwtExpirationMs());

            // Process user details (strip ROLE_ prefix for frontend compatibility)
            List<String> roles = userDetails.getAuthorities().stream()
                    .map(GrantedAuthority::getAuthority)
                    .map(role -> role.replaceFirst("^ROLE_", ""))
                    .collect(Collectors.toList());

            String gender = (userDetails.getGender() != null) ? userDetails.getGender().toString() : "Không xác định";

            account.setLastLogin(LocalDateTime.now());
            accountDAO.save(account);

            // Log successful login
            logSuccessfulLogin(userDetails, roles, request, "Tài khoản & mật khẩu");

            // Return successful response
            JwtResponseDTO jwtResponse = new JwtResponseDTO(
                    userDetails.getId(),
                    userDetails.getPhone(),
                    userDetails.getFullname(),
                    userDetails.getEmail(),
                    userDetails.getAddress(),
                    userDetails.getBirthday(),
                    gender,
                    userDetails.getImage(),
                    jwt,
                    refreshToken.getToken(),
                    "Bearer",
                    roles);
            jwtResponse.setHasPassword(account.getHasPassword());
            jwtResponse.setAuthProvider(account.getAuthProvider() != null ? account.getAuthProvider() : "LOCAL");
            return ResponseEntity.ok(jwtResponse);

        } catch (UsernameNotFoundException e) {
            return ResponseEntity
                    .status(HttpStatus.NOT_FOUND)
                    .body(new MessageResponse(e.getMessage()));
        } catch (AccountNotVerifiedException e) {
            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse(e.getMessage()));
        } catch (AccountLockedException e) {
            String prefix = AccountValidationUtil.ACCOUNT_RESTRICTED_CODE.equals(e.getCode())
                    ? "Tài khoản đang bị hạn chế: "
                    : "Tài khoản bị khóa: ";
            logFailedLoginSafely(loginRequest.getId(), prefix + e.getMessage(), request);
            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse(e.getMessage(), e.getCode()));
        } catch (InvalidCredentialsException e) {
            logFailedLoginSafely(loginRequest.getId(), "Sai thông tin đăng nhập: " + e.getMessage(), request);
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse(e.getMessage()));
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
                accOpt = accountDAO.findByEmail(trimmed.toLowerCase());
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

    private void cleanupExistingTokens(String userId) {
        tokenManager.removeAllTokensForUser(userId);
        
        refreshTokenService.deleteByAccountId(userId);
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

    /**
     * Đăng ký siêu gọn chỉ bằng Email + OTP (không bắt buộc mật khẩu hay thông tin cá nhân).
     */
    @Transactional
    @GetMapping("/google/config")
    public ResponseEntity<?> getGoogleAuthConfig() {
        return ResponseEntity.ok(Map.of(
                "enabled", googleIdTokenVerifierService.isConfigured(),
                "clientId", googleIdTokenVerifierService.getConfiguredClientId()));
    }

    @PostMapping("/oauth2/exchange")
    public ResponseEntity<?> exchangeOAuth2Code(
            @RequestBody(required = false) Map<String, String> payload,
            HttpServletRequest request) {
        String rawCode = payload != null ? payload.get("code") : null;
        Optional<OAuth2AuthCodeStore.PendingAuthCode> pendingOpt = oauth2AuthCodeStore.consume(rawCode);
        if (pendingOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Mã xác thực Google không hợp lệ, đã sử dụng hoặc đã hết hạn."));
        }

        OAuth2AuthCodeStore.PendingAuthCode pending = pendingOpt.get();
        Account account = accountDAO.findById(pending.accountId()).orElse(null);
        if (AccountValidationUtil.isAccountRestricted(account)) {
            return restrictedAccountResponse();
        }
        if (account == null || (account.getStatus() != null && account.getStatus() != 1)) {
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

        JwtResponseDTO jwtResponse = issueJwtSession(account, request, "Google OAuth");
        jwtResponse.setAuthProvider(account.getAuthProvider() != null ? account.getAuthProvider() : "GOOGLE");
        jwtResponse.setIsNewUser(pending.isNewUser());
        return ResponseEntity.ok(jwtResponse);
    }

    @PostMapping("/google")
    public ResponseEntity<?> authenticateWithGoogle(
            @RequestBody(required = false) Map<String, String> payload,
            HttpServletRequest request) {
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

            JwtResponseDTO jwtResponse = issueJwtSession(account, request, "Google OAuth");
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

    @PostMapping("/signup-email")
    public ResponseEntity<?> registerByEmail(@RequestBody Map<String, String> payload, HttpServletRequest request) {
        try {
            String rawEmail = payload != null ? payload.get("email") : null;
            String email = rawEmail != null ? rawEmail.trim().toLowerCase() : "";
            String emailRegex = "^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$";
            if (email.isEmpty() || !email.matches(emailRegex)) {
                return ResponseEntity.badRequest().body(new MessageResponse("Vui lòng nhập địa chỉ email hợp lệ."));
            }

            Optional<Account> existingOpt = accountDAO.findByEmail(email);
            Account account;
            if (existingOpt.isPresent()) {
                Account existing = existingOpt.get();
                if (AccountValidationUtil.isAccountRestricted(existing)) {
                    return restrictedAccountResponse();
                }
                if (existing.getStatus() != null && existing.getStatus() == 0) {
                    return ResponseEntity.status(HttpStatus.FORBIDDEN)
                            .body(new MessageResponse("Tài khoản gắn với email này hiện đã bị khóa."));
                }
                if (Boolean.TRUE.equals(existing.getVerified())) {
                    return ResponseEntity.status(HttpStatus.CONFLICT)
                            .body(new MessageResponse("Email này đã được đăng ký. Vui lòng chuyển sang Đăng nhập bằng mật khẩu hoặc mã OTP."));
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

            String otp = otpUtil.generateOtp();
            try {
                emailUtil.sendOtpEmail(email, otp, EmailUtil.OtpEmailType.REGISTER);
            } catch (MessagingException e) {
                logger.error("Không gửi được email OTP tới {}: {}", email, e.getMessage());
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                        .body(new MessageResponse("Không thể gửi mã OTP qua email, vui lòng thử lại sau."));
            }

            Verifications verifications = new Verifications();
            verifications.setAccount(account);
            verifications.setPurpose(Verifications.PURPOSE_VERIFY_EMAIL);
            verifications.setCodeHash(TokenHashUtil.sha256(otp));
            verifications.setAttemptCount(0);
            verifications.setCreatedAt(LocalDateTime.now());
            verifications.setExpiresAt(LocalDateTime.now().plusMinutes(10));
            verificationDAO.save(verifications);

            userHistoryService.logUserAction(
                    account.getId(),
                    UserActionType.SIGNUP,
                    String.format("Yêu cầu đăng ký nhanh qua Email OTP (%s)", email),
                    request.getRemoteAddr(),
                    request.getHeader("User-Agent"));

            return ResponseEntity.ok(Map.of(
                    "message", "Đã gửi mã OTP xác thực đến email của bạn. Vui lòng nhập mã để hoàn tất đăng ký.",
                    "id", account.getId(),
                    "email", account.getEmail(),
                    "requiresOtp", true));
        } catch (Exception e) {
            logger.error("Đăng ký nhanh bằng email thất bại: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Đăng ký thất bại: " + e.getMessage()));
        }
    }

    /**
     * Đăng nhập nhanh bằng Email OTP — Bước 1: Gửi mã OTP tới email đã đăng ký.
     */
    @PostMapping("/login-otp/request")
    public ResponseEntity<?> requestLoginOtp(@RequestBody Map<String, String> payload) {
        String rawEmail = payload != null ? payload.get("email") : null;
        String email = rawEmail != null ? rawEmail.trim().toLowerCase() : "";
        if (email.isEmpty()) {
            return ResponseEntity.badRequest().body(new MessageResponse("Vui lòng nhập địa chỉ email."));
        }

        Optional<Account> accountOpt = accountDAO.findByEmail(email);
        if (accountOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new MessageResponse("Email chưa được đăng ký trong hệ thống. Bạn có thể chuyển sang tab Đăng ký."));
        }

        Account account = accountOpt.get();
        if (AccountValidationUtil.isAccountRestricted(account)) {
            return restrictedAccountResponse();
        }
        if (account.getStatus() != null && account.getStatus() == 0) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Tài khoản của bạn đã bị khóa hoặc ngừng hoạt động."));
        }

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
        verification.setPurpose(Verifications.PURPOSE_VERIFY_EMAIL);
        verification.setCodeHash(TokenHashUtil.sha256(otp));
        verification.setAttemptCount(0);
        verification.setCreatedAt(LocalDateTime.now());
        verification.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        verificationDAO.save(verification);

        return ResponseEntity.ok(Map.of(
                "message", "Mã OTP đăng nhập đã được gửi đến email của bạn (hiệu lực 10 phút).",
                "id", account.getId(),
                "email", account.getEmail()));
    }

    /**
     * Đăng nhập nhanh bằng Email OTP — Bước 2: Xác thực OTP và cấp JWT đăng nhập ngay.
     */
    @Transactional
    @PostMapping("/login-otp/verify")
    public ResponseEntity<?> verifyLoginOtp(@RequestBody Map<String, String> payload, HttpServletRequest request) {
        String rawEmail = payload != null ? payload.get("email") : null;
        String rawId = payload != null ? payload.get("id") : null;
        String rawOtp = payload != null ? payload.get("otp") : null;

        if (rawOtp == null || rawOtp.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(new MessageResponse("Vui lòng nhập mã OTP."));
        }

        Optional<Account> accountOpt = Optional.empty();
        if (rawEmail != null && !rawEmail.trim().isEmpty()) {
            accountOpt = accountDAO.findByEmail(rawEmail.trim().toLowerCase());
        } else if (rawId != null && !rawId.trim().isEmpty()) {
            accountOpt = accountDAO.findById(rawId.trim());
        }

        if (accountOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new MessageResponse("Không tìm thấy tài khoản tương ứng."));
        }

        Account account = accountOpt.get();
        if (AccountValidationUtil.isAccountRestricted(account)) {
            return restrictedAccountResponse();
        }
        if (account.getStatus() != null && account.getStatus() == 0) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Tài khoản của bạn đã bị khóa hoặc ngừng hoạt động."));
        }

        ResponseEntity<?> otpError = validateAndConsumeEmailOtp(account, rawOtp.trim());
        if (otpError != null) {
            return otpError;
        }

        if (!Boolean.TRUE.equals(account.getVerified())) {
            account.setVerified(true);
            account = accountDAO.save(account);
        }

        return ResponseEntity.ok(issueJwtSession(account, request, "Email OTP"));
    }

    @Transactional
    @PostMapping("/signup")
    public ResponseEntity<?> registerUser(@Valid @RequestBody SignupRequest signUpRequest, HttpServletRequest request) {
        try {
            // Validate required fields
            if (signUpRequest.getId() == null || signUpRequest.getId().trim().isEmpty()) {
                return ResponseEntity.badRequest().body(new MessageResponse("ID không được để trống"));
            }
            if (signUpRequest.getFullname() == null || signUpRequest.getFullname().trim().isEmpty()) {
                return ResponseEntity.badRequest().body(new MessageResponse("Họ tên không được để trống"));
            }
            if (signUpRequest.getPassword() == null || signUpRequest.getPassword().trim().isEmpty()) {
                return ResponseEntity.badRequest().body(new MessageResponse("Mật khẩu không được để trống"));
            }

            // Validate email format
            String emailRegex = "^[A-Za-z0-9+_.-]+@(.+)$";
            if (signUpRequest.getEmail() == null || !signUpRequest.getEmail().matches(emailRegex)) {
                return ResponseEntity.badRequest().body(new MessageResponse("Email không hợp lệ"));
            }

            // Validate phone number (must be 10 digits)
            String phoneRegex = "^[0-9]{10}$";
            if (signUpRequest.getPhone() == null || !signUpRequest.getPhone().matches(phoneRegex)) {
                return ResponseEntity.badRequest().body(new MessageResponse("Số điện thoại phải có 10 chữ số"));
            }

            // Password strength validation
            if (signUpRequest.getPassword().length() < 8) {
                return ResponseEntity.badRequest().body(new MessageResponse("Mật khẩu phải có ít nhất 8 ký tự"));
            }

            // Check for existing account (surface restriction notice if soft-deleted into Trash)
            Optional<Account> existingById = accountDAO.findById(signUpRequest.getId());
            if (existingById.isPresent()) {
                if (AccountValidationUtil.isAccountRestricted(existingById.get())) {
                    return restrictedAccountResponse();
                }
                logger.warn("ID đã tồn tại trong hệ thống: {}", signUpRequest.getId());
                return ResponseEntity.badRequest().body(new MessageResponse("ID đã tồn tại trong hệ thống!"));
            }
            Optional<Account> existingByEmail = accountDAO.findByEmail(signUpRequest.getEmail());
            if (existingByEmail.isPresent()) {
                if (AccountValidationUtil.isAccountRestricted(existingByEmail.get())) {
                    return restrictedAccountResponse();
                }
                logger.warn("Email đã được sử dụn: {}", signUpRequest.getEmail());
                return ResponseEntity.badRequest().body(new MessageResponse("Email đã được sử dụng!"));
            }
            Optional<Account> existingByPhone = accountDAO.findByPhone(signUpRequest.getPhone());
            if (existingByPhone.isPresent()) {
                if (AccountValidationUtil.isAccountRestricted(existingByPhone.get())) {
                    return restrictedAccountResponse();
                }
                logger.warn("Số điện thoại đã được sử dụng: {}", signUpRequest.getPhone());
                return ResponseEntity.badRequest().body(new MessageResponse("Số điện thoại đã được sử dụng!"));
            }

            // Create new account
            Account account = new Account(
                    signUpRequest.getId(),
                    signUpRequest.getPhone(),
                    signUpRequest.getFullname(),
                    signUpRequest.getEmail(),
                    encoder.encode(signUpRequest.getPassword()));

            account.setGender(signUpRequest.getGender());
            account.setStatus(1);
            account.setCreatedDate(new Date());
            account.setVerified(false);

            // Security: Public self-registration ALWAYS receives ERole.USER regardless of client payload
            Set<Role> roles = new HashSet<>();
            Role userRole = roleRepository.findByName(ERole.USER)
                    .orElseThrow(() -> new IllegalStateException(
                            "Không tìm thấy vai trò USER trong bảng Roles"));
            roles.add(userRole);
            account.setRoles(roles);

            // Tạo và gửi OTP
            String otp = otpUtil.generateOtp();
            try {
                emailUtil.sendOtpEmail(signUpRequest.getEmail(), otp, EmailUtil.OtpEmailType.REGISTER);
            } catch (MessagingException e) {
                logger.error("Không gửi được email OTP tới {}: {}", signUpRequest.getEmail(), e.getMessage());
                throw new RuntimeException("Không thể gửi OTP, vui lòng thử lại sau!");
            }

            Verifications verifications = new Verifications();
            verifications.setAccount(account);
            verifications.setPurpose(Verifications.PURPOSE_VERIFY_EMAIL);
            verifications.setCodeHash(TokenHashUtil.sha256(otp));
            verifications.setAttemptCount(0);
            verifications.setCreatedAt(LocalDateTime.now());
            verifications.setExpiresAt(LocalDateTime.now().plusMinutes(10));
            account.setVerifications(Collections.singletonList(verifications));

            // Save account
            account = accountDAO.save(account);

            // Log successful registration
            String rolesStr = roles.stream()
                    .map(role -> role.getName().toString())
                    .collect(Collectors.joining(", "));

            userHistoryService.logUserAction(
                    account.getId(),
                    UserActionType.SIGNUP,
                    String.format("""
                            Đăng ký tài khoản thành công
                            Chi tiết:
                            - ID: %s
                            - Họ tên: %s
                            - Vai trò: %s""",
                            account.getId(),
                            account.getFullname(),
                            rolesStr),
                    request.getRemoteAddr(),
                    request.getHeader("User-Agent"));

            logger.info("Người dùng mới đã đăng ký - ID: {}, Name: {}, Roles: {}",
                    account.getId(), account.getFullname(), rolesStr);

            return ResponseEntity
                    .ok(new MessageResponse("Đăng ký thành công! Vui lòng kiểm tra email để xác thực tài khoản."));

        } catch (Exception e) {
            logger.error("Đăng ký không thành công: {}", e.getMessage());
            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Đăng ký thất bại: " + e.getMessage()));
        }
    }

    @PutMapping("/change-password")
    public ResponseEntity<?> changePassword(
            @RequestBody ChangePasswordRequest changePasswordRequest,
            HttpServletRequest request) {
        try {
            logger.info("Change password request received: {}", changePasswordRequest.getId());
            logger.debug(
                    "Request details - oldPassword length: {}, newPassword length: {}, confirmNewPassword length: {}",
                    changePasswordRequest.getOldPassword() != null ? changePasswordRequest.getOldPassword().length()
                            : 0,
                    changePasswordRequest.getNewPassword() != null ? changePasswordRequest.getNewPassword().length()
                            : 0,
                    changePasswordRequest.getConfirmNewPassword() != null
                            ? changePasswordRequest.getConfirmNewPassword().length()
                            : 0);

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

            Account securityAccount = accountDAO.findById(targetId)
                    .orElseThrow(() -> {
                        logger.error("User not found with ID: {}", targetId);
                        return new UsernameNotFoundException(
                                "Không tìm thấy người dùng " + targetId);
                    });

            logger.info("User found: {}", securityAccount.getId());

            boolean accountHasPassword = securityAccount.getHasPassword();

            if (accountHasPassword) {
                if (changePasswordRequest.getOldPassword() == null
                        || changePasswordRequest.getOldPassword().trim().isEmpty()) {
                    logger.error("Old password is missing or empty for user: {}", securityAccount.getId());
                    return ResponseEntity
                            .badRequest()
                            .body(new MessageResponse("Mật khẩu hiện tại không được để trống"));
                }

                if (!encoder.matches(changePasswordRequest.getOldPassword(), securityAccount.getPassword())) {
                    logger.warn("Invalid old password for user ID: {}", changePasswordRequest.getId());
                    return ResponseEntity
                            .badRequest()
                            .body(new MessageResponse("Mật khẩu hiện tại không đúng"));
                }
            }

            if (changePasswordRequest.getNewPassword() == null
                    || changePasswordRequest.getNewPassword().trim().isEmpty()) {
                logger.error("New password is missing or empty for user: {}", securityAccount.getId());
                return ResponseEntity
                        .badRequest()
                        .body(new MessageResponse("Mật khẩu mới không được để trống"));
            }

            if (changePasswordRequest.getNewPassword().length() < 8) {
                logger.error("New password too short for user: {}", securityAccount.getId());
                return ResponseEntity
                        .badRequest()
                        .body(new MessageResponse("Mật khẩu mới phải có ít nhất 8 ký tự"));
            }

            if (!changePasswordRequest.getNewPassword().equals(changePasswordRequest.getConfirmNewPassword())) {
                logger.warn("New password and confirmation don't match for user ID: {}", changePasswordRequest.getId());
                return ResponseEntity
                        .badRequest()
                        .body(new MessageResponse("Mật khẩu mới và mật khẩu xác nhận không khớp"));
            }

            securityAccount.setPassword(encoder.encode(changePasswordRequest.getNewPassword()));
            accountDAO.save(securityAccount);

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
            logger.info("Password updated for user ID: {} (initialSetup={})", securityAccount.getId(), !accountHasPassword);
            return ResponseEntity
                    .ok()
                    .body(Map.of("message", successMsg, "hasPassword", true));
        } catch (UsernameNotFoundException e) {
            logger.error("User not found during password change: {}", e.getMessage());
            return ResponseEntity
                    .status(HttpStatus.NOT_FOUND)
                    .body(new MessageResponse(e.getMessage()));
        } catch (Exception e) {
            logger.error("Error changing password: ", e);
            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Có lỗi xảy ra trong quá trình đổi mật khẩu: " + e.getMessage()));
        }
    }

    @Transactional
    @PostMapping("/verify-account")
    public ResponseEntity<?> verifyOtp(@RequestBody Map<String, String> payload, HttpServletRequest request) {
        String otp = payload != null ? payload.get("otp") : null;
        String id = payload != null ? payload.get("id") : null;
        String email = payload != null ? payload.get("email") : null;

        if (otp == null || otp.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(new MessageResponse("Vui lòng nhập mã OTP."));
        }

        Optional<Account> accountOpt = Optional.empty();
        if (email != null && !email.trim().isEmpty()) {
            accountOpt = accountDAO.findByEmail(email.trim().toLowerCase());
        }
        if (accountOpt.isEmpty() && id != null && !id.trim().isEmpty()) {
            accountOpt = accountDAO.findById(id.trim());
            if (accountOpt.isEmpty()) {
                accountOpt = accountDAO.findByEmail(id.trim().toLowerCase());
            }
        }

        if (accountOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new MessageResponse("Không tìm thấy tài khoản cần xác thực."));
        }

        Account securityAccount = accountOpt.get();
        if (AccountValidationUtil.isAccountRestricted(securityAccount)) {
            return restrictedAccountResponse();
        }
        if (securityAccount.getStatus() != null && securityAccount.getStatus() == 0) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Tài khoản đã bị khóa hoặc ngừng hoạt động."));
        }

        ResponseEntity<?> otpError = validateAndConsumeEmailOtp(securityAccount, otp.trim());
        if (otpError != null) {
            return otpError;
        }

        securityAccount.setVerified(true);
        securityAccount = accountDAO.save(securityAccount);

        // Tự động đăng nhập ngay sau khi xác thực OTP thành công (không cần đăng nhập lại)
        return ResponseEntity.ok(issueJwtSession(securityAccount, request, "Xác thực OTP đăng ký"));
    }

    private ResponseEntity<?> validateAndConsumeEmailOtp(Account account, String rawOtp) {
        List<Verifications> verifications = verificationDAO.findByAccountIdAndPurposeOrderByCreatedAtDesc(
                account.getId(), Verifications.PURPOSE_VERIFY_EMAIL);

        if (verifications.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Chưa có mã xác thực cho tài khoản này. Vui lòng yêu cầu gửi lại OTP."));
        }

        Verifications latest = verifications.get(0);
        if (latest.getUsedAt() != null) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Mã OTP này đã được sử dụng. Vui lòng yêu cầu mã mới."));
        }
        int attempts = latest.getAttemptCount() != null ? latest.getAttemptCount() : 0;
        if (attempts >= 5) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Bạn đã nhập sai quá 5 lần. Vui lòng yêu cầu mã OTP mới."));
        }
        if (latest.getExpiresAt() != null && latest.getExpiresAt().isBefore(LocalDateTime.now())) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Mã OTP đã hết hạn. Vui lòng yêu cầu mã mới."));
        }
        if (!TokenHashUtil.constantTimeEquals(latest.getCodeHash(), rawOtp)) {
            latest.setAttemptCount(attempts + 1);
            verificationDAO.save(latest);
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Mã OTP không chính xác."));
        }

        latest.setUsedAt(LocalDateTime.now());
        verificationDAO.save(latest);
        return null;
    }

    private JwtResponseDTO issueJwtSession(Account account, HttpServletRequest request, String loginMethod) {
        String userId = account.getId();
        cleanupExistingTokens(userId);

        Account loaded = accountDAO.findByEmailWithRoles(account.getEmail()).orElse(account);
        loaded.setLastLogin(LocalDateTime.now());
        accountDAO.save(loaded);
        UserDetailsImpl userDetails = UserDetailsImpl.build(loaded);

        String jwt = jwtUtils.generateTokenFromUsername(userId);
        RefreshToken refreshToken = refreshTokenService.createRefreshToken(userId);
        
        tokenManager.saveToken(userId, jwt, System.currentTimeMillis() + jwtUtils.getJwtExpirationMs());

        List<String> roles = userDetails.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .map(role -> role.replaceFirst("^ROLE_", ""))
                .collect(Collectors.toList());

        String gender = (userDetails.getGender() != null) ? userDetails.getGender().toString() : "Không xác định";
        logSuccessfulLogin(userDetails, roles, request, loginMethod);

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
                refreshToken.getToken(),
                "Bearer",
                roles);
        dto.setHasPassword(loaded.getHasPassword());
        dto.setAuthProvider(loaded.getAuthProvider() != null ? loaded.getAuthProvider() : "LOCAL");
        return dto;
    }

    private String generateUniqueAccountIdFromEmail(String email) {
        String local = email.contains("@") ? email.substring(0, email.indexOf('@')) : email;
        String base = local.replaceAll("[^a-zA-Z0-9_]", "").toLowerCase();
        if (base.length() < 3) {
            base = "user_" + base;
        }
        if (base.length() > 40) {
            base = base.substring(0, 40);
        }
        String candidate = base;
        int suffix = 1;
        while (accountDAO.existsById(candidate)) {
            candidate = base + "_" + (1000 + (suffix * 37) % 8999);
            suffix++;
        }
        return candidate;
    }

    @PutMapping("/regenerate-otp")
    public ResponseEntity<?> regenerateOtp(@RequestBody Map<String, String> requestBody) {
        String email = requestBody.get("email");
        if (email == null || email.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(new MessageResponse("Email không được để trống!"));
        }
        Optional<Account> securityAccountOpt = accountDAO.findByEmail(email);

        if (!securityAccountOpt.isPresent()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new MessageResponse("Không tìm thấy người dùng với email này: " + email));
        }
        Account securityAccount = securityAccountOpt.get();
        if (AccountValidationUtil.isAccountRestricted(securityAccount)) {
            return restrictedAccountResponse();
        }
        String otp = otpUtil.generateOtp();
        try {
            emailUtil.sendOtpEmail(email, otp, EmailUtil.OtpEmailType.VERIFY);
        } catch (MessagingException e) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Không thể gửi OTP qua email, vui lòng thử lại sau."));
        }

        Verifications newVerification = new Verifications();
        newVerification.setAccount(securityAccount);
        newVerification.setPurpose(Verifications.PURPOSE_VERIFY_EMAIL);
        newVerification.setCodeHash(TokenHashUtil.sha256(otp));
        newVerification.setAttemptCount(0);
        newVerification.setCreatedAt(LocalDateTime.now());
        newVerification.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        verificationDAO.save(newVerification);

        return ResponseEntity
                .ok(new MessageResponse("Mã OTP đã được cập nhật. Vui lòng xác minh tài khoản trong vòng 10 phút."));
    }

    // Gửi email quên mật khẩu
    @PutMapping("/forgot-password")
    public ResponseEntity<?> sendForgotPasswordEmail(@RequestBody NewOtp newOtp) {
        // Validate email format
        if (newOtp.getEmail() == null || newOtp.getEmail().isEmpty()) {
            return ResponseEntity.badRequest().body(new MessageResponse("Email không được để trống"));
        }

        // Check if email exists
        Optional<Account> userOpt = accountDAO.findByEmail(newOtp.getEmail());
        if (!userOpt.isPresent()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new MessageResponse("Email không tồn tại trong hệ thống"));
        }

        Account user = userOpt.get();
        if (AccountValidationUtil.isAccountRestricted(user)) {
            return restrictedAccountResponse();
        }
        String code = otpUtil.generateOtp();

        Verifications verification = new Verifications();
        verification.setAccount(user);
        verification.setPurpose(Verifications.PURPOSE_RESET_PASSWORD);
        verification.setCodeHash(TokenHashUtil.sha256(code));
        verification.setAttemptCount(0);
        verification.setCreatedAt(LocalDateTime.now());
        verification.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        verificationDAO.save(verification);

        try {
            emailUtil.sendOtpEmail(newOtp.getEmail(), code, EmailUtil.OtpEmailType.RESET_PASSWORD);
        } catch (MessagingException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Không thể gửi email. Vui lòng thử lại sau."));
        }

        return ResponseEntity
                .ok(new MessageResponse("Mã OTP đã được gửi đến email của bạn. Vui lòng kiểm tra hộp thư."));
    }

    @PutMapping("/reset-password")
    public ResponseEntity<?> resetPassword(
            @RequestBody ForgotPassword forgotPassword,
            HttpServletRequest request) {
        if (forgotPassword.getCode() == null || forgotPassword.getCode().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(new MessageResponse("Vui lòng nhập mã OTP."));
        }
        if (forgotPassword.getNewPassword() == null || forgotPassword.getNewPassword().trim().length() < 8) {
            return ResponseEntity.badRequest().body(new MessageResponse("Mật khẩu mới phải có ít nhất 8 ký tự."));
        }

        Verifications verification = verificationDAO
                .findFirstByCodeHashAndPurposeAndUsedAtIsNullOrderByCreatedAtDesc(
                        TokenHashUtil.sha256(forgotPassword.getCode().trim()),
                        Verifications.PURPOSE_RESET_PASSWORD)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "OTP không hợp lệ hoặc đã được sử dụng."));

        int attempts = verification.getAttemptCount() != null ? verification.getAttemptCount() : 0;
        if (attempts >= 5) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new MessageResponse("Mã OTP đã bị khóa do nhập sai quá số lần cho phép."));
        }

        boolean isExpired = verification.getExpiresAt() != null
                ? verification.getExpiresAt().isBefore(LocalDateTime.now())
                : Duration.between(verification.getCreatedAt(), LocalDateTime.now()).toMinutes() > 10;

        if (isExpired) {
            return ResponseEntity.badRequest().body(new MessageResponse("OTP đã hết hạn."));
        }

        String accountId = verification.getAccount() != null
                ? verification.getAccount().getId()
                : verification.getAccountId();
        Account user = accountDAO.findById(accountId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản."));
        if (AccountValidationUtil.isAccountRestricted(user)) {
            return restrictedAccountResponse();
        }

        user.setPassword(encoder.encode(forgotPassword.getNewPassword()));
        accountDAO.save(user);

        verification.setUsedAt(LocalDateTime.now());
        verificationDAO.save(verification);
        cleanupUserTokens(user.getId());

        userHistoryService.logUserActionSafely(
                user.getId(),
                UserActionType.RESET_PASSWORD,
                "Đặt lại mật khẩu thành công qua mã OTP email",
                request.getRemoteAddr(),
                request.getHeader("User-Agent"),
                1);

        return ResponseEntity.ok(new MessageResponse("Mật khẩu đã được cập nhật thành công."));
    }

    private static final Logger logger = LoggerFactory.getLogger(AuthController.class);

    @PostMapping("/logout")
    public ResponseEntity<?> logoutUser(HttpServletRequest request) {
        String userId = null;
        try {
            String token = request.getHeader("Authorization");

            if (token != null && token.startsWith("Bearer ")) {
                String jwt = token.substring(7);
                try {
                    userId = jwtUtils.getUserNameFromJwtToken(jwt);

                    // 1. First get account info
                    Account account = accountDAO.findById(userId)
                            .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng"));
                    String rolesStr = getRolesAsString(account);

                    // 2. Log the logout action
                    try {
                        userHistoryService.logUserAction(
                                userId,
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

                    // 3. Clean up SSE connections
                    try {
                        sseService.removeEmittersForUser(userId);
                    } catch (Exception e) {
                        logger.warn("Error cleaning up SSE connections: {}", e.getMessage());
                    }

                    // 4. Finally invalidate & revoke caller token
                    jwtUtils.revokeToken(jwt);
                    cleanupUserTokens(userId);

                } catch (Exception e) {
                    logger.warn("Error during logout process: {}", e.getMessage());
                }
            }

            SecurityContextHolder.clearContext();
            return ResponseEntity.ok(new MessageResponse("Đăng xuất thành công"));

        } catch (Exception e) {
            logger.error("Critical error during logout: {}", e.getMessage());
            SecurityContextHolder.clearContext();
            return ResponseEntity.ok(new MessageResponse("Đăng xuất hoàn tất"));
        }
    }

    private String getRolesAsString(Account account) {
        return account.getRoles().stream()
                .map(role -> role.getName().name())
                .collect(Collectors.joining(", "));
    }

    private void cleanupUserTokens(String userId) {
        try {
            refreshTokenService.deleteByAccountId(userId);
            
            tokenManager.removeToken(userId);
        } catch (Exception e) {
            logger.error("Token cleanup failed for user {}: {}", userId, e.getMessage());
            // Continue with logout even if token cleanup fails
        }
    }

    private ResponseEntity<MessageResponse> restrictedAccountResponse() {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(new MessageResponse(
                        AccountValidationUtil.ACCOUNT_RESTRICTED_MESSAGE,
                        AccountValidationUtil.ACCOUNT_RESTRICTED_CODE));
    }

    // Thêm endpoint để refresh token
    @PostMapping("/refreshtoken")
    public ResponseEntity<?> refreshtoken(@Valid @RequestBody TokenRefreshRequest request) {
        String requestRefreshToken = request.getRefreshToken();

        return refreshTokenService.findByToken(requestRefreshToken)
                .map(token -> {
                    refreshTokenService.verifyExpiration(token);
                    Account account = token.getAccount();
                    if (AccountValidationUtil.isAccountRestricted(account)) {
                        throw new TokenRefreshException(
                                requestRefreshToken,
                                AccountValidationUtil.ACCOUNT_RESTRICTED_MESSAGE);
                    }
                    if (account.getStatus() != null && account.getStatus() == 0) {
                        throw new TokenRefreshException(requestRefreshToken, "Tài khoản đã bị khóa hoặc ngừng hoạt động!");
                    }
                    String newToken = jwtUtils.generateTokenFromUsername(account.getId());
                    
                    tokenManager.saveToken(account.getId(), newToken,
                            System.currentTimeMillis() + jwtUtils.getJwtExpirationMs());
                    return ResponseEntity.ok(new TokenRefreshResponse(newToken, requestRefreshToken));
                })
                .orElseThrow(() -> new TokenRefreshException(requestRefreshToken,
                        "Refresh token không có trong database!"));
    }

}
