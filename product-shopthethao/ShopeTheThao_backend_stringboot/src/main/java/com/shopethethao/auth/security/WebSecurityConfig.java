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
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.shopethethao.auth.security.jwt.filter.AuthTokenFilter;
import com.shopethethao.auth.security.jwt.handler.AuthEntryPointJwt;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestCustomizers;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.security.web.header.writers.StaticHeadersWriter;
import com.shopethethao.auth.security.oauth2google.CustomOAuth2UserService;
import com.shopethethao.auth.security.oauth2google.HttpCookieOAuth2AuthorizationRequestRepository;
import com.shopethethao.auth.security.oauth2google.OAuth2AuthenticationFailureHandler;
import com.shopethethao.auth.security.oauth2google.OAuth2AuthenticationSuccessHandler;
import com.shopethethao.auth.security.user.service.UserDetailsServiceImpl;

@Configuration
@EnableMethodSecurity
public class WebSecurityConfig {

    private final OAuth2AuthenticationSuccessHandler OAuth2AuthenticationSuccessHandler;
    private final CustomOAuth2UserService customOAuth2UserService;

    @Autowired
    UserDetailsServiceImpl userDetailsService;

    @Autowired
    private AuthEntryPointJwt unauthorizedHandler;

    @Autowired
    private HttpCookieOAuth2AuthorizationRequestRepository cookieAuthorizationRequestRepository;

    @Autowired
    private OAuth2AuthenticationFailureHandler oauth2AuthenticationFailureHandler;

    @Autowired(required = false)
    private ClientRegistrationRepository clientRegistrationRepository;

    WebSecurityConfig(CustomOAuth2UserService customOAuth2UserService, 
                     OAuth2AuthenticationSuccessHandler OAuth2AuthenticationSuccessHandler) {
        this.customOAuth2UserService = customOAuth2UserService;
        this.OAuth2AuthenticationSuccessHandler = OAuth2AuthenticationSuccessHandler;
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

    @Value("${app.cors.allowed-origins:http://localhost:3000,http://127.0.0.1:3000,http://192.168.1.69:3000,http://192.168.1.21:3000,capacitor://localhost,ionic://localhost}")
    private String allowedOriginsProperty;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http.cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(csrf -> csrf.disable())
            .headers(headers -> headers
                .frameOptions(frame -> frame.deny())
                .referrerPolicy(ref -> ref.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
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

                // Public read-only storefront catalog, locations, vouchers, colors, comments, cancel reasons, and uploaded images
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

                // Public feedback submission & AI shopping assistant
                auth.requestMatchers(HttpMethod.POST, "/api/feedback/submit", "/api/ai/chat").permitAll();
                auth.requestMatchers(HttpMethod.GET, "/api/ai/status").permitAll();

                // Authenticated customer + staff endpoints (fine-grained ownership checked in controllers)
                auth.requestMatchers("/api/accounts/me", "/api/account-addresses/**", "/users/me").authenticated();
                auth.requestMatchers(HttpMethod.POST, "/api/comment/*/reply").hasAnyRole("ADMIN", "MANAGER");
                auth.requestMatchers(HttpMethod.POST, "/api/upload/from-url").hasAnyRole("ADMIN", "MANAGER", "STAFF");
                auth.requestMatchers(HttpMethod.POST, "/api/invoice", "/api/comment", "/api/upload", "/api/upload/**").authenticated();
                auth.requestMatchers(HttpMethod.GET, "/api/invoice/my-orders", "/api/invoice/get/**").authenticated();
                auth.requestMatchers(HttpMethod.PUT, "/api/invoice/*/status", "/api/upload/**").authenticated();
                auth.requestMatchers(HttpMethod.DELETE, "/api/comment/**", "/api/upload/**").authenticated();

                // Strict ADMIN-only endpoints: detailed operation logs, Trash, Roles management, OTP Verifications, Vouchers, Staff role assignment & Staff deletion
                auth.requestMatchers(
                        "/api/userhistory-sse/admin-activities",
                        "/api/userhistory-sse/stream/admin-activities",
                        "/api/userhistory-sse/mark-all-admin-as-read",
                        "/api/userhistory-sse/status",
                        "/api/trash/**",
                        "/api/vouchers",
                        "/api/vouchers/**",
                        "/api/accountStaff/*/roles",
                        "/api/accountRole/**",
                        "/api/verifications/**").hasRole("ADMIN");
                auth.requestMatchers(HttpMethod.DELETE, "/api/accountStaff/**").hasRole("ADMIN");
                auth.requestMatchers(HttpMethod.POST, "/api/role", "/api/role/**").hasRole("ADMIN");
                auth.requestMatchers(HttpMethod.PUT, "/api/role/**").hasRole("ADMIN");
                auth.requestMatchers(HttpMethod.DELETE, "/api/role/**").hasRole("ADMIN");

                // ADMIN & MANAGER only: read roles, manage customers/staff/locks, mutate catalog/suppliers/vouchers, edit/delete stock receipts, moderate comments
                auth.requestMatchers(HttpMethod.GET, "/api/role", "/api/role/**").hasAnyRole("ADMIN", "MANAGER");
                auth.requestMatchers(
                        "/api/accounts/**",
                        "/api/accountStaff/**",
                        "/api/lockreasons/**").hasAnyRole("ADMIN", "MANAGER");
                // ADMIN & MANAGER only: edit stock receipts, moderate comments
                auth.requestMatchers(HttpMethod.PUT, "/api/comment/**", "/api/stockReceipts/**", "/api/receiptproduct/**").hasAnyRole("ADMIN", "MANAGER");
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
                        "/api/receiptproduct/**").hasAnyRole("ADMIN", "MANAGER");

                // ADMIN / MANAGER / STAFF operational endpoints: orders, invoices, announcements, create/view stock receipts, read suppliers, auth login history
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
                        .userService(customOAuth2UserService));
                oauth2.successHandler(OAuth2AuthenticationSuccessHandler);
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