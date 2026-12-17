export const AUTH_ACTION_KEYS = [
  "LOGIN",
  "LOGOUT",
  "SIGNUP",
  "LOGIN_FAILED",
  "RELOGIN",
  "CREATEACCOUNTFAILED",
];

export const ACTION_META = {
  // --- Auth / Login History ---
  LOGIN: { label: "Đăng nhập", color: "green", group: "auth" },
  LOGOUT: { label: "Đăng xuất", color: "orange", group: "auth" },
  SIGNUP: { label: "Đăng ký tài khoản", color: "cyan", group: "auth" },
  LOGIN_FAILED: { label: "Đăng nhập thất bại", color: "red", group: "auth" },
  RELOGIN: { label: "Đăng nhập lại", color: "geekblue", group: "auth" },
  CREATEACCOUNTFAILED: { label: "Đăng ký thất bại", color: "red", group: "auth" },

  // --- Account & Security ---
  CHANGE_PASSWORD: { label: "Đổi / tạo mật khẩu", color: "purple", group: "system" },
  RESET_PASSWORD: { label: "Đặt lại mật khẩu", color: "purple", group: "system" },
  UPDATE_PROFILE: { label: "Cập nhật hồ sơ cá nhân", color: "blue", group: "system" },
  CREATE_ACCOUNT: { label: "Tạo tài khoản khách hàng", color: "cyan", group: "system" },
  UPDATE_ACCOUNT: { label: "Cập nhật tài khoản", color: "blue", group: "system" },
  DELETE_ACCOUNT: { label: "Xóa tài khoản", color: "red", group: "system" },
  LOCK_ACCOUNT: { label: "Khóa tài khoản", color: "volcano", group: "system" },
  UNLOCK_ACCOUNT: { label: "Mở khóa tài khoản", color: "lime", group: "system" },

  CREATE_ACCOUNTSTAFF: { label: "Tạo tài khoản nhân viên", color: "cyan", group: "system" },
  UPDATE_ACCOUNTSTAFF: { label: "Cập nhật nhân viên", color: "blue", group: "system" },
  DELETE_ACCOUNTSTAFF: { label: "Xóa tài khoản nhân viên", color: "red", group: "system" },

  // --- Orders & Invoices ---
  CREATE_ORDER: { label: "Đặt đơn hàng mới", color: "green", group: "system" },
  UPDATE_ORDER_STATUS: { label: "Cập nhật trạng thái đơn", color: "blue", group: "system" },
  CANCEL_ORDER: { label: "Hủy đơn hàng", color: "volcano", group: "system" },

  // --- Catalog & Inventory ---
  CREATE_PRODUCT: { label: "Thêm sản phẩm", color: "green", group: "system" },
  UPDATE_PRODUCT: { label: "Cập nhật sản phẩm", color: "blue", group: "system" },
  DELETE_PRODUCT: { label: "Xóa sản phẩm", color: "red", group: "system" },

  CREATE_PRODUCTSIZE: { label: "Thêm biến thể / size", color: "green", group: "system" },
  UPDATE_PRODUCTSIZE: { label: "Cập nhật biến thể / kho", color: "blue", group: "system" },
  DELETE_PRODUCTSIZE: { label: "Xóa biến thể sản phẩm", color: "red", group: "system" },

  CREATE_BRAND: { label: "Thêm thương hiệu", color: "green", group: "system" },
  UPDATE_BRAND: { label: "Cập nhật thương hiệu", color: "blue", group: "system" },
  DELETE_BRAND: { label: "Xóa thương hiệu", color: "red", group: "system" },

  CREATE_SUPPLIER: { label: "Thêm nhà cung cấp", color: "green", group: "system" },
  UPDATE_SUPPLIER: { label: "Cập nhật nhà cung cấp", color: "blue", group: "system" },
  DELETE_SUPPLIER: { label: "Xóa nhà cung cấp", color: "red", group: "system" },

  CREATE_SIZE: { label: "Thêm kích cỡ", color: "green", group: "system" },
  UPDATE_SIZE: { label: "Cập nhật kích cỡ", color: "blue", group: "system" },
  DELETE_SIZE: { label: "Xóa kích cỡ", color: "red", group: "system" },

  CREATE_COLOR: { label: "Thêm màu sắc", color: "green", group: "system" },
  UPDATE_COLOR: { label: "Cập nhật màu sắc", color: "blue", group: "system" },
  DELETE_COLOR: { label: "Xóa màu sắc", color: "red", group: "system" },

  CREATE_ROLE: { label: "Thêm phân quyền", color: "purple", group: "system" },
  UPDATE_ROLE: { label: "Cập nhật phân quyền", color: "purple", group: "system" },
  DELETE_ROLE: { label: "Xóa phân quyền", color: "red", group: "system" },

  CREATE_STOCK_RECEIPT: { label: "Tạo phiếu nhập kho", color: "cyan", group: "system" },
  UPDATE_STOCK_RECEIPT: { label: "Cập nhật phiếu nhập kho", color: "blue", group: "system" },
  DELETE_STOCK_RECEIPT: { label: "Xóa phiếu nhập kho", color: "red", group: "system" },

  CREATE_CATEGORIE: { label: "Thêm danh mục", color: "green", group: "system" },
  UPDATE_CATEGORIE: { label: "Cập nhật danh mục", color: "blue", group: "system" },
  DELETE_CATEGORIE: { label: "Xóa danh mục", color: "red", group: "system" },

  CREATE_PRODUCTATTRIBUTES: { label: "Thêm thuộc tính SP", color: "green", group: "system" },
  UPDATE_PRODUCTATTRIBUTES: { label: "Cập nhật thuộc tính SP", color: "blue", group: "system" },
  DELETE_PRODUCTATTRIBUTES: { label: "Xóa thuộc tính SP", color: "red", group: "system" },

  CREATE_VOUCHER: { label: "Tạo mã giảm giá", color: "gold", group: "system" },
  UPDATE_VOUCHER: { label: "Cập nhật mã giảm giá", color: "gold", group: "system" },
  DELETE_VOUCHER: { label: "Xóa mã giảm giá", color: "red", group: "system" },

  // --- Engagement & Misc ---
  CREATE_COMMENT: { label: "Gửi bình luận", color: "geekblue", group: "system" },
  UPDATE_COMMENT: { label: "Cập nhật bình luận", color: "blue", group: "system" },
  DELETE_COMMENT: { label: "Xóa bình luận", color: "red", group: "system" },

  CREATE_ADDRESS: { label: "Thêm địa chỉ giao hàng", color: "cyan", group: "system" },
  UPDATE_ADDRESS: { label: "Cập nhật địa chỉ", color: "blue", group: "system" },
  DELETE_ADDRESS: { label: "Xóa địa chỉ giao hàng", color: "red", group: "system" },

  CREATE_FEEDBACK: { label: "Gửi góp ý", color: "cyan", group: "system" },
  REPLY_FEEDBACK: { label: "Phản hồi góp ý", color: "blue", group: "system" },

  UPLOAD_IMAGE: { label: "Tải lên hình ảnh", color: "default", group: "system" },
  DELETE_IMAGE: { label: "Xóa hình ảnh", color: "orange", group: "system" },

  RESTORE_DATA: { label: "Khôi phục dữ liệu", color: "green", group: "system" },
  PERMANENT_DELETE_DATA: { label: "Xóa vĩnh viễn", color: "red", group: "system" },

  ADMIN_ACTION: { label: "Thao tác quản trị", color: "purple", group: "system" },
  SYSTEM_ACTION: { label: "Thao tác hệ thống", color: "default", group: "system" },
};

export const isAuthActionType = (actionType) =>
  AUTH_ACTION_KEYS.includes(String(actionType || "").toUpperCase());

export const getActionMeta = (actionType) => {
  const key = String(actionType || "").toUpperCase();
  if (ACTION_META[key]) {
    return ACTION_META[key];
  }
  return {
    label: key ? key.replace(/_/g, " ") : "Hệ thống",
    color: "default",
    group: "system",
  };
};
