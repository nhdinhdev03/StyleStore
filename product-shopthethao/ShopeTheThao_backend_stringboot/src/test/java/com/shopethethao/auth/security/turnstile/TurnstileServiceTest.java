package com.shopethethao.auth.security.turnstile;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.ObjectMapper;

class TurnstileServiceTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void disabledWhenSecretMissing() {
        TurnstileService svc = new TurnstileService("0xSITE", "", "localhost", 30, objectMapper, body -> {
            fail("Should not call siteverify when disabled");
            return "";
        });
        assertFalse(svc.isEnabled());
        assertTrue(svc.verifySiteEntry(null, "127.0.0.1").valid());
    }

    @Test
    void acceptsValidSiteverifyAndIssuesVerifiableClearanceToken() {
        TurnstileService svc = new TurnstileService("0xSITE", "test-secret-key-123", "localhost,127.0.0.1", 30, objectMapper,
                body -> "{\"success\":true,\"action\":\"site_entry\",\"hostname\":\"localhost\"}");

        TurnstileService.ClearanceResult res = svc.verifySiteEntry("fresh-token-abc", "127.0.0.1");
        assertTrue(res.valid());
        assertNotNull(res.token());
        assertFalse(res.token().isBlank());
        assertTrue(res.expiresAt() > System.currentTimeMillis());

        assertTrue(svc.verifyClearanceToken(res.token()).valid());
        assertFalse(svc.verifyClearanceToken(res.token() + "tampered").valid());
    }

    @Test
    void rejectsWrongActionOrDisallowedHostname() {
        TurnstileService wrongAction = new TurnstileService("0xSITE", "sec", "localhost", 30, objectMapper,
                body -> "{\"success\":true,\"action\":\"login\",\"hostname\":\"localhost\"}");
        assertFalse(wrongAction.verifySiteEntry("tok", "127.0.0.1").valid());

        TurnstileService wrongHost = new TurnstileService("0xSITE", "sec", "localhost", 30, objectMapper,
                body -> "{\"success\":true,\"action\":\"site_entry\",\"hostname\":\"evil.example\"}");
        assertFalse(wrongHost.verifySiteEntry("tok", "127.0.0.1").valid());
    }

    @Test
    void failsClosedOnCloudflareFailureOrNetworkError() {
        TurnstileService rejected = new TurnstileService("0xSITE", "sec", "localhost", 30, objectMapper,
                body -> "{\"success\":false,\"error-codes\":[\"timeout-or-duplicate\"]}");
        assertFalse(rejected.verifySiteEntry("tok", "127.0.0.1").valid());

        TurnstileService networkDown = new TurnstileService("0xSITE", "sec", "localhost", 30, objectMapper,
                body -> { throw new RuntimeException("connection reset"); });
        assertFalse(networkDown.verifySiteEntry("tok", "127.0.0.1").valid());

        assertFalse(rejected.verifySiteEntry("", "127.0.0.1").valid());
        assertFalse(rejected.verifySiteEntry("a".repeat(2049), "127.0.0.1").valid());
    }
}
