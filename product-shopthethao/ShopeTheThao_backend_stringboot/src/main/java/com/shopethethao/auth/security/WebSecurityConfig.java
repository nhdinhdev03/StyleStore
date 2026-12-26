package com.shopethethao.auth.security;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

import jakarta.servlet.DispatcherType;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestCustomizers;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.security.web.header.writers.StaticHeadersWriter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.shopethethao.auth.otp.util.AccountLockedException;
import com.shopethethao.auth.security.jwt.filter.AuthTokenFilter;
import com.shopethethao.auth.security.jwt.handler.AuthEntryPointJwt;
import com.shopethethao.auth.security.oauth2google.CustomOAuth2UserService;
import com.shopethethao.auth.security.oauth2google.GoogleAuthService;
import com.shopethethao.auth.security.oauth2google.HttpCookieOAuth2AuthorizationRequestRepository;
import com.shopethethao.auth.security.oauth2google.OAuth2AuthenticationFailureHandler;
import com.shopethethao.auth.security.oauth2google.OAuth2AuthenticationSuccessHandler;
import com.shopethethao.auth.security.oauth2google.VerifiedGoogleUser;
import com.shopethethao.auth.security.user.service.UserDetailsServiceImpl;

@Configuration
@EnableMethodSecurity
public class WebSecurityConfig {

    private final OAuth2AuthenticationSuccessHandler oauth2AuthenticationSuccessHandler;
    private final CustomOAuth2UserService customOAuth2UserService;

    @Autowired
    UserDetailsServiceImpl userDetailsService;

    @Autowired
    private AuthEntryPointJwt unauthorizedHandler;

    @Autowired
    private HttpCookieOAuth2AuthorizationRequestRepository cookieAuthorizationRequestRepository;

    @Autowired
    private OAuth2AuthenticationFailureHandler oauth2AuthenticationFailureHandler;

    @Autowired
    private GoogleAuthService googleAuthService;

    @Autowired(required = false)
    private ClientRegistrationRepository clientRegistrationRepository;

    WebSecurityConfig(CustomOAuth2UserService customOAuth2UserService,
            OAuth2AuthenticationSuccessHandler oauth2AuthenticationSuccessHandler) {
        this.customOAuth2UserService = customOAuth2UserService;
        this.oauth2AuthenticationSuccessHandler = oauth2AuthenticationSuccessHandler;
    }

    @Bean
    public AuthTokenFilter authenticationJwtTokenFilter() {
        return new AuthTokenFilter();
    }

    @Bean
    public DaoAuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider();
        authProvider.setUserDetailsService(userDetailsService);
        authProvider.setPasswordEncoder(passwordEncoder());
        return authProvider;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration authConfig) throws Exception {
        return authConfig.getAuthenticationManager();
    }

    @Bean
    public BCryptPasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public OAuth2UserService<OidcUserRequest, OidcUser> customOidcUserService() {
        OidcUserService delegate = new OidcUserService();
        return userRequest -> {
            OidcUser oidcUser = delegate.loadUser(userRequest);
            String sub = oidcUser.getSubject();
            String email = oidcUser.getEmail();
            Boolean emailVerified = oidcUser.getEmailVerified();
            if (sub == null || sub.isBlank() || email == null || email.isBlank()) {
                throw new OAuth2AuthenticationException(
                        new OAuth2Error("invalid_user_info", "Google không cung cấp đầy đủ thông tin tài khoản.", null));
            }
            if (!Boolean.TRUE.equals(emailVerified)) {
                throw new OAuth2AuthenticationException(
                        new OAuth2Error("unverified_email", "Email Google chưa được xác minh.", null));
            }
            try {
                googleAuthService.authenticateOrRegister(new VerifiedGoogleUser(
                        sub.trim(),
                        email.trim().toLowerCase(),
                        oidcUser.getFullName(),
                        oidcUser.getPicture(),
                        true));
                return oidcUser;
            } catch (AccountLockedException ex) {
                throw new OAuth2AuthenticationException(
                        new OAuth2Error(ex.getCode() != null ? ex.getCode() : "account_locked", ex.getMessage(), null),
                        ex);
            } catch (IllegalStateException ex) {
                throw new OAuth2AuthenticationException(
                        new OAuth2Error("google_email_conflict", ex.getMessage(), null),
                        ex);
            }
        };
    }

    @Value("${app.cors.allowed-origins:http://localhost:3000,http://127.0.0.1:3000,http://192.168.1.69:3000,http://192.168.1.21:3000,capacitor://localhost,ionic://localhost}")
    private String allowedOriginsProperty;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http.cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(csrf -> csrf.disable())
            .headers(headers -> headers
                .frameOptions(frame -> frame.deny())
                .contentTypeOptions(cto -> {})
                .httpStrictTransportSecurity(hsts -> hsts
                    .includeSubDomains(true)
                    .maxAgeInSeconds(31536000))
                .contentSecurityPolicy(csp -> csp
                    .policyDirectives("default-src 'none'; frame-ancestors 'none'"))
                .referrerPolicy(ref -> ref.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                .addHeaderWriter(new StaticHeadersWriter("Permissions-Policy", "camera=(), microphone=(), geolocation=()"))
                .addHeaderWriter(new StaticHeadersWriter("Cross-Origin-Opener-Policy", "same-origin-allow-popups")))
            .exceptionHandling(exception -> exception.authenticationEntryPoint(unauthorizedHandler))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> {
                auth.dispatcherTypeMatchers(DispatcherType.ASYNC, DispatcherType.ERROR).permitAll();
                auth.requestMatchers(HttpMethod.OPTIONS, "/**").permitAll();
                auth.requestMatchers("/error/**", "/oauth2/**", "/login/oauth2/**", "/api/security/turnstile/**").permitAll();

                // Public authentication endpoints
                auth.requestMatchers(
                        "/api/auth/signin",
                        "/api/auth/signup",
                        "/api/auth/signup-email",
                        "/api/auth/google",
                        "/api/auth/google/config",
                        "/api/auth/oauth2/exchange",
                        "/api/auth/login-otp/request",
                        "/api/auth/login-otp/verify",
                        "/api/auth/verify-account",
                        "/api/auth/regenerate-otp",
                        "/api/auth/forgot-password",
                        "/api/auth/reset-password",
                        "/api/auth/refreshtoken",
                        "/api/auth/logout").permitAll();
                auth.requestMatchers("/api/auth/change-password").authenticated();

                // Public read-only storefront catalog, locations, vouchers validate, colors, comments, cancel reasons, and uploaded images
                auth.requestMatchers(HttpMethod.GET,
                        "/api/products", "/api/products/**",
                        "/api/categories", "/api/categories/**",
                        "/api/brands", "/api/brands/**",
                        "/api/size", "/api/size/**",
                        "/api/colors", "/api/colors/**",
                        "/api/productsizes", "/api/productsizes/**",
                        "/api/product-variants", "/api/product-variants/**",
                        "/api/productattributes", "/api/productattributes/**",
                        "/api/productattributemappings", "/api/productattributemappings/**",
                        "/api/productimages", "/api/productimages/**",
                        "/api/locations", "/api/locations/**",
                        "/api/vouchers/validate",
                        "/api/announcements/active",
                        "/api/announcements/top-bar/active",
                        "/api/hero-slides/active",
                        "/api/motion-showcase/active",
                        "/api/comment/product/**", "/api/comment/get/all",
                        "/api/cancel-reason/**",
                        "/api/upload/**").permitAll();

                // Public feedback submission, AI shopping assistant, payment capabilities & signed gateway webhooks
                auth.requestMatchers(HttpMethod.POST, "/api/feedback/submit", "/api/ai/chat").permitAll();
                auth.requestMatchers(HttpMethod.GET, "/api/ai/status", "/api/payments/config").permitAll();
                // Gateway webhooks are fail-closed via HMAC-SHA256 / X-Secret-Key / API Key inside PaymentProvider adapters
                auth.requestMatchers(HttpMethod.POST, "/api/payments/webhook/**").permitAll();
                auth.requestMatchers(HttpMethod.POST, "/api/payments/admin/*/reconcile", "/api/payments/admin/*/refund").hasAnyRole("ADMIN", "MANAGER");
                auth.requestMatchers("/api/payments/admin/**").hasAnyRole("ADMIN", "MANAGER", "STAFF");
                auth.requestMatchers("/api/payments/**").authenticated();

                // VULN-C01 FIX: Explicitly lock /api/invoice/get/all BEFORE customer /api/invoice/get/{id}
                auth.requestMatchers(HttpMethod.GET, "/api/invoice/get/all").hasAnyRole("ADMIN", "MANAGER", "STAFF");

                // VULN-H08 FIX: Restrict /api/accounts/me strictly to GET/PUT (blocks DELETE /api/accounts/me) and /users/me to GET
                auth.requestMatchers(HttpMethod.GET, "/api/accounts/me", "/users/me").authenticated();
                auth.requestMatchers(HttpMethod.PUT, "/api/accounts/me").authenticated();
                auth.requestMatchers("/api/account-addresses/**").authenticated();

                // VULN-C02 FIX: Only ADMIN/MANAGER/STAFF can overwrite, delete, or URL-fetch server images
                auth.requestMatchers(HttpMethod.POST, "/api/upload/from-url").hasAnyRole("ADMIN", "MANAGER", "STAFF");
                auth.requestMatchers(HttpMethod.PUT, "/api/upload/**").hasAnyRole("ADMIN", "MANAGER", "STAFF");
                auth.requestMatchers(HttpMethod.DELETE, "/api/upload/**").hasAnyRole("ADMIN", "MANAGER", "STAFF");

                // Authenticated customer + staff endpoints (fine-grained ownership checked in controllers)
                auth.requestMatchers(HttpMethod.POST, "/api/comment/*/reply").hasAnyRole("ADMIN", "MANAGER");
                auth.requestMatchers(HttpMethod.POST, "/api/invoice", "/api/comment", "/api/upload").authenticated();
                auth.requestMatchers(HttpMethod.GET, "/api/invoice/my-orders", "/api/invoice/get/{id:[0-9]+}").authenticated();
                auth.requestMatchers(HttpMethod.PUT, "/api/invoice/{id:[0-9]+}/status").authenticated();
                auth.requestMatchers(HttpMethod.DELETE, "/api/comment/**").authenticated();

                // Strict ADMIN-only endpoints: detailed operation logs, retention, Trash, Roles management, OTP Verifications, Vouchers, Staff role assignment & Staff deletion, Actuator
                auth.requestMatchers(
                        "/api/userhistory-sse/admin-activities",
                        "/api/userhistory-sse/stream/admin-activities",
                        "/api/userhistory-sse/mark-all-admin-as-read",
                        "/api/userhistory-sse/status",
                        "/api/userhistory-sse/retention",
                        "/api/userhistory-sse/retention/**",
                        "/api/trash",
                        "/api/trash/**",
                        "/api/vouchers",
                        "/api/vouchers/**",
                        "/api/accountStaff/*/roles",
                        "/api/accountRole/**",
                        "/api/verifications",
                        "/api/verifications/**",
                        "/actuator/**").hasRole("ADMIN");
                auth.requestMatchers(HttpMethod.DELETE, "/api/accountStaff/**").hasRole("ADMIN");
                auth.requestMatchers(HttpMethod.POST, "/api/role", "/api/role/**").hasRole("ADMIN");
                auth.requestMatchers(HttpMethod.PUT, "/api/role/**").hasRole("ADMIN");
                auth.requestMatchers(HttpMethod.DELETE, "/api/role/**").hasRole("ADMIN");

                // ADMIN & MANAGER only: read roles, manage customers/staff/locks, edit/delete stock receipts, moderate comments, delete catalog & storefront content
                auth.requestMatchers(HttpMethod.GET, "/api/role", "/api/role/**").hasAnyRole("ADMIN", "MANAGER");
                auth.requestMatchers(
                        "/api/accounts/**",
                        "/api/accountStaff/**",
                        "/api/lockreasons/**").hasAnyRole("ADMIN", "MANAGER");
                auth.requestMatchers(HttpMethod.PUT, "/api/comment/**", "/api/stockReceipts/**", "/api/receiptproduct/**").hasAnyRole("ADMIN", "MANAGER");
                auth.requestMatchers(HttpMethod.POST, "/api/motion-showcase/bulk-delete").hasAnyRole("ADMIN", "MANAGER");
                auth.requestMatchers(HttpMethod.DELETE,
                        "/api/products/**",
                        "/api/categories/**",
                        "/api/brands/**",
                        "/api/size/**",
                        "/api/colors/**",
                        "/api/productsizes/**",
                        "/api/product-variants/**",
                        "/api/productattributes/**",
                        "/api/productattributemappings/**",
                        "/api/productimages/**",
                        "/api/suppliers/**",
                        "/api/stockReceipts/**",
                        "/api/receiptproduct/**",
                        "/api/announcements/**",
                        "/api/hero-slides/**",
                        "/api/motion-showcase/**").hasAnyRole("ADMIN", "MANAGER");

                // ADMIN, MANAGER & STAFF: create/edit catalog products, categories, brands, sizes, attributes, images, suppliers
                auth.requestMatchers(HttpMethod.POST,
                        "/api/products", "/api/products/**",
                        "/api/categories", "/api/categories/**",
                        "/api/brands", "/api/brands/**",
                        "/api/size", "/api/size/**",
                        "/api/colors", "/api/colors/**",
                        "/api/productsizes", "/api/productsizes/**",
                        "/api/product-variants", "/api/product-variants/**",
                        "/api/productattributes", "/api/productattributes/**",
                        "/api/productattributemappings", "/api/productattributemappings/**",
                        "/api/productimages", "/api/productimages/**",
                        "/api/suppliers", "/api/suppliers/**").hasAnyRole("ADMIN", "MANAGER", "STAFF");
                auth.requestMatchers(HttpMethod.PUT,
                        "/api/products/**",
                        "/api/categories/**",
                        "/api/brands/**",
                        "/api/size/**",
                        "/api/colors/**",
                        "/api/productsizes/**",
                        "/api/product-variants/**",
                        "/api/productattributes/**",
                        "/api/productattributemappings/**",
                        "/api/productimages/**",
                        "/api/suppliers/**").hasAnyRole("ADMIN", "MANAGER", "STAFF");

                // ADMIN / MANAGER / STAFF operational endpoints: orders, invoices, announcements (non-delete), hero slides (non-delete), showcase (non-delete), create/view stock receipts, read suppliers, auth login history & SSE tickets
                auth.requestMatchers(
                        "/api/invoice/**",
                        "/api/detailedInvoices/**",
                        "/api/stockReceipts/**",
                        "/api/receiptproduct/**",
                        "/api/announcements",
                        "/api/announcements/**",
                        "/api/hero-slides",
                        "/api/hero-slides/**",
                        "/api/motion-showcase",
                        "/api/motion-showcase/**",
                        "/api/feedback/**",
                        "/api/userhistory-sse/**").hasAnyRole("ADMIN", "MANAGER", "STAFF");
                auth.requestMatchers(HttpMethod.GET,
                        "/api/suppliers", "/api/suppliers/**").hasAnyRole("ADMIN", "MANAGER", "STAFF");

                auth.anyRequest().authenticated();
            })
            .oauth2Login(oauth2 -> {
                oauth2.authorizationEndpoint(authz -> {
                    authz.authorizationRequestRepository(cookieAuthorizationRequestRepository);
                    if (clientRegistrationRepository != null) {
                        DefaultOAuth2AuthorizationRequestResolver resolver =
                                new DefaultOAuth2AuthorizationRequestResolver(
                                        clientRegistrationRepository,
                                        "/oauth2/authorization");
                        resolver.setAuthorizationRequestCustomizer(
                                OAuth2AuthorizationRequestCustomizers.withPkce());
                        authz.authorizationRequestResolver(resolver);
                    }
                });
                oauth2.userInfoEndpoint(userInfo -> userInfo
                        .userService(customOAuth2UserService)
                        .oidcUserService(customOidcUserService()));
                oauth2.successHandler(oauth2AuthenticationSuccessHandler);
                oauth2.failureHandler(oauth2AuthenticationFailureHandler);
            });

        http.authenticationProvider(authenticationProvider());
        http.addFilterBefore(authenticationJwtTokenFilter(), UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();

        List<String> origins = Arrays.stream(allowedOriginsProperty.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toList());
        config.setAllowedOrigins(origins);

        config.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(Arrays.asList("Authorization", "Content-Type", "X-Idempotency-Key", "X-Human-Verification", "Accept", "Origin", "X-Requested-With"));
        config.setExposedHeaders(Arrays.asList("Authorization", "Content-Disposition"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
