package com.shopethethao.modules.feedback;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.auth.otp.util.EmailUtil;
import com.shopethethao.auth.security.AuthRateLimitService;
import com.shopethethao.modules.feedback.model.FeedbackResponseRequest;

import jakarta.mail.MessagingException;
import jakarta.servlet.http.HttpServletRequest;

// Removed @CrossOrigin(origins = "*") so global strict WebSecurityConfig CORS allowlist applies
@RestController
@RequestMapping("/api/feedback")
public class FeedbackAPI {
    private static final Logger log = LoggerFactory.getLogger(FeedbackAPI.class);
    private static final int MAX_GET_ALL_LIMIT = 500;

    @Autowired
    private EmailUtil emailUtil;

    @Autowired
    private FeedbackDAO feedbackDAO;

    @Autowired(required = false)
    private AuthRateLimitService rateLimitService;

    @GetMapping("/get/all")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<List<FeedbackResponse>> findAll() {
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss");
        List<FeedbackResponse> responses = feedbackDAO
                .findAll(PageRequest.of(0, MAX_GET_ALL_LIMIT, Sort.by(Sort.Order.desc("id"))))
                .getContent().stream()
                .map(f -> {
                    FeedbackResponse resp = new FeedbackResponse();
                    resp.setId(f.getId());
                    resp.setEmail(f.getEmail());
                    resp.setMessage(f.getMessage());
                    resp.setCreatedAt(f.getCreatedAt() != null ? f.getCreatedAt().format(formatter) : "");
                    resp.setStatus(f.getStatus());
                    return resp;
                })
                .collect(Collectors.toList());
        return ResponseEntity.ok(responses);
    }

    @PostMapping("/submit")
    public ResponseEntity<?> submitFeedback(@RequestBody(required = false) Feedback feedbackModal,
            HttpServletRequest request) {
        if (rateLimitService != null && request != null
                && !rateLimitService.allowRequest("feedback-ip", request.getRemoteAddr(), 5, 10 * 60_000L)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(Map.of("message", "Bạn đã gửi quá nhiều góp ý trong thời gian ngắn. Vui lòng thử lại sau ít phút."));
        }
        try {
            String email = feedbackModal != null && feedbackModal.getEmail() != null
                    ? feedbackModal.getEmail().trim()
                    : "";
            if (email.isEmpty()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("message", "Email không được để trống."));
            }
            if (email.length() > 254 || !email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("message", "Địa chỉ email không đúng định dạng."));
            }

            String rawContent = feedbackModal.getMessage() != null ? feedbackModal.getMessage() : "";
            String content = rawContent.replace("\r\n", "\n").replaceAll("\\n{3,}", "\n\n").trim();
            if (content.length() < 5) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("message", "Nội dung góp ý phải có tối thiểu 5 ký tự."));
            }
            if (content.length() > 1500) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("message", "Nội dung góp ý quá dài (tối đa 1500 ký tự)."));
            }

            // VULN-H12 FIX: Construct brand-new entity (id=null) so anonymous callers can NEVER overwrite existing rows
            Feedback fresh = new Feedback();
            fresh.setId(null);
            fresh.setEmail(email);
            fresh.setMessage(content);
            fresh.setCreatedAt(LocalDateTime.now());
            fresh.setStatus(0);
            feedbackDAO.save(fresh);

            final String mailFrom = email;
            final String mailContent = content;
            CompletableFuture.runAsync(() -> {
                try {
                    emailUtil.sendFeedbackEmail(mailFrom, mailContent);
                } catch (MessagingException | RuntimeException mailEx) {
                    log.warn("Không thể gửi email thông báo góp ý cho {}: {}", mailFrom, mailEx.getMessage());
                }
            });

            Map<String, String> response = new HashMap<>();
            response.put("status", "success");
            response.put("message", "Cảm ơn bạn đã góp ý! Chúng tôi đã nhận được phản hồi của bạn.");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("Error submitting feedback", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Đã xảy ra lỗi khi gửi góp ý. Vui lòng thử lại sau."));
        }
    }

    @PutMapping("/update-status/{id}/{status}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<?> updateFeedbackStatus(@PathVariable Integer id, @PathVariable Integer status) {
        try {
            Feedback feedback = feedbackDAO.findById(id).orElse(null);
            if (feedback == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("message", "Không tìm thấy góp ý với ID: " + id));
            }
            if (status == null || status < 0 || status > 2) {
                return ResponseEntity.badRequest().body(Map.of("message", "Trạng thái không hợp lệ"));
            }

            feedback.setStatus(status);
            feedbackDAO.save(feedback);

            Map<String, String> response = new HashMap<>();
            response.put("status", "success");
            response.put("message", "Cập nhật trạng thái góp ý thành công");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("Error updating feedback status {}", id, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Không thể cập nhật trạng thái góp ý lúc này."));
        }
    }

    @PostMapping("/respond/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<?> respondToFeedback(@PathVariable Integer id,
            @RequestBody(required = false) FeedbackResponseRequest responseRequest) {
        try {
            String replyText = responseRequest != null && responseRequest.getResponse() != null
                    ? responseRequest.getResponse().trim()
                    : "";
            if (replyText.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Vui lòng nhập nội dung phản hồi."));
            }
            Feedback feedback = feedbackDAO.findById(id).orElse(null);
            if (feedback == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("message", "Không tìm thấy góp ý với ID: " + id));
            }

            emailUtil.sendFeedbackResponseEmail(
                    feedback.getEmail(),
                    feedback.getMessage(),
                    replyText);

            feedback.setStatus(2);
            feedbackDAO.save(feedback);

            Map<String, String> response = new HashMap<>();
            response.put("status", "success");
            response.put("message", "Đã gửi phản hồi thành công");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("Error responding to feedback {}", id, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Không thể gửi phản hồi lúc này."));
        }
    }
}
