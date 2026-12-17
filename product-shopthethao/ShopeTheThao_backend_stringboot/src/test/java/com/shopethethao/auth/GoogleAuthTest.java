package com.shopethethao.auth;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;

import com.shopethethao.auth.otp.util.AccountLockedException;
import com.shopethethao.auth.otp.util.InvalidCredentialsException;
import com.shopethethao.auth.security.oauth2google.GoogleAuthService;
import com.shopethethao.auth.security.oauth2google.GoogleIdTokenVerifierService;
import com.shopethethao.auth.security.oauth2google.VerifiedGoogleUser;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.role.ERole;
import com.shopethethao.modules.role.Role;
import com.shopethethao.modules.role.RoleDAO;

@ExtendWith(MockitoExtension.class)
class GoogleAuthTest {

    private static final String TEST_CLIENT_ID = "1234567890-test.apps.googleusercontent.com";

    @Mock
    private AccountDAO accountDAO;

    @Mock
    private RoleDAO roleRepository;

    @InjectMocks
    private GoogleAuthService googleAuthService;

    private Jwt buildJwt(String iss, List<String> aud, String sub, String email, boolean emailVerified) {
        return new Jwt(
                "mock-token",
                Instant.now().minusSeconds(10),
                Instant.now().plusSeconds(3600),
                Map.of("alg", "RS256"),
                Map.of(
                        "iss", iss,
                        "aud", aud,
                        "sub", sub,
                        "email", email,
                        "email_verified", emailVerified,
                        "name", "Nguyen Van A",
                        "picture", "https://lh3.googleusercontent.com/avatar.jpg"));
    }

    @Test
    void verify_rejectsWhenNotConfigured() {
        GoogleIdTokenVerifierService unconfigured = new GoogleIdTokenVerifierService("placeholder");
        assertFalse(unconfigured.isConfigured());
        assertThrows(IllegalStateException.class, () -> unconfigured.verify("any-token"));
    }

    @Test
    void verify_rejectsUnverifiedEmail() {
        JwtDecoder decoder = token -> buildJwt(
                "https://accounts.google.com",
                List.of(TEST_CLIENT_ID),
                "google-sub-1",
                "unverified@gmail.com",
                false);
        GoogleIdTokenVerifierService verifier =
                new GoogleIdTokenVerifierService(TEST_CLIENT_ID, decoder);

        assertThrows(InvalidCredentialsException.class, () -> verifier.verify("fake-jwt"));
    }

    @Test
    void verify_acceptsValidGoogleJwt() {
        JwtDecoder decoder = token -> buildJwt(
                "https://accounts.google.com",
                List.of(TEST_CLIENT_ID),
                "google-sub-123",
                "User@Gmail.com",
                true);
        GoogleIdTokenVerifierService verifier =
                new GoogleIdTokenVerifierService(TEST_CLIENT_ID, decoder);

        VerifiedGoogleUser user = verifier.verify("valid-jwt");
        assertEquals("google-sub-123", user.googleId());
        assertEquals("user@gmail.com", user.email());
        assertEquals("Nguyen Van A", user.fullName());
        assertEquals("https://lh3.googleusercontent.com/avatar.jpg", user.avatarUrl());
        assertTrue(user.emailVerified());
    }

    @Test
    void authenticateOrRegister_createsNewGoogleUserWithNoPasswordAndNullPhone() {
        Role userRole = new Role();
        userRole.setId(1L);
        userRole.setName(ERole.USER);

        when(accountDAO.findByGoogleIdWithRoles("sub-new")).thenReturn(Optional.empty());
        when(accountDAO.findByEmailWithRoles("newuser@gmail.com")).thenReturn(Optional.empty());
        when(accountDAO.existsById("newuser")).thenReturn(false);
        when(roleRepository.findByName(ERole.USER)).thenReturn(Optional.of(userRole));
        when(accountDAO.saveAndFlush(any(Account.class))).thenAnswer(inv -> inv.getArgument(0));

        VerifiedGoogleUser verified = new VerifiedGoogleUser(
                "sub-new", "newuser@gmail.com", "New User", "https://pic.test/a.png", true);

        GoogleAuthService.GoogleAuthResult result = googleAuthService.authenticateOrRegister(verified);

        assertTrue(result.isNewUser());
        Account acc = result.account();
        assertEquals("newuser", acc.getId());
        assertEquals("sub-new", acc.getGoogleId());
        assertEquals("GOOGLE", acc.getAuthProvider());
        assertNull(acc.getPhone());
        assertFalse(acc.getHasPassword());
        assertTrue(acc.getVerified());
        assertEquals(1, acc.getStatus());
        assertNotNull(acc.getLastLogin());
    }

    @Test
    void authenticateOrRegister_linksExistingVerifiedEmailWithoutOverwritingAvatar() {
        Account existing = new Account();
        existing.setId("dinh01");
        existing.setEmail("existing@gmail.com");
        existing.setFullname("Custom Name");
        existing.setImage("custom-avatar.png");
        existing.setPassword("$2a$10$hashedPassword");
        existing.setStatus(1);
        existing.setVerified(true);
        existing.setAuthProvider("LOCAL");

        when(accountDAO.findByGoogleIdWithRoles("sub-link")).thenReturn(Optional.empty());
        when(accountDAO.findByEmailWithRoles("existing@gmail.com")).thenReturn(Optional.of(existing));
        when(accountDAO.save(any(Account.class))).thenAnswer(inv -> inv.getArgument(0));

        VerifiedGoogleUser verified = new VerifiedGoogleUser(
                "sub-link", "existing@gmail.com", "Google Name", "https://pic.test/google.png", true);

        GoogleAuthService.GoogleAuthResult result = googleAuthService.authenticateOrRegister(verified);

        assertFalse(result.isNewUser());
        assertEquals("sub-link", existing.getGoogleId());
        assertEquals("LOCAL_GOOGLE", existing.getAuthProvider());
        assertEquals("Custom Name", existing.getFullname());
        assertEquals("custom-avatar.png", existing.getImage());
        assertNotNull(existing.getLastLogin());
    }

    @Test
    void authenticateOrRegister_rejectsDifferentGoogleIdForSameEmail() {
        Account existing = new Account();
        existing.setId("u2");
        existing.setEmail("linked@gmail.com");
        existing.setGoogleId("sub-original");
        existing.setStatus(1);

        when(accountDAO.findByGoogleIdWithRoles("sub-other")).thenReturn(Optional.empty());
        when(accountDAO.findByEmailWithRoles("linked@gmail.com")).thenReturn(Optional.of(existing));

        VerifiedGoogleUser verified = new VerifiedGoogleUser(
                "sub-other", "linked@gmail.com", "Other", null, true);

        assertThrows(IllegalStateException.class,
                () -> googleAuthService.authenticateOrRegister(verified));
    }

    @Test
    void authenticateOrRegister_rejectsLockedAccount() {
        Account locked = new Account();
        locked.setId("u3");
        locked.setEmail("locked@gmail.com");
        locked.setGoogleId("sub-locked");
        locked.setStatus(0);

        when(accountDAO.findByGoogleIdWithRoles("sub-locked")).thenReturn(Optional.of(locked));

        VerifiedGoogleUser verified = new VerifiedGoogleUser(
                "sub-locked", "locked@gmail.com", "Locked", null, true);

        assertThrows(AccountLockedException.class,
                () -> googleAuthService.authenticateOrRegister(verified));
    }

    @Test
    void authenticateOrRegister_logsInExistingGoogleUserAndUpdatesLastLogin() {
        Role userRole = new Role();
        userRole.setId(1L);
        userRole.setName(ERole.USER);

        Account existing = new Account();
        existing.setId("guser");
        existing.setEmail("guser@gmail.com");
        existing.setGoogleId("sub-existing");
        existing.setFullname("Google User");
        existing.setStatus(1);
        existing.setVerified(true);
        existing.setAuthProvider("GOOGLE");
        existing.setRoles(Set.of(userRole));

        when(accountDAO.findByGoogleIdWithRoles("sub-existing")).thenReturn(Optional.of(existing));
        when(accountDAO.save(any(Account.class))).thenAnswer(inv -> inv.getArgument(0));

        VerifiedGoogleUser verified = new VerifiedGoogleUser(
                "sub-existing", "guser@gmail.com", "Google User", "https://pic.test/new.png", true);

        GoogleAuthService.GoogleAuthResult result = googleAuthService.authenticateOrRegister(verified);

        assertFalse(result.isNewUser());
        assertEquals("https://pic.test/new.png", existing.getImage());
        assertNotNull(existing.getLastLogin());
        verify(accountDAO).save(existing);
    }
}
