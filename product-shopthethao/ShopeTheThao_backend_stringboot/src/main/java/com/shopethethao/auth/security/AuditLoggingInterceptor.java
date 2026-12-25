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
                - Trang: %s
                - Thao tác: %s
                - API: %s %s
                - Kết quả: %s""",
                resolved.label,
                resolved.pageName,
                resolved.operation,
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

        if (lower.startsWith("/api/hero-slides")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_HERO_SLIDE, "Thêm slide banner trang chủ", "Slideshow Banner Trang chủ", "Thêm mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_HERO_SLIDE, "Xóa slide banner trang chủ", "Slideshow Banner Trang chủ", "Xóa");
                default -> new ResolvedAction(UserActionType.UPDATE_HERO_SLIDE, "Cập nhật slide banner trang chủ", "Slideshow Banner Trang chủ", "Chỉnh sửa");
            };
        }
        if (lower.startsWith("/api/announcements")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_ANNOUNCEMENT, "Tạo thông báo / dịp lễ mới", "Thông báo & Dịp lễ", "Thêm mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_ANNOUNCEMENT, "Xóa thông báo / dịp lễ", "Thông báo & Dịp lễ", "Xóa");
                default -> new ResolvedAction(UserActionType.UPDATE_ANNOUNCEMENT, "Cập nhật thông báo / dịp lễ", "Thông báo & Dịp lễ", "Chỉnh sửa");
            };
        }
        if (lower.startsWith("/api/motion-showcase")) {
            if ("DELETE".equals(method) || lower.contains("bulk-delete")) {
                return new ResolvedAction(UserActionType.DELETE_MOTION_SHOWCASE, "Gỡ sản phẩm khỏi Showcase 3D", "Showcase 3D Trang chủ", "Xóa");
            }
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_MOTION_SHOWCASE, "Ghim sản phẩm lên Showcase 3D", "Showcase 3D Trang chủ", "Thêm mới");
                default -> new ResolvedAction(UserActionType.UPDATE_MOTION_SHOWCASE, "Cập nhật Showcase 3D trang chủ", "Showcase 3D Trang chủ", "Chỉnh sửa");
            };
        }
        if (lower.startsWith("/api/trash")) {
            if ("DELETE".equals(method)) {
                return new ResolvedAction(UserActionType.PERMANENT_DELETE_DATA, "Xóa vĩnh viễn dữ liệu trong Thùng rác", "Thùng rác hệ thống", "Xóa vĩnh viễn");
            }
            return new ResolvedAction(UserActionType.RESTORE_DATA, "Khôi phục dữ liệu từ Thùng rác", "Thùng rác hệ thống", "Khôi phục");
        }
        if (lower.startsWith("/api/invoice")) {
            if ("POST".equals(method)) {
                return new ResolvedAction(UserActionType.CREATE_ORDER, "Đặt đơn hàng mới", "Đơn hàng", "Thêm mới");
            }
            return new ResolvedAction(UserActionType.UPDATE_ORDER_STATUS, "Cập nhật trạng thái đơn hàng", "Đơn hàng", "Chỉnh sửa");
        }
        if (lower.startsWith("/api/comment")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_COMMENT, "Gửi bình luận / đánh giá sản phẩm", "Bình luận & Đánh giá", "Thêm mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_COMMENT, "Xóa bình luận / đánh giá", "Bình luận & Đánh giá", "Xóa");
                default -> new ResolvedAction(UserActionType.UPDATE_COMMENT, "Cập nhật bình luận / đánh giá", "Bình luận & Đánh giá", "Chỉnh sửa");
            };
        }
        if (lower.startsWith("/api/vouchers")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_VOUCHER, "Tạo mã giảm giá mới", "Mã giảm giá (Voucher)", "Thêm mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_VOUCHER, "Xóa mã giảm giá", "Mã giảm giá (Voucher)", "Xóa");
                default -> new ResolvedAction(UserActionType.UPDATE_VOUCHER, "Cập nhật mã giảm giá", "Mã giảm giá (Voucher)", "Chỉnh sửa");
            };
        }
        if (lower.startsWith("/api/colors")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_COLOR, "Thêm màu sắc mới", "Màu sắc", "Thêm mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_COLOR, "Xóa màu sắc", "Màu sắc", "Xóa");
                default -> new ResolvedAction(UserActionType.UPDATE_COLOR, "Cập nhật màu sắc", "Màu sắc", "Chỉnh sửa");
            };
        }
        if (lower.startsWith("/api/productsizes") || lower.startsWith("/api/product-variants")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_PRODUCTSIZE, "Thêm biến thể / tồn kho sản phẩm", "Biến thể & Tồn kho", "Thêm mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_PRODUCTSIZE, "Xóa biến thể sản phẩm", "Biến thể & Tồn kho", "Xóa");
                default -> new ResolvedAction(UserActionType.UPDATE_PRODUCTSIZE, "Cập nhật biến thể / tồn kho sản phẩm", "Biến thể & Tồn kho", "Chỉnh sửa");
            };
        }
        if (lower.startsWith("/api/products") || lower.startsWith("/api/productimages")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_PRODUCT, "Thêm sản phẩm / hình ảnh", "Sản phẩm", "Thêm mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_PRODUCT, "Xóa sản phẩm / hình ảnh", "Sản phẩm", "Xóa");
                default -> new ResolvedAction(UserActionType.UPDATE_PRODUCT, "Cập nhật sản phẩm / hình ảnh", "Sản phẩm", "Chỉnh sửa");
            };
        }
        if (lower.startsWith("/api/categories")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_CATEGORIE, "Thêm danh mục sản phẩm", "Danh mục sản phẩm", "Thêm mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_CATEGORIE, "Xóa danh mục sản phẩm", "Danh mục sản phẩm", "Xóa");
                default -> new ResolvedAction(UserActionType.UPDATE_CATEGORIE, "Cập nhật danh mục sản phẩm", "Danh mục sản phẩm", "Chỉnh sửa");
            };
        }
        if (lower.startsWith("/api/brands")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_BRAND, "Thêm thương hiệu mới", "Thương hiệu", "Thêm mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_BRAND, "Xóa thương hiệu", "Thương hiệu", "Xóa");
                default -> new ResolvedAction(UserActionType.UPDATE_BRAND, "Cập nhật thương hiệu", "Thương hiệu", "Chỉnh sửa");
            };
        }
        if (lower.startsWith("/api/suppliers")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_SUPPLIER, "Thêm nhà cung cấp mới", "Nhà cung cấp", "Thêm mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_SUPPLIER, "Xóa nhà cung cấp", "Nhà cung cấp", "Xóa");
                default -> new ResolvedAction(UserActionType.UPDATE_SUPPLIER, "Cập nhật nhà cung cấp", "Nhà cung cấp", "Chỉnh sửa");
            };
        }
        if (lower.startsWith("/api/size")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_SIZE, "Thêm kích cỡ mới", "Kích cỡ", "Thêm mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_SIZE, "Xóa kích cỡ", "Kích cỡ", "Xóa");
                default -> new ResolvedAction(UserActionType.UPDATE_SIZE, "Cập nhật kích cỡ", "Kích cỡ", "Chỉnh sửa");
            };
        }
        if (lower.startsWith("/api/productattributes") || lower.startsWith("/api/productattributemappings")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_PRODUCTATTRIBUTES, "Thêm thuộc tính sản phẩm", "Thuộc tính sản phẩm", "Thêm mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_PRODUCTATTRIBUTES, "Xóa thuộc tính sản phẩm", "Thuộc tính sản phẩm", "Xóa");
                default -> new ResolvedAction(UserActionType.UPDATE_PRODUCTATTRIBUTES, "Cập nhật thuộc tính sản phẩm", "Thuộc tính sản phẩm", "Chỉnh sửa");
            };
        }
        if (lower.startsWith("/api/stockreceipts") || lower.startsWith("/api/receiptproduct")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_STOCK_RECEIPT, "Tạo phiếu nhập kho", "Phiếu nhập kho", "Thêm mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_STOCK_RECEIPT, "Xóa phiếu nhập kho", "Phiếu nhập kho", "Xóa");
                default -> new ResolvedAction(UserActionType.UPDATE_STOCK_RECEIPT, "Cập nhật phiếu nhập kho", "Phiếu nhập kho", "Chỉnh sửa");
            };
        }
        if (lower.startsWith("/api/account-addresses")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_ADDRESS, "Thêm địa chỉ giao hàng", "Địa chỉ giao hàng", "Thêm mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_ADDRESS, "Xóa địa chỉ giao hàng", "Địa chỉ giao hàng", "Xóa");
                default -> new ResolvedAction(UserActionType.UPDATE_ADDRESS, "Cập nhật địa chỉ giao hàng", "Địa chỉ giao hàng", "Chỉnh sửa");
            };
        }
        if (lower.equals("/api/accounts/me")) {
            return new ResolvedAction(UserActionType.UPDATE_PROFILE, "Cập nhật hồ sơ cá nhân", "Hồ sơ cá nhân", "Chỉnh sửa");
        }
        if (lower.startsWith("/api/accounts")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_ACCOUNT, "Tạo tài khoản khách hàng", "Quản lý khách hàng", "Thêm mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_ACCOUNT, "Xóa tài khoản khách hàng", "Quản lý khách hàng", "Xóa");
                default -> new ResolvedAction(UserActionType.UPDATE_ACCOUNT, "Cập nhật tài khoản khách hàng", "Quản lý khách hàng", "Chỉnh sửa");
            };
        }
        if (lower.startsWith("/api/accountstaff")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_ACCOUNTSTAFF, "Tạo tài khoản nhân viên", "Quản lý nhân viên", "Thêm mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_ACCOUNTSTAFF, "Xóa tài khoản nhân viên", "Quản lý nhân viên", "Xóa");
                default -> new ResolvedAction(UserActionType.UPDATE_ACCOUNTSTAFF, "Cập nhật tài khoản nhân viên", "Quản lý nhân viên", "Chỉnh sửa");
            };
        }
        if (lower.startsWith("/api/role") || lower.startsWith("/api/accountrole")) {
            return switch (method) {
                case "POST" -> new ResolvedAction(UserActionType.CREATE_ROLE, "Thêm / gán phân quyền", "Phân quyền hệ thống", "Thêm mới");
                case "DELETE" -> new ResolvedAction(UserActionType.DELETE_ROLE, "Xóa phân quyền", "Phân quyền hệ thống", "Xóa");
                default -> new ResolvedAction(UserActionType.UPDATE_ROLE, "Cập nhật phân quyền", "Phân quyền hệ thống", "Chỉnh sửa");
            };
        }
        if (lower.startsWith("/api/lockreasons")) {
            if ("DELETE".equals(method) || lower.contains("unlock")) {
                return new ResolvedAction(UserActionType.UNLOCK_ACCOUNT, "Mở khóa tài khoản", "Tài khoản bị khóa", "Mở khóa");
            }
            return new ResolvedAction(UserActionType.LOCK_ACCOUNT, "Khóa tài khoản", "Quản lý tài khoản", "Khóa");
        }
        if (lower.startsWith("/api/feedback")) {
            if (lower.contains("submit")) {
                return new ResolvedAction(UserActionType.CREATE_FEEDBACK, "Gửi góp ý khách hàng", "Góp ý khách hàng", "Thêm mới");
            }
            return new ResolvedAction(UserActionType.REPLY_FEEDBACK, "Phản hồi góp ý khách hàng", "Góp ý khách hàng", "Phản hồi");
        }
        if (lower.startsWith("/api/upload")) {
            if ("DELETE".equals(method)) {
                return new ResolvedAction(UserActionType.DELETE_IMAGE, "Xóa tệp hình ảnh", "Quản lý hình ảnh", "Xóa");
            }
            return new ResolvedAction(UserActionType.UPLOAD_IMAGE, "Tải lên tệp hình ảnh", "Quản lý hình ảnh", "Thêm mới");
        }

        return new ResolvedAction(UserActionType.SYSTEM_ACTION, "Thao tác hệ thống", "Hệ thống", method);
    }

    private String extractClientIp(HttpServletRequest request) {
        return request != null ? request.getRemoteAddr() : "unknown";
    }

    private record ResolvedAction(UserActionType actionType, String label, String pageName, String operation) {}
}
