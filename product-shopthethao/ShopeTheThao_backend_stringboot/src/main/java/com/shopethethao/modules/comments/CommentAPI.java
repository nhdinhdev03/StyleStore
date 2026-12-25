package com.shopethethao.modules.comments;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.shopethethao.auth.payload.response.MessageResponse;
import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.account.AccountDAO;
import com.shopethethao.modules.products.Product;
import com.shopethethao.modules.products.ProductsDAO;
import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.service.CatalogCacheService;
import com.shopethethao.service.StorefrontCacheService;
import com.shopethethao.service.UserHistoryService;
import com.shopethethao.utils.AuditLogBuilder;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/comment")
public class CommentAPI {

    @Autowired
    private CommentDAO commentDAO;

    @Autowired
    private ProductsDAO productsDAO;

    @Autowired
    private AccountDAO accountDAO;

    @Autowired(required = false)
    private StorefrontCacheService storefrontCacheService;

    @Autowired(required = false)
    private CatalogCacheService catalogCacheService;

    @Autowired(required = false)
    private UserHistoryService userHistoryService;

    @Autowired(required = false)
    private HttpServletRequest httpRequest;

    private static final String AUDIT_PAGE = "Bình luận & Đánh giá";

    private void evictCommentCaches(Integer productId) {
        if (storefrontCacheService != null) {
            storefrontCacheService.evictComments(productId);
            storefrontCacheService.evictProductDetail(productId);
        }
        if (catalogCacheService != null) {
            catalogCacheService.evict();
        }
    }

    @GetMapping("/get/all")
    public ResponseEntity<List<Comment>> findAll() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        boolean canSeeHidden = auth != null && auth.isAuthenticated() && auth.getAuthorities() != null
                && auth.getAuthorities().stream().anyMatch(a ->
                        "ROLE_ADMIN".equals(a.getAuthority()) || "ROLE_MANAGER".equals(a.getAuthority()));
        List<Comment> comments = commentDAO.findByDeletedAtIsNull(Sort.by(Sort.Order.desc("id")));
        if (!canSeeHidden) {
            comments = comments.stream()
                    .filter(c -> !Boolean.TRUE.equals(c.getIsHidden()))
                    .toList();
        }
        return ResponseEntity.ok(comments);
    }

    @GetMapping("/product/{productId}")
    public ResponseEntity<?> findByProduct(
            @PathVariable Integer productId,
            @RequestHeader(value = HttpHeaders.ACCEPT_ENCODING, required = false) String acceptEncoding,
            @RequestHeader(value = HttpHeaders.IF_NONE_MATCH, required = false) String ifNoneMatch) {
        if (storefrontCacheService != null) {
            StorefrontCacheService.CachedHttpPayload payload = storefrontCacheService.getOrLoadJson(
                    StorefrontCacheService.PREFIX_PRODUCT_COMMENTS + productId,
                    30_000L,
                    () -> commentDAO.findByProduct_IdAndIsHiddenFalseAndDeletedAtIsNullOrderByIdDesc(productId));
            return StorefrontCacheService.buildResponse(payload, acceptEncoding, ifNoneMatch);
        }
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
                .filter(p -> p.getDeletedAt() == null && Boolean.TRUE.equals(p.getStatus()))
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
        evictCommentCaches(product.getId());
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.CREATE_COMMENT,
                "Gửi bình luận cho sản phẩm #" + product.getId() + ": " + product.getName(),
                AUDIT_PAGE,
                "Thêm mới",
                "SP #" + product.getId() + " — " + product.getName(),
                List.of(
                        AuditLogBuilder.kv("Đánh giá", rating != null ? rating + " sao" : "Không đánh giá"),
                        AuditLogBuilder.kv("Nội dung", content)),
                null);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PostMapping("/{parentId}/reply")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<?> replyToComment(
            @PathVariable Integer parentId,
            @RequestBody Map<String, Object> body) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Vui lòng đăng nhập."));
        }

        boolean canReply = auth.getAuthorities().stream().anyMatch(a -> {
            String role = a.getAuthority();
            return "ROLE_ADMIN".equals(role) || "ROLE_MANAGER".equals(role);
        });
        if (!canReply) {
            throw new AccessDeniedException("Chỉ Quản trị viên hoặc Quản lý mới có quyền phản hồi bình luận.");
        }

        String content = body != null && body.get("content") != null
                ? String.valueOf(body.get("content")).trim()
                : "";
        if (content.length() < 2 || content.length() > 2000) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Nội dung phản hồi phải từ 2 đến 2000 ký tự."));
        }

        Comment parent = commentDAO.findById(parentId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy bình luận gốc."));
        if (parent.getDeletedAt() != null) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Không thể phản hồi bình luận đã bị xóa."));
        }

        Integer rootParentId = parent.getParentId() != null ? parent.getParentId() : parent.getId();
        Account staffAccount = accountDAO.findById(auth.getName())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy tài khoản."));

        Comment reply = new Comment();
        reply.setParentId(rootParentId);
        reply.setProduct(parent.getProduct());
        reply.setAccount(staffAccount);
        reply.setContent(content);
        reply.setRating(null);
        reply.setLikeCount(0);
        reply.setIsHidden(false);
        reply.setCreatedAt(LocalDateTime.now());

        Comment saved = commentDAO.save(reply);
        evictCommentCaches(reply.getProduct() != null ? reply.getProduct().getId() : null);
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.UPDATE_COMMENT,
                "Phản hồi bình luận #" + rootParentId + " (SP #" + (reply.getProduct() != null ? reply.getProduct().getId() : "N/A") + ")",
                AUDIT_PAGE,
                "Phản hồi",
                "Bình luận #" + rootParentId,
                List.of(AuditLogBuilder.kv("Nội dung phản hồi", content)),
                null);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<?> updateCommentContent(
            @PathVariable Integer id,
            @RequestBody Map<String, Object> body) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Vui lòng đăng nhập."));
        }

        boolean canModerate = auth.getAuthorities().stream().anyMatch(a -> {
            String role = a.getAuthority();
            return "ROLE_ADMIN".equals(role) || "ROLE_MANAGER".equals(role);
        });
        if (!canModerate) {
            throw new AccessDeniedException("Bạn không có quyền chỉnh sửa nội dung phản hồi này.");
        }

        String content = body != null && body.get("content") != null
                ? String.valueOf(body.get("content")).trim()
                : "";
        if (content.length() < 2 || content.length() > 2000) {
            return ResponseEntity.badRequest()
                    .body(new MessageResponse("Nội dung phải từ 2 đến 2000 ký tự."));
        }

        Comment existing = commentDAO.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy bình luận."));
        String oldContent = existing.getContent();
        existing.setContent(content);
        Comment saved = commentDAO.save(existing);
        evictCommentCaches(saved.getProduct() != null ? saved.getProduct().getId() : null);
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.UPDATE_COMMENT,
                "Chỉnh sửa nội dung bình luận #" + id,
                AUDIT_PAGE,
                "Chỉnh sửa",
                "Bình luận #" + id,
                null,
                List.of(AuditLogBuilder.diff("Nội dung", oldContent, content)));
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/{id}/toggle-visibility")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<?> toggleVisibility(@PathVariable Integer id) {
        Comment comment = commentDAO.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy bình luận."));
        boolean wasHidden = Boolean.TRUE.equals(comment.getIsHidden());
        comment.setIsHidden(!wasHidden);
        Comment saved = commentDAO.save(comment);
        evictCommentCaches(saved.getProduct() != null ? saved.getProduct().getId() : null);
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.UPDATE_COMMENT,
                (wasHidden ? "Hiện" : "Ẩn") + " bình luận #" + id,
                AUDIT_PAGE,
                "Bật / Tắt hiển thị",
                "Bình luận #" + id + (saved.getProduct() != null ? " (SP #" + saved.getProduct().getId() + ")" : ""),
                null,
                List.of(AuditLogBuilder.diff("Hiển thị", wasHidden ? "Đang ẩn" : "Đang hiện", wasHidden ? "Đang hiện" : "Đang ẩn")));
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> deleteComment(@PathVariable Integer id) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new MessageResponse("Vui lòng đăng nhập."));
        }

        Comment comment = commentDAO.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy bình luận."));

        boolean canModerateComment = auth.getAuthorities().stream().anyMatch(a -> {
            String role = a.getAuthority();
            return "ROLE_ADMIN".equals(role) || "ROLE_MANAGER".equals(role);
        });
        boolean isOwner = comment.getAccount() != null && auth.getName().equals(comment.getAccount().getId());

        if (!canModerateComment && !isOwner) {
            throw new AccessDeniedException("Bạn không có quyền xóa bình luận này.");
        }

        comment.setPreviousStatus(String.valueOf(Boolean.TRUE.equals(comment.getIsHidden())));
        comment.setIsHidden(true);
        comment.setDeletedAt(java.time.LocalDateTime.now());
        comment.setDeletedBy(auth.getName());
        commentDAO.save(comment);
        evictCommentCaches(comment.getProduct() != null ? comment.getProduct().getId() : null);
        AuditLogBuilder.logSafely(
                userHistoryService,
                httpRequest,
                UserActionType.DELETE_COMMENT,
                "Xóa bình luận #" + id,
                AUDIT_PAGE,
                "Xóa vào Thùng rác",
                "Bình luận #" + id + (comment.getProduct() != null ? " (SP #" + comment.getProduct().getId() + ")" : ""),
                List.of(AuditLogBuilder.kv("Nội dung", comment.getContent())),
                null);
        boolean isStrictAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        return ResponseEntity.ok(new MessageResponse(isStrictAdmin
                ? "Đã chuyển bình luận vào Thùng rác (có thể khôi phục)."
                : "Đã xóa bình luận."));
    }
}
