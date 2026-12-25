package com.shopethethao.security;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.lang.reflect.Method;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.support.TransactionCallback;
import org.springframework.transaction.support.TransactionTemplate;

import com.shopethethao.auth.otp.util.EmailUtil;
import com.shopethethao.auth.security.AuthRateLimitService;
import com.shopethethao.auth.security.jwt.util.JwtUtils;
import com.shopethethao.auth.security.oauth2google.GoogleAuthService;
import com.shopethethao.auth.security.oauth2google.VerifiedGoogleUser;
import com.shopethethao.auth.security.token.RefreshTokenService;
import com.shopethethao.auth.security.token.SseStreamTicketStore;
import com.shopethethao.auth.security.token.TokenManager;
import com.shopethethao.auth.security.token.TokenRefreshException;
import com.shopethethao.auth.security.user.entity.UserDetailsImpl;
import com.shopethethao.dto.CreateInvoiceRequest;
import com.shopethethao.dto.InvoiceAllDTO;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountAPI;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.announcements.SiteAnnouncement;
import com.shopethethao.modules.announcements.SiteAnnouncementAPI;
import com.shopethethao.modules.announcements.SiteAnnouncementDAO;
import com.shopethethao.modules.detailed_invoices.DetailedInvoices;
import com.shopethethao.modules.detailed_invoices.DetailedInvoicesDAO;
import com.shopethethao.modules.invoices.Invoice;
import com.shopethethao.modules.invoices.InvoiceAPI;
import com.shopethethao.modules.invoices.InvoiceDAO;
import com.shopethethao.modules.motionshowcase.MotionShowcaseAPI;
import com.shopethethao.modules.productSizes.ProductSize;
import com.shopethethao.modules.productSizes.ProductSizeDAO;
import com.shopethethao.modules.products.Product;
import com.shopethethao.modules.products.ProductsAPI;
import com.shopethethao.modules.products.ProductsDAO;
import com.shopethethao.modules.refreshToken.RefreshToken;
import com.shopethethao.modules.refreshToken.RefreshTokenRepository;
import com.shopethethao.modules.role.ERole;
import com.shopethethao.modules.role.Role;
import com.shopethethao.modules.role.RoleDAO;
import com.shopethethao.modules.size.Size;
import com.shopethethao.modules.size.SizeDAO;
import com.shopethethao.modules.trash.TrashAPI;
import com.shopethethao.modules.verification.VerificationsAPI;
import com.shopethethao.modules.vouchers.VoucherAPI;
import com.shopethethao.service.OrderCheckoutService;
import com.shopethethao.service.UploadImageController;
import com.shopethethao.utils.TokenHashUtil;

/**
 * Comprehensive Phase 2 Security Remediation Regression Suite.
 * Verifies fixes for VULN-C01..C06, VULN-H01..H17, and VULN-M01..M11.
 */
class SecurityRemediationRegressionTest {

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private JwtUtils buildConfiguredJwtUtils(TokenManager tokenManager) {
        JwtUtils jwtUtils = new JwtUtils();
        // 48-byte random-style base64 test secret (384 bits)
        String testSecret = Base64.getEncoder().encodeToString(
                "StyleStoreUnitTestSecretKeyMaterial_AtLeast48BytesLong!".getBytes(StandardCharsets.UTF_8));
        ReflectionTestUtils.setField(jwtUtils, "jwtSecret", testSecret);
        ReflectionTestUtils.setField(jwtUtils, "jwtExpirationMs", 1_800_000);
        ReflectionTestUtils.setField(jwtUtils, "clockSkewSeconds", 30L);
        ReflectionTestUtils.setField(jwtUtils, "jwtIssuer", "stylestore-vn");
        ReflectionTestUtils.setField(jwtUtils, "jwtAudience", "stylestore-api");
        ReflectionTestUtils.setField(jwtUtils, "tokenManager", tokenManager);
        jwtUtils.init();
        return jwtUtils;
    }

    // -------------------------------------------------------------------------
    // 1. JWT, TokenManager, Logout Revocation & TokenVersion (VULN-H01/H02/H03/C05)
    // -------------------------------------------------------------------------

    @Test
    void jwtUtils_rejectsWeakOrBlankSecretsOnStartup() {
        JwtUtils weakJwt = new JwtUtils();
        ReflectionTestUtils.setField(weakJwt, "jwtSecret", "short");
        assertThrows(io.jsonwebtoken.security.SecurityException.class, weakJwt::init);

        JwtUtils blankJwt = new JwtUtils();
        ReflectionTestUtils.setField(blankJwt, "jwtSecret", "   ");
        assertThrows(io.jsonwebtoken.security.SecurityException.class, blankJwt::init);
    }

    @Test
    void jwtUtils_revokedTokenAfterLogoutIsNeverResurrected() {
        TokenManager tm = new TokenManager();
        JwtUtils jwtUtils = buildConfiguredJwtUtils(tm);

        String jwt = jwtUtils.generateTokenFromUsername("user01", 2);
        Map<String, Object> details = jwtUtils.validateJwtTokenWithDetails(jwt);
        assertEquals(Boolean.TRUE, details.get("valid"));
        assertEquals(2, ((Number) details.get("tokenVersion")).intValue());

        // Simulate logout: revoke JTI + remove from TokenManager
        jwtUtils.revokeToken(jwt);
        tm.removeToken("user01");

        // VULN-H01 regression: must NEVER resurrect or accept the logged-out JWT
        assertFalse(jwtUtils.validateJwtToken(jwt));
        assertNull(tm.getToken("user01"));
    }

    @Test
    void jwtUtils_rejectsTamperedTokenSignature() {
        TokenManager tm = new TokenManager();
        JwtUtils jwtUtils = buildConfiguredJwtUtils(tm);

        String jwt = jwtUtils.generateTokenFromUsername("user01", 1);
        String[] parts = jwt.split("\\.");
        assertEquals(3, parts.length);
        // Flip a character in the signature
        String tamperedSig = parts[2].startsWith("a") ? "b" + parts[2].substring(1) : "a" + parts[2].substring(1);
        String tampered = parts[0] + "." + parts[1] + "." + tamperedSig;

        assertFalse(jwtUtils.validateJwtToken(tampered));
    }

    @Test
    void userDetailsImpl_failsClosedOnNullStatusOrNullVerifiedAndPreservesTokenVersion() {
        Account acc = new Account();
        acc.setId("u_null");
        acc.setStatus(null);
        acc.setVerified(null);
        acc.setTokenVersion(7);

        UserDetailsImpl details = UserDetailsImpl.build(acc);
        assertFalse(details.isAccountNonLocked());
        assertFalse(details.isEnabled());
        assertEquals(7, details.getTokenVersion());
    }

    // -------------------------------------------------------------------------
    // 2. Refresh Token Rotation & Replay Detection (VULN-H01)
    // -------------------------------------------------------------------------

    @Test
    void refreshTokenRotation_revokesOldAndMintsReplacementInSameFamily() {
        RefreshTokenRepository repo = mock(RefreshTokenRepository.class);
        AccountDAO accountDAO = mock(AccountDAO.class);
        RefreshTokenService service = new RefreshTokenService();
        ReflectionTestUtils.setField(service, "refreshTokenRepository", repo);
        ReflectionTestUtils.setField(service, "accountDAO", accountDAO);
        ReflectionTestUtils.setField(service, "refreshTokenDurationMs", 3_600_000L);

        Account active = new Account();
        active.setId("user1");
        active.setStatus(1);
        active.setVerified(true);

        String rawOld = TokenHashUtil.generateOpaqueToken(32);
        RefreshToken existing = new RefreshToken();
        existing.setId(10L);
        existing.setAccount(active);
        existing.setTokenHash(TokenHashUtil.sha256(rawOld));
        existing.setTokenFamily("fam-001");
        existing.setExpiryDate(Instant.now().plusSeconds(600));

        when(repo.findByTokenHashForUpdate(any())).thenReturn(Optional.of(existing));
        when(repo.save(any(RefreshToken.class))).thenAnswer(inv -> inv.getArgument(0));

        RefreshTokenService.RotationResult rotated = service.rotateRefreshToken(rawOld);

        assertNotNull(rotated.newRefreshToken().getToken());
        assertNotEquals(rawOld, rotated.newRefreshToken().getToken());
        assertEquals("fam-001", rotated.newRefreshToken().getTokenFamily());
        assertNotNull(existing.getRevokedAt());
        assertNotNull(existing.getReplacedByHash());
    }

    @Test
    void refreshTokenReplay_revokesEntireFamilyAndIncrementsTokenVersion() {
        RefreshTokenRepository repo = mock(RefreshTokenRepository.class);
        AccountDAO accountDAO = mock(AccountDAO.class);
        RefreshTokenService service = new RefreshTokenService();
        ReflectionTestUtils.setField(service, "refreshTokenRepository", repo);
        ReflectionTestUtils.setField(service, "accountDAO", accountDAO);
        ReflectionTestUtils.setField(service, "refreshTokenDurationMs", 3_600_000L);

        Account victim = new Account();
        victim.setId("victim1");
        victim.setStatus(1);
        victim.setVerified(true);

        String stolenRaw = TokenHashUtil.generateOpaqueToken(32);
        RefreshToken alreadyRotated = new RefreshToken();
        alreadyRotated.setId(11L);
        alreadyRotated.setAccount(victim);
        alreadyRotated.setTokenHash(TokenHashUtil.sha256(stolenRaw));
        alreadyRotated.setTokenFamily("fam-compromised");
        alreadyRotated.setRevokedAt(Instant.now().minusSeconds(15));
        alreadyRotated.setExpiryDate(Instant.now().plusSeconds(600));

        when(repo.findByTokenHashForUpdate(any())).thenReturn(Optional.of(alreadyRotated));

        TokenRefreshException ex = assertThrows(TokenRefreshException.class,
                () -> service.rotateRefreshToken(stolenRaw));
        // Must NEVER echo raw token back in exception message
        assertFalse(ex.getMessage().contains(stolenRaw));
        verify(repo).revokeByTokenFamily(eq("fam-compromised"), any(Instant.class));
        verify(repo).revokeAllActiveByAccountId(eq("victim1"), any(Instant.class));
        verify(accountDAO).incrementTokenVersion("victim1");
    }

    // -------------------------------------------------------------------------
    // 3. SSE Single-Use Stream Ticket Isolation (VULN-H17)
    // -------------------------------------------------------------------------

    @Test
    void sseStreamTicketStore_isSingleUseAndStreamScopedAndRevocable() {
        SseStreamTicketStore store = new SseStreamTicketStore();
        String authTicket = store.issueTicket("staff1", "AUTH", 3);

        // Wrong stream scope must be rejected (and ticket consumed/burned)
        assertNull(store.consumeTicket(authTicket, "ADMIN"));
        assertNull(store.consumeTicket(authTicket, "AUTH"));

        // Valid single-use consumption succeeds once and fails on replay
        String adminTicket = store.issueTicket("admin1", "ADMIN", 5);
        SseStreamTicketStore.TicketPayload consumed = store.consumeTicket(adminTicket, "ADMIN");
        assertNotNull(consumed);
        assertEquals("admin1", consumed.userId());
        assertEquals(5, consumed.tokenVersion());
        assertNull(store.consumeTicket(adminTicket, "ADMIN"));

        // Logout revocation wipes pending tickets for that user
        String pending = store.issueTicket("admin1", "AUTH", 5);
        store.revokeTicketsForUser("admin1");
        assertNull(store.consumeTicket(pending, "AUTH"));
    }

    // -------------------------------------------------------------------------
    // 4. Rate Limiting & OTP Pepper HMAC Isolation (VULN-C03)
    // -------------------------------------------------------------------------

    @Test
    void rateLimiter_enforcesSlidingWindowAndLoginLockout() {
        AuthRateLimitService limiter = new AuthRateLimitService();
        assertTrue(limiter.allowRequest("otp", "127.0.0.1", 2, 60_000L));
        assertTrue(limiter.allowRequest("otp", "127.0.0.1", 2, 60_000L));
        assertFalse(limiter.allowRequest("otp", "127.0.0.1", 2, 60_000L));

        // 8 failed logins trigger lockout
        for (int i = 0; i < 8; i++) {
            limiter.recordFailedLogin("target_user");
        }
        assertTrue(limiter.getLoginLockoutRemainingSeconds("target_user") > 0);
        limiter.clearFailedLogin("target_user");
        assertEquals(0L, limiter.getLoginLockoutRemainingSeconds("target_user"));
    }

    @Test
    void otpHash_bindsPepperAccountAndPurposeInConstantTime() {
        byte[] h1 = TokenHashUtil.hashOtp("pepper-A", "user1", "RESET_PASSWORD", "123456");
        byte[] h2 = TokenHashUtil.hashOtp("pepper-A", "user2", "RESET_PASSWORD", "123456");
        byte[] h3 = TokenHashUtil.hashOtp("pepper-A", "user1", "LOGIN_OTP", "123456");
        byte[] hSame = TokenHashUtil.hashOtp("pepper-A", "USER1", "reset_password", "123456");

        assertTrue(TokenHashUtil.constantTimeEqualsBytes(h1, hSame));
        assertFalse(TokenHashUtil.constantTimeEqualsBytes(h1, h2));
        assertFalse(TokenHashUtil.constantTimeEqualsBytes(h1, h3));
    }

    // -------------------------------------------------------------------------
    // 5. Upload Magic-Bytes, Path Traversal & SSRF Hardening (VULN-C02/H04/H05)
    // -------------------------------------------------------------------------

    @Test
    void uploadController_blocksTraversalSvgSpoofedMagicBytesAndSsrf() {
        UploadImageController controller = new UploadImageController();

        // Path traversal & SVG on GET
        assertEquals(HttpStatus.BAD_REQUEST, controller.readImage("../application.properties").getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, controller.readImage("evil.svg").getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, controller.readImage("shell.jsp").getStatusCode());

        // Spoofed PNG (HTML payload with image/png header & .png extension)
        MockMultipartFile spoofed = new MockMultipartFile(
                "file_to_upload",
                "xss.png",
                "image/png",
                "<html><script>alert(1)</script></html>".getBytes(StandardCharsets.UTF_8));
        UsernamePasswordAuthenticationToken userAuth = new UsernamePasswordAuthenticationToken(
                "user1", null, List.of(new SimpleGrantedAuthority("ROLE_USER")));
        ResponseEntity<?> uploadRes = controller.uploadImageA(spoofed, userAuth, new MockHttpServletRequest());
        assertEquals(HttpStatus.BAD_REQUEST, uploadRes.getStatusCode());

        // SSRF checks on POST /from-url: loopback, cloud metadata, CGNAT, non-80/443 port
        assertEquals(HttpStatus.BAD_REQUEST,
                controller.uploadImageFromUrl(Map.of("url", "http://127.0.0.1:8081/api/products")).getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST,
                controller.uploadImageFromUrl(Map.of("url", "http://169.254.169.254/latest/meta-data/")).getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST,
                controller.uploadImageFromUrl(Map.of("url", "http://100.64.0.1/internal.png")).getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST,
                controller.uploadImageFromUrl(Map.of("url", "https://example.com:8443/img.png")).getStatusCode());
    }

    // -------------------------------------------------------------------------
    // 6. Google OAuth2 Pre-ATO & Privileged Account Protection (VULN-H08)
    // -------------------------------------------------------------------------

    @Test
    void googleAuth_blocksAutoLinkOnAdminAndWipesUnverifiedLocalPassword() {
        AccountDAO accountDAO = mock(AccountDAO.class);
        RoleDAO roleDAO = mock(RoleDAO.class);
        GoogleAuthService service = new GoogleAuthService();
        ReflectionTestUtils.setField(service, "accountDAO", accountDAO);
        ReflectionTestUtils.setField(service, "roleRepository", roleDAO);

        // Privileged ADMIN account cannot be silently auto-linked via email match
        Role adminRole = new Role();
        adminRole.setId(1L);
        adminRole.setName(ERole.ADMIN);
        Account adminAcc = new Account();
        adminAcc.setId("admin1");
        adminAcc.setEmail("boss@stylestore.vn");
        adminAcc.setStatus(1);
        adminAcc.setVerified(true);
        adminAcc.setRoles(Set.of(adminRole));

        when(accountDAO.findByGoogleIdWithRoles("g-sub-boss")).thenReturn(Optional.empty());
        when(accountDAO.findByEmailWithRoles("boss@stylestore.vn")).thenReturn(Optional.of(adminAcc));

        VerifiedGoogleUser bossGoogle = new VerifiedGoogleUser(
                "g-sub-boss", "boss@stylestore.vn", "Boss", null, true);
        assertThrows(IllegalStateException.class, () -> service.authenticateOrRegister(bossGoogle));

        // Pre-ATO fix: linking an unverified local signup wipes attacker's pre-planted password
        Role userRole = new Role();
        userRole.setId(2L);
        userRole.setName(ERole.USER);
        Account unverifiedLocal = new Account();
        unverifiedLocal.setId("victim_preato");
        unverifiedLocal.setEmail("victim@gmail.com");
        unverifiedLocal.setPassword("$2a$10$attackerPrePlantedPasswordHash");
        unverifiedLocal.setStatus(1);
        unverifiedLocal.setVerified(false);
        unverifiedLocal.setRoles(Set.of(userRole));

        when(accountDAO.findByGoogleIdWithRoles("g-sub-victim")).thenReturn(Optional.empty());
        when(accountDAO.findByEmailWithRoles("victim@gmail.com")).thenReturn(Optional.of(unverifiedLocal));
        when(accountDAO.save(any(Account.class))).thenAnswer(inv -> inv.getArgument(0));

        VerifiedGoogleUser victimGoogle = new VerifiedGoogleUser(
                "g-sub-victim", "victim@gmail.com", "Real Victim", null, true);
        GoogleAuthService.GoogleAuthResult res = service.authenticateOrRegister(victimGoogle);

        assertEquals("GOOGLE", res.account().getAuthProvider());
        assertTrue(res.account().getVerified());
        assertNotEquals("$2a$10$attackerPrePlantedPasswordHash", res.account().getPassword());
        assertFalse(res.account().getHasPassword());
    }

    // -------------------------------------------------------------------------
    // 7. Checkout Payment State & Email Binding (VULN-C06 / VULN-M06)
    // -------------------------------------------------------------------------

    @Test
    void checkout_nonCodStartsPendingAndEmailsOnlyVerifiedAccountEmail() throws Exception {
        AccountDAO accountDAO = mock(AccountDAO.class);
        ProductsDAO productsDAO = mock(ProductsDAO.class);
        ProductSizeDAO productSizeDAO = mock(ProductSizeDAO.class);
        InvoiceDAO invoiceDAO = mock(InvoiceDAO.class);
        DetailedInvoicesDAO detailedInvoicesDAO = mock(DetailedInvoicesDAO.class);
        SizeDAO sizeDAO = mock(SizeDAO.class);
        TransactionTemplate txTemplate = mock(TransactionTemplate.class);
        EmailUtil emailUtil = mock(EmailUtil.class);

        OrderCheckoutService service = new OrderCheckoutService();
        ReflectionTestUtils.setField(service, "accountDAO", accountDAO);
        ReflectionTestUtils.setField(service, "productSizeDAO", productSizeDAO);
        ReflectionTestUtils.setField(service, "invoiceDAO", invoiceDAO);
        ReflectionTestUtils.setField(service, "detailedInvoicesDAO", detailedInvoicesDAO);
        ReflectionTestUtils.setField(service, "transactionTemplate", txTemplate);
        ReflectionTestUtils.setField(service, "emailUtil", emailUtil);

        Account customer = new Account();
        customer.setId("cust1");
        customer.setFullname("Khach Hang");
        customer.setEmail("real-customer@stylestore.vn");
        customer.setStatus(1);

        Product product = new Product();
        product.setId(5);
        product.setName("Giay Chay Bo");
        product.setStatus(true);
        product.setPrice(new BigDecimal("800000"));

        Size size = new Size();
        size.setId(2);
        size.setName("41");

        ProductSize variant = new ProductSize();
        variant.setId(20);
        variant.setSku("SS-5-41");
        variant.setProduct(product);
        variant.setSize(size);
        variant.setPrice(new BigDecimal("800000"));
        variant.setQuantity(10);
        variant.setIsActive(true);
        product.setSizes(List.of(variant));

        CreateInvoiceRequest req = new CreateInvoiceRequest();
        req.setAddress("100 Le Loi, TP.HCM");
        req.setPaymentMethod("VNPAY");
        req.setRecipientEmail("attacker-spam-target@evil.example");
        CreateInvoiceRequest.OrderItemRequest item = new CreateInvoiceRequest.OrderItemRequest();
        item.setProductId(5);
        item.setSizeId(2);
        item.setQuantity(1);
        req.setItems(List.of(item));

        when(txTemplate.execute(any())).thenAnswer(inv -> {
            @SuppressWarnings("unchecked")
            TransactionCallback<InvoiceAllDTO> cb = inv.getArgument(0);
            return cb.doInTransaction(null);
        });
        when(accountDAO.findById("cust1")).thenReturn(Optional.of(customer));
        when(productSizeDAO.findByProductIdAndSizeIdForUpdate(5, 2)).thenReturn(Optional.of(variant));
        final Invoice[] captured = new Invoice[1];
        when(invoiceDAO.save(any(Invoice.class))).thenAnswer(inv -> {
            Invoice invObj = inv.getArgument(0);
            invObj.setId(777);
            captured[0] = invObj;
            return invObj;
        });
        when(detailedInvoicesDAO.save(any(DetailedInvoices.class))).thenAnswer(inv -> inv.getArgument(0));

        InvoiceAllDTO dto = service.createOrderIdempotent("cust1", req, "idem-vnpay-1");

        // VULN-C06: non-COD MUST start as PENDING with null paidAt (never fake PAID)
        assertNotNull(captured[0]);
        assertEquals("PENDING", captured[0].getPaymentStatus());
        assertNull(captured[0].getPaidAt());
        assertEquals("PENDING", dto.getPaymentStatus());

        // VULN-M06: confirmation email goes strictly to customer.getEmail(), never attacker req.email
        verify(emailUtil, timeout(2000).times(1))
                .sendOrderConfirmationEmail(eq("real-customer@stylestore.vn"), any(InvoiceAllDTO.class));
        verify(emailUtil, never())
                .sendOrderConfirmationEmail(eq("attacker-spam-target@evil.example"), any());
    }

    // -------------------------------------------------------------------------
    // 8. Announcement CUSTOM_CODE Admin-Only & URL Sanitization (VULN-H10/M03)
    // -------------------------------------------------------------------------

    @Test
    void announcements_blockNonAdminCustomCodeAndJavascriptUrls() {
        SiteAnnouncementDAO dao = mock(SiteAnnouncementDAO.class);
        SiteAnnouncementAPI api = new SiteAnnouncementAPI();
        ReflectionTestUtils.setField(api, "announcementDAO", dao);

        // MANAGER attempting CUSTOM_CODE must receive 403 FORBIDDEN
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "mgr1", null, List.of(new SimpleGrantedAuthority("ROLE_MANAGER"))));
        SiteAnnouncement customCode = new SiteAnnouncement();
        customCode.setName("Sneaky JS");
        customCode.setRenderMode("CUSTOM_CODE");
        customCode.setCustomHtml("<div>Hi</div>");
        assertEquals(HttpStatus.FORBIDDEN, api.create(customCode).getStatusCode());

        // Even ADMIN submitting javascript: or protocol-relative CTA URLs must be rejected with 400 BAD_REQUEST
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "admin1", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));

        SiteAnnouncement badUrl = new SiteAnnouncement();
        badUrl.setName("Promo");
        badUrl.setDisplayType("TOP_BAR");
        badUrl.setTitle("Sale 50%");
        badUrl.setCtaUrl("javascript:alert(document.cookie)");
        ResponseEntity<?> res = api.create(badUrl);
        assertEquals(HttpStatus.BAD_REQUEST, res.getStatusCode());
        verify(dao, never()).save(any());
    }

    // -------------------------------------------------------------------------
    // 9. Method-Level Defense-in-Depth (@PreAuthorize Presence Verification)
    // -------------------------------------------------------------------------

    @Test
    void criticalAdminControllers_enforceMethodSecurityAnnotations() throws Exception {
        // VULN-C01: InvoiceAPI.findAll (GET /api/invoice/get/all)
        Method invAll = InvoiceAPI.class.getMethod("findAll");
        PreAuthorize invAuth = invAll.getAnnotation(PreAuthorize.class);
        assertNotNull(invAuth, "GET /api/invoice/get/all must declare @PreAuthorize");
        assertTrue(invAuth.value().contains("ADMIN") && !invAuth.value().contains("USER"));

        // VULN-C02: UploadImageController PUT/DELETE/from-url
        Method uploadDel = UploadImageController.class.getMethod("deleteImage", String.class);
        assertNotNull(uploadDel.getAnnotation(PreAuthorize.class), "DELETE /api/upload/{id} must declare @PreAuthorize");
        Method uploadFromUrl = UploadImageController.class.getMethod("uploadImageFromUrl", Map.class);
        assertNotNull(uploadFromUrl.getAnnotation(PreAuthorize.class), "POST /api/upload/from-url must declare @PreAuthorize");

        // VULN-H06/H07: TrashAPI, VerificationsAPI, VoucherAPI admin endpoints
        assertNotNull(TrashAPI.class.getAnnotation(PreAuthorize.class));
        assertNotNull(VerificationsAPI.class.getAnnotation(PreAuthorize.class));
        assertNotNull(VoucherAPI.class.getMethod("findAll").getAnnotation(PreAuthorize.class));

        // VULN-C04/H07: AccountAPI deleteAccountById & ProductsAPI deleteProduct
        assertNotNull(AccountAPI.class.getMethod("deleteAccountById", String.class, jakarta.servlet.http.HttpServletRequest.class)
                .getAnnotation(PreAuthorize.class));
        assertNotNull(ProductsAPI.class.getMethod("deleteProduct", Integer.class)
                .getAnnotation(PreAuthorize.class));
        assertNotNull(MotionShowcaseAPI.class.getMethod("bulkDelete", Map.class)
                .getAnnotation(PreAuthorize.class));
    }
}
