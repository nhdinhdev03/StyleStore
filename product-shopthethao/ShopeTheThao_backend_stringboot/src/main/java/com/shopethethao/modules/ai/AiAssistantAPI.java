package com.shopethethao.modules.ai;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/ai")
public class AiAssistantAPI {

    private static final int MAX_REQUESTS_PER_MINUTE = 25;
    private final AiShoppingService aiShoppingService;
    private final ConcurrentHashMap<String, RateWindow> rateWindows = new ConcurrentHashMap<>();

    public AiAssistantAPI(AiShoppingService aiShoppingService) {
        this.aiShoppingService = aiShoppingService;
    }

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> getStatus() {
        return ResponseEntity.ok(aiShoppingService.getStatusAndFacets());
    }

    @PostMapping("/chat")
    public ResponseEntity<?> chat(@RequestBody(required = false) AiChatRequest request, HttpServletRequest httpReq) {
        String ip = resolveClientIp(httpReq);
        if (!allowRequest(ip)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(Map.of("message", "Bạn gửi tin nhắn quá nhanh. Vui lòng thử lại sau ít giây."));
        }
        AiChatResponse response = aiShoppingService.chat(request != null ? request : new AiChatRequest());
        return ResponseEntity.ok(response);
    }

    private boolean allowRequest(String ip) {
        long now = System.currentTimeMillis();
        RateWindow win = rateWindows.compute(ip, (k, existing) -> {
            if (existing == null || now - existing.windowStart > 60_000L) {
                return new RateWindow(now, 1);
            }
            existing.count++;
            return existing;
        });
        return win.count <= MAX_REQUESTS_PER_MINUTE;
    }

    private String resolveClientIp(HttpServletRequest req) {
        String fwd = req.getHeader("X-Forwarded-For");
        if (fwd != null && !fwd.isBlank()) {
            return fwd.split(",")[0].trim();
        }
        return req.getRemoteAddr() != null ? req.getRemoteAddr() : "unknown";
    }

    private static class RateWindow {
        final long windowStart;
        int count;

        RateWindow(long windowStart, int count) {
            this.windowStart = windowStart;
            this.count = count;
        }
    }
}
