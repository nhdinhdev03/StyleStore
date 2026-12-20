package com.shopethethao.modules.feedback;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;

import com.shopethethao.auth.otp.util.EmailUtil;
import com.shopethethao.modules.feedback.model.FeedbackResponseRequest;

import jakarta.mail.MessagingException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/feedback")
public class FeedbackAPI {
    private static final Logger log = LoggerFactory.getLogger(FeedbackAPI.class);

    @Autowired
    private EmailUtil emailUtil;
    
    @Autowired
    private FeedbackDAO feedbackDAO;
    
    @GetMapping("/get/all")
    public ResponseEntity<List<FeedbackResponse>> findAll() {
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss");
        List<FeedbackResponse> responses = feedbackDAO.findAll().stream()
            .map(f -> {
                FeedbackResponse resp = new FeedbackResponse();
                resp.setId(f.getId());
                resp.setEmail(f.getEmail());
                resp.setMessage(f.getMessage());
                resp.setCreatedAt(f.getCreatedAt().format(formatter));
                resp.setStatus(f.getStatus());
                return resp;
            })
            .collect(Collectors.toList());
        return ResponseEntity.ok(responses);
    }

    @PostMapping("/submit")
    public ResponseEntity<?> submitFeedback(@RequestBody Feedback feedbackModal) {
        try {
            String email = feedbackModal != null && feedbackModal.getEmail() != null
                    ? feedbackModal.getEmail().trim()
                    : "";
            if (email.isEmpty()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("message", "Email không được để trống."));
            }

            if (email.length() > 350) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("message", "Địa chỉ email không được vượt quá 350 ký tự."));
            }

            if (!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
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

            feedbackModal.setEmail(email);
            feedbackModal.setMessage(content);
            feedbackModal.setCreatedAt(LocalDateTime.now());
            feedbackModal.setStatus(0);

            feedbackDAO.save(feedbackModal);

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
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Đã xảy ra lỗi khi gửi góp ý. Vui lòng thử lại sau."));
        }
    }

    @PutMapping("/update-status/{id}/{status}")
    public ResponseEntity<?> updateFeedbackStatus(@PathVariable Integer id, @PathVariable Integer status) {
        try {
            Feedback feedback = feedbackDAO.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy góp ý với ID: " + id));
            
            if (status < 0 || status > 2) {
                return new ResponseEntity<>("Trạng thái không hợp lệ", HttpStatus.BAD_REQUEST);
            }
            
            feedback.setStatus(status);
            feedbackDAO.save(feedback);
            
            Map<String, String> response = new HashMap<>();
            response.put("status", "success");
            response.put("message", "Cập nhật trạng thái góp ý thành công");
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            return new ResponseEntity<>("Đã xảy ra lỗi: " + e.getMessage(), HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @PostMapping("/respond/{id}")
    public ResponseEntity<?> respondToFeedback(@PathVariable Integer id, @RequestBody FeedbackResponseRequest responseRequest) {
        try {
            Feedback feedback = feedbackDAO.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy góp ý với ID: " + id));
            
            // Send response email
            emailUtil.sendFeedbackResponseEmail(
                feedback.getEmail(), 
                feedback.getMessage(),
                responseRequest.getResponse()
            );
            
            // Update feedback status to "Đã xử lý"
            feedback.setStatus(2);
            feedbackDAO.save(feedback);
            
            Map<String, String> response = new HashMap<>();
            response.put("status", "success");
            response.put("message", "Đã gửi phản hồi thành công");
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            return new ResponseEntity<>("Đã xảy ra lỗi: " + e.getMessage(), HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}
