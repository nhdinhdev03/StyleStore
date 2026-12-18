package com.shopethethao.auth.security;

import java.util.Locale;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import com.shopethethao.modules.userHistory.UserActionType;
import com.shopethethao.service.UserHistoryService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class AuditLoggingInterceptor implements HandlerInterceptor {

    private static final Set<String> MUTATING_METHODS = Set.of("POST", "PUT", "PATCH", "DELETE");

    @Autowired
    private UserHistoryService userHistoryService;

    @Override
    public void afterCompletion(
            HttpServletRequest request,
            HttpServletResponse response,
            Object handler,
            Exception ex) {
        if (request == null || response == null) {
            return;
        }
        String method = request.getMethod();
        if (method == null || !MUTATING_METHODS.contains(method.toUpperCase(Locale.ROOT))) {
            return;
        }
        if (Boolean.TRUE.equals(request.getAttribute(UserHistoryService.AUDIT_LOGGED_REQUEST_ATTR))) {
            return;
        }

        String path = request.getServletPath();
        if (path == null || !path.startsWith("/api/")) {
            return;
        }
        // Skip audit endpoints themselves and /api/auth/** (explicitly logged in AuthController)
        if (path.startsWith("/api/userhistory-sse/") || path.startsWith("/api/auth/")) {
            return;
        }

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            return;
        }

        String userId = auth.getName();
        int httpStatus = response.getStatus();
        boolean isSuccess = ex == null && httpStatus < 400;

        ResolvedAction resolved = resolveAction(method.toUpperCase(Locale.ROOT), path);
        String outcome = isSuccess
                ? "Thành công (HTTP " + httpStatus + ")"
                : "Thất bại (HTTP " + httpStatus + ")";
        String note = String.format("""
                %s
                Chi tiết:
                - API: %s %s
                - Kết quả: %s""",
                resolved.label,
                method.toUpperCase(Locale.ROOT),
                path,
                outcome);

        userHistoryService.logUserActionSafely(
                userId,
                resolved.actionType,
                note,
                extractClientIp(request),
                request.getHeader("User-Agent"),
                isSuccess ? 1 : 0);
    }

    private ResolvedAction resolveAction(String method, String path) {
        String lower = path.toLowerCase(Locale.ROOT);

        if (lower.startsWith("/api/invoice")) {
            if ("POST".equals(method)) {
                return new ResolvedAction(UserActionType.CREATE_ORDER, "Đặt đơn hàng mới");
            }
            return new ResolvedAction(UserActionType.UPDATE_ORDER_STATUS, "Cập nhật trạng thái đơn hàng");
        }
        if (lower.startsWith("/api/comment")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_COMMENT, "Gửi bình luận / đánh giá sản phẩm");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_COMMENT, "Xóa bình luận / đánh giá");
                default -> new ResolvedAction(UserActionType.UPDATE_COMMENT, "Cập nhật bình luận / đánh giá");
            };
        }
        if (lower.startsWith("/api/vouchers")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_VOUCHER, "Tạo mã giảm giá mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_VOUCHER, "Xóa mã giảm giá");
                default -> new ResolvedAction(UserActionType.UPDATE_VOUCHER, "Cập nhật mã giảm giá");
            };
        }
        if (lower.startsWith("/api/colors")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_COLOR, "Thêm màu sắc mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_COLOR, "Xóa màu sắc");
                default -> new ResolvedAction(UserActionType.UPDATE_COLOR, "Cập nhật màu sắc");
            };
        }
        if (lower.startsWith("/api/productsizes") || lower.startsWith("/api/product-variants")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_PRODUCTSIZE, "Thêm biến thể / tồn kho sản phẩm");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_PRODUCTSIZE, "Xóa biến thể sản phẩm");
                default -> new ResolvedAction(UserActionType.UPDATE_PRODUCTSIZE, "Cập nhật biến thể / tồn kho sản phẩm");
            };
        }
        if (lower.startsWith("/api/products") || lower.startsWith("/api/productimages")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_PRODUCT, "Thêm sản phẩm / hình ảnh");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_PRODUCT, "Xóa sản phẩm / hình ảnh");
                default -> new ResolvedAction(UserActionType.UPDATE_PRODUCT, "Cập nhật sản phẩm / hình ảnh");
            };
        }
        if (lower.startsWith("/api/categories")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_CATEGORIE, "Thêm danh mục sản phẩm");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_CATEGORIE, "Xóa danh mục sản phẩm");
                default -> new ResolvedAction(UserActionType.UPDATE_CATEGORIE, "Cập nhật danh mục sản phẩm");
            };
        }
        if (lower.startsWith("/api/brands")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_BRAND, "Thêm thương hiệu mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_BRAND, "Xóa thương hiệu");
                default -> new ResolvedAction(UserActionType.UPDATE_BRAND, "Cập nhật thương hiệu");
            };
        }
        if (lower.startsWith("/api/suppliers")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_SUPPLIER, "Thêm nhà cung cấp mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_SUPPLIER, "Xóa nhà cung cấp");
                default -> new ResolvedAction(UserActionType.UPDATE_SUPPLIER, "Cập nhật nhà cung cấp");
            };
        }
        if (lower.startsWith("/api/size")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_SIZE, "Thêm kích cỡ mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_SIZE, "Xóa kích cỡ");
                default -> new ResolvedAction(UserActionType.UPDATE_SIZE, "Cập nhật kích cỡ");
            };
        }
        if (lower.startsWith("/api/productattributes") || lower.startsWith("/api/productattributemappings")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_PRODUCTATTRIBUTES, "Thêm thuộc tính sản phẩm");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_PRODUCTATTRIBUTES, "Xóa thuộc tính sản phẩm");
                default -> new ResolvedAction(UserActionType.UPDATE_PRODUCTATTRIBUTES, "Cập nhật thuộc tính sản phẩm");
            };
        }
        if (lower.startsWith("/api/stockreceipts") || lower.startsWith("/api/receiptproduct")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_STOCK_RECEIPT, "Tạo phiếu nhập kho");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_STOCK_RECEIPT, "Xóa phiếu nhập kho");
                default -> new ResolvedAction(UserActionType.UPDATE_STOCK_RECEIPT, "Cập nhật phiếu nhập kho");
            };
        }
        if (lower.startsWith("/api/account-addresses")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_ADDRESS, "Thêm địa chỉ giao hàng");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_ADDRESS, "Xóa địa chỉ giao hàng");
                default -> new ResolvedAction(UserActionType.UPDATE_ADDRESS, "Cập nhật địa chỉ giao hàng");
            };
        }
        if (lower.equals("/api/accounts/me")) {
            return new ResolvedAction(UserActionType.UPDATE_PROFILE, "Cập nhật hồ sơ cá nhân");
        }
        if (lower.startsWith("/api/accounts")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_ACCOUNT, "Tạo tài khoản khách hàng");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_ACCOUNT, "Xóa tài khoản khách hàng");
                default -> new ResolvedAction(UserActionType.UPDATE_ACCOUNT, "Cập nhật tài khoản khách hàng");
            };
        }
        if (lower.startsWith("/api/accountstaff")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_ACCOUNTSTAFF, "Tạo tài khoản nhân viên");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_ACCOUNTSTAFF, "Xóa tài khoản nhân viên");
                default -> new ResolvedAction(UserActionType.UPDATE_ACCOUNTSTAFF, "Cập nhật tài khoản nhân viên");
            };
        }
        if (lower.startsWith("/api/role") || lower.startsWith("/api/accountrole")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_ROLE, "Thêm / gán phân quyền");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_ROLE, "Xóa phân quyền");
                default -> new ResolvedAction(UserActionType.UPDATE_ROLE, "Cập nhật phân quyền");
            };
        }
        if (lower.startsWith("/api/lockreasons")) {
            if ("DELETE".equals(method) || lower.contains("unlock")) {
                return new ResolvedAction(UserActionType.UNLOCK_ACCOUNT, "Mở khóa tài khoản");
            }
            return new ResolvedAction(UserActionType.LOCK_ACCOUNT, "Khóa tài khoản");
        }
        if (lower.startsWith("/api/feedback")) {
            if (lower.contains("submit")) {
                return new ResolvedAction(UserActionType.CREATE_FEEDBACK, "Gửi góp ý khách hàng");
            }
            return new ResolvedAction(UserActionType.REPLY_FEEDBACK, "Phản hồi góp ý khách hàng");
        }
        if (lower.startsWith("/api/upload")) {
            if ("DELETE".equals(method)) {
                return new ResolvedAction(UserActionType.DELETE_IMAGE, "Xóa tệp hình ảnh");
            }
            return new ResolvedAction(UserActionType.UPLOAD_IMAGE, "Tải lên tệp hình ảnh");
        }

        return new ResolvedAction(UserActionType.SYSTEM_ACTION, "Thao tác hệ thống");
    }

    private String extractClientIp(HttpServletRequest request) {
        String xff = request.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) {
            return xff.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    private record ResolvedAction(UserActionType actionType, String label) {}
}
