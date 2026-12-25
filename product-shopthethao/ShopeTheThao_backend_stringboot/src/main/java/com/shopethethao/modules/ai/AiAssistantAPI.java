package com.shopethethao.modules.ai;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.auth.security.AuthRateLimitService;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/ai")
public class AiAssistantAPI {

    private static final int MAX_REQUESTS_PER_MINUTE = 20;
    private static final long WINDOW_MS = 60_000L;

    private final AiShoppingService aiShoppingService;
    private final AuthRateLimitService rateLimitService;

    @Autowired
    public AiAssistantAPI(AiShoppingService aiShoppingService, AuthRateLimitService rateLimitService) {
        this.aiShoppingService = aiShoppingService;
        this.rateLimitService = rateLimitService;
    }

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> getStatus() {
        return ResponseEntity.ok(aiShoppingService.getStatusAndFacets());
    }

    @PostMapping("/chat")
    public ResponseEntity<?> chat(@RequestBody(required = false) AiChatRequest request, HttpServletRequest httpReq) {
        // VULN-H15 FIX: Use real socket address (bounded map) instead of client-spoofable X-Forwarded-For
        String ip = (httpReq != null && httpReq.getRemoteAddr() != null) ? httpReq.getRemoteAddr() : "unknown";
        if (!rateLimitService.allowRequest("ai-chat", ip, MAX_REQUESTS_PER_MINUTE, WINDOW_MS)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(Map.of("message", "Bạn gửi tin nhắn quá nhanh. Vui lòng thử lại sau ít giây."));
        }
        AiChatResponse response = aiShoppingService.chat(request != null ? request : new AiChatRequest());
        return ResponseEntity.ok(response);
    }
}
