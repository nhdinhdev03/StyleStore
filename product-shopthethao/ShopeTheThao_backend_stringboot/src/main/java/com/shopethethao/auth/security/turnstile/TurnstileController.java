package com.shopethethao.auth.security.turnstile;

import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/security/turnstile")
public class TurnstileController {

    private final TurnstileService turnstileService;

    @Autowired
    public TurnstileController(TurnstileService turnstileService) {
        this.turnstileService = turnstileService;
    }

    @GetMapping("/config")
    public ResponseEntity<Map<String, Object>> getConfig() {
        Map<String, Object> body = new HashMap<>();
        body.put("enabled", turnstileService.isEnabled());
        body.put("siteKey", turnstileService.getSiteKey());
        body.put("action", TurnstileService.SITE_ENTRY_ACTION);
        body.put("ttlMinutes", turnstileService.getClearanceTtlMinutes());
        return ResponseEntity.ok(body);
    }

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> getStatus(
            @RequestHeader(value = "X-Human-Verification", required = false) String clearanceToken) {
        TurnstileService.ClearanceResult check = turnstileService.verifyClearanceToken(clearanceToken);
        Map<String, Object> body = new HashMap<>();
        body.put("enabled", turnstileService.isEnabled());
        body.put("verified", check.valid());
        body.put("expiresAt", check.expiresAt());
        return ResponseEntity.ok(body);
    }

    @PostMapping("/verify")
    public ResponseEntity<Map<String, Object>> verify(
            @RequestBody(required = false) Map<String, Object> payload,
            HttpServletRequest request) {
        String token = null;
        if (payload != null) {
            Object raw = payload.get("token");
            if (raw == null) {
                raw = payload.get("cf-turnstile-response");
            }
            if (raw instanceof String s) {
                token = s;
            }
        }

        String remoteIp = extractClientIp(request);
        TurnstileService.ClearanceResult result = turnstileService.verifySiteEntry(token, remoteIp);

        Map<String, Object> body = new HashMap<>();
        body.put("verified", result.valid());
        body.put("message", result.message());
        if (!result.valid()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(body);
        }

        body.put("clearanceToken", result.token());
        body.put("expiresAt", result.expiresAt());
        return ResponseEntity.ok(body);
    }

    private String extractClientIp(HttpServletRequest request) {
        if (request == null) {
            return "";
        }
        String cfIp = request.getHeader("CF-Connecting-IP");
        if (cfIp != null && !cfIp.isBlank()) {
            return cfIp.trim();
        }
        String xff = request.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) {
            return xff.split(",")[0].trim();
        }
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "";
    }
}
