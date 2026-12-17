package com.shopethethao.modules.comments;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.auth.payload.response.MessageResponse;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.products.Product;
import com.shopethethao.modules.products.ProductsDAO;

@RestController
@RequestMapping("/api/comment")
public class CommentAPI {

    @Autowired
    private CommentDAO commentDAO;

    @Autowired
    private ProductsDAO productsDAO;

    @Autowired
    private AccountDAO accountDAO;

    @GetMapping("/get/all")
    public ResponseEntity<List<Comment>> findAll() {
        List<Comment> comments = commentDAO.findByDeletedAtIsNull(Sort.by(Sort.Order.desc("id")));
        return ResponseEntity.ok(comments);
    }

    @GetMapping("/product/{productId}")
    public ResponseEntity<List<Comment>> findByProduct(@PathVariable Integer productId) {
        return ResponseEntity.ok(commentDAO.findByProduct_IdAndIsHiddenFalseAndDeletedAtIsNullOrderByIdDesc(productId));
    }

    @PostMapping
    public ResponseEntity<?> createComment(@RequestBody Map<String, Object> body) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Vui lòng đăng nhập để bình luận."));
        }

        Object productIdObj = body.get("productId");
        Object contentObj = body.get("content");
        if (productIdObj == null) {
            return ResponseEntity.badRequest().body(new MessageResponse("Thiếu mã sản phẩm."));
        }
        String content = contentObj != null ? String.valueOf(contentObj).trim() : "";
        if (content.length() < 4 || content.length() > 2000) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Nội dung bình luận phải từ 4 đến 2000 ký tự."));
        }

        Integer productId;
        try {
            productId = Integer.valueOf(String.valueOf(productIdObj));
        } catch (NumberFormatException e) {
            return ResponseEntity.badRequest().body(new MessageResponse("Mã sản phẩm không hợp lệ."));
        }

        Integer rating = null;
        if (body.get("rating") != null) {
            try {
                int parsedRating = Integer.parseInt(String.valueOf(body.get("rating")));
                if (parsedRating >= 1 && parsedRating <= 5) {
                    rating = parsedRating;
                }
            } catch (NumberFormatException ignored) {
            }
        }

        Product product = productsDAO.findById(productId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy sản phẩm."));
        Account account = accountDAO.findById(auth.getName())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy tài khoản."));

        Comment comment = new Comment();
        comment.setAccount(account);
        comment.setProduct(product);
        comment.setContent(content);
        comment.setRating(rating);
        comment.setLikeCount(0);
        comment.setIsHidden(false);
        comment.setCreatedAt(LocalDateTime.now());

        Comment saved = commentDAO.save(comment);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}/toggle-visibility")
    public ResponseEntity<?> toggleVisibility(@PathVariable Integer id) {
        Comment comment = commentDAO.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy bình luận."));
        comment.setIsHidden(!Boolean.TRUE.equals(comment.getIsHidden()));
        return ResponseEntity.ok(commentDAO.save(comment));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteComment(@PathVariable Integer id) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Vui lòng đăng nhập."));
        }

        Comment comment = commentDAO.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy bình luận."));

        boolean isAdminOrStaff = auth.getAuthorities().stream().anyMatch(a -> {
            String role = a.getAuthority();
            return "ROLE_ADMIN".equals(role) || "ROLE_MANAGER".equals(role) || "ROLE_STAFF".equals(role);
        });
        boolean isOwner = comment.getAccount() != null && auth.getName().equals(comment.getAccount().getId());

        if (!isAdminOrStaff && !isOwner) {
            throw new AccessDeniedException("Bạn không có quyền xóa bình luận này.");
        }

        comment.setPreviousStatus(String.valueOf(Boolean.TRUE.equals(comment.getIsHidden())));
        comment.setIsHidden(true);
        comment.setDeletedAt(java.time.LocalDateTime.now());
        comment.setDeletedBy(auth.getName());
        commentDAO.save(comment);
        boolean isStrictAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        return ResponseEntity.ok(new MessageResponse(isStrictAdmin
                ? "Đã chuyển bình luận vào Thùng rác (có thể khôi phục)."
                : "Đã xóa bình luận."));
    }
}
