package com.shopethethao.modules.userHistory;

import java.util.List;

public enum UserActionType {
    // --- Auth / Login History (visible to Admin and other back-office roles) ---
    LOGIN, // Đăng nhập
    SIGNUP, // Đăng ký
    LOGOUT, // Đăng xuất
    LOGIN_FAILED, // Đăng nhập thất bại
    RELOGIN, // Đăng nhập lại sau khi đăng xuất
    CREATEACCOUNTFAILED, // Tạo tài khoản thất bại

    // --- Account & Security Operations (Admin-only detailed log) ---
    CHANGE_PASSWORD, // Đổi / tạo mật khẩu
    RESET_PASSWORD, // Đặt lại mật khẩu
    UPDATE_PROFILE, // Cập nhật hồ sơ cá nhân
    CREATE_ACCOUNT, // Tạo tài khoản mới
    UPDATE_ACCOUNT, // Cập nhật tài khoản
    DELETE_ACCOUNT, // Xóa tài khoản
    LOCK_ACCOUNT, // Khóa tài khoản
    UNLOCK_ACCOUNT, // Mở khóa tài khoản

    CREATE_ACCOUNTSTAFF, // Tạo tài khoản nhân viên
    UPDATE_ACCOUNTSTAFF, // Cập nhật tài khoản nhân viên
    DELETE_ACCOUNTSTAFF, // Xóa tài khoản nhân viên

    // --- Order & Invoice Operations ---
    CREATE_ORDER, // Đặt đơn hàng mới
    UPDATE_ORDER_STATUS, // Cập nhật trạng thái đơn hàng
    CANCEL_ORDER, // Hủy đơn hàng
    PAYMENT_CONFIRMED, // Xác nhận thanh toán trực tuyến
    PAYMENT_RECONCILED, // Đối soát thanh toán
    PAYMENT_REFUNDED, // Hoàn tiền thanh toán

    // --- Catalog & Inventory Operations ---
    CREATE_PRODUCT, // Thêm sản phẩm mới
    UPDATE_PRODUCT, // Cập nhật sản phẩm
    DELETE_PRODUCT, // Xóa sản phẩm

    CREATE_PRODUCTSIZE, // Thêm biến thể / kích cỡ sản phẩm
    UPDATE_PRODUCTSIZE, // Cập nhật biến thể / tồn kho sản phẩm
    DELETE_PRODUCTSIZE, // Xóa biến thể sản phẩm

    CREATE_BRAND, // Thêm thương hiệu mới
    UPDATE_BRAND, // Cập nhật thương hiệu
    DELETE_BRAND, // Xóa thương hiệu

    CREATE_SUPPLIER, // Thêm nhà cung cấp mới
    UPDATE_SUPPLIER, // Cập nhật nhà cung cấp
    DELETE_SUPPLIER, // Xóa nhà cung cấp

    CREATE_SIZE, // Thêm kích cỡ mới
    UPDATE_SIZE, // Cập nhật kích cỡ
    DELETE_SIZE, // Xóa kích cỡ

    CREATE_COLOR, // Thêm màu sắc mới
    UPDATE_COLOR, // Cập nhật màu sắc
    DELETE_COLOR, // Xóa màu sắc

    CREATE_ROLE, // Thêm vai trò mới
    UPDATE_ROLE, // Cập nhật vai trò
    DELETE_ROLE, // Xóa vai trò

    CREATE_STOCK_RECEIPT, // Tạo phiếu nhập kho
    UPDATE_STOCK_RECEIPT, // Cập nhật phiếu nhập kho
    DELETE_STOCK_RECEIPT, // Xóa phiếu nhập kho

    CREATE_CATEGORIE, // Tạo danh mục
    UPDATE_CATEGORIE, // Cập nhật danh mục
    DELETE_CATEGORIE, // Xóa danh mục

    CREATE_PRODUCTATTRIBUTES, // Tạo thuộc tính sản phẩm
    UPDATE_PRODUCTATTRIBUTES, // Cập nhật thuộc tính sản phẩm
    DELETE_PRODUCTATTRIBUTES, // Xóa thuộc tính sản phẩm

    CREATE_VOUCHER, // Tạo mã giảm giá
    UPDATE_VOUCHER, // Cập nhật mã giảm giá
    DELETE_VOUCHER, // Xóa mã giảm giá

    CREATE_HERO_SLIDE, // Thêm slide banner trang chủ
    UPDATE_HERO_SLIDE, // Cập nhật slide banner trang chủ
    DELETE_HERO_SLIDE, // Xóa slide banner trang chủ

    CREATE_ANNOUNCEMENT, // Thêm thông báo / dịp lễ
    UPDATE_ANNOUNCEMENT, // Cập nhật thông báo / dịp lễ
    DELETE_ANNOUNCEMENT, // Xóa thông báo / dịp lễ

    CREATE_MOTION_SHOWCASE, // Ghim sản phẩm Showcase 3D
    UPDATE_MOTION_SHOWCASE, // Cập nhật Showcase 3D
    DELETE_MOTION_SHOWCASE, // Gỡ sản phẩm khỏi Showcase 3D

    // --- Customer Engagement & Misc ---
    CREATE_COMMENT, // Gửi bình luận / đánh giá
    UPDATE_COMMENT, // Cập nhật bình luận
    DELETE_COMMENT, // Xóa bình luận

    CREATE_ADDRESS, // Thêm địa chỉ giao hàng
    UPDATE_ADDRESS, // Cập nhật địa chỉ giao hàng
    DELETE_ADDRESS, // Xóa địa chỉ giao hàng

    CREATE_FEEDBACK, // Gửi góp ý
    REPLY_FEEDBACK, // Phản hồi góp ý

    UPLOAD_IMAGE, // Tải ảnh lên
    DELETE_IMAGE, // Xóa ảnh

    RESTORE_DATA, // Khôi phục dữ liệu từ thùng rác
    PERMANENT_DELETE_DATA, // Xóa vĩnh viễn dữ liệu

    ADMIN_ACTION, // Thao tác quản trị khác
    SYSTEM_ACTION; // Thao tác hệ thống khác

    public static final List<UserActionType> AUTH_ACTION_TYPES = List.of(
            LOGIN,
            SIGNUP,
            LOGOUT,
            LOGIN_FAILED,
            RELOGIN,
            CREATEACCOUNTFAILED
    );

    public boolean isAuthAction() {
        return AUTH_ACTION_TYPES.contains(this);
    }

    public boolean isAdminAction() {
        return !isAuthAction();
    }
}
