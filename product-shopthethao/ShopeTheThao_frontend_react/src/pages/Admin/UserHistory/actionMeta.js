import { ADMIN_ROUTES } from "constants/routeConstants";

export const AUTH_ACTION_KEYS = [
  "LOGIN",
  "LOGOUT",
  "SIGNUP",
  "LOGIN_FAILED",
  "RELOGIN",
  "CREATEACCOUNTFAILED",
];

export const OPERATION_META = {
  CREATE: {
    code: "CREATE",
    label: "Thêm mới",
    shortLabel: "Thêm",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    tagColor: "green",
  },
  UPDATE: {
    code: "UPDATE",
    label: "Chỉnh sửa",
    shortLabel: "Sửa",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    tagColor: "blue",
  },
  DELETE: {
    code: "DELETE",
    label: "Xóa / Gỡ",
    shortLabel: "Xóa",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
    tagColor: "red",
  },
  RESTORE: {
    code: "RESTORE",
    label: "Khôi phục",
    shortLabel: "Khôi phục",
    badgeClass: "bg-teal-50 text-teal-700 border-teal-200",
    tagColor: "cyan",
  },
  SECURITY: {
    code: "SECURITY",
    label: "Bảo mật & Quyền",
    shortLabel: "Bảo mật",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    tagColor: "orange",
  },
  ORDER: {
    code: "ORDER",
    label: "Đơn hàng",
    shortLabel: "Đơn hàng",
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200",
    tagColor: "purple",
  },
  AUTH: {
    code: "AUTH",
    label: "Xác thực",
    shortLabel: "Đăng nhập",
    badgeClass: "bg-zinc-100 text-zinc-700 border-zinc-200",
    tagColor: "default",
  },
  SYSTEM: {
    code: "SYSTEM",
    label: "Hệ thống",
    shortLabel: "Khác",
    badgeClass: "bg-stone-100 text-stone-700 border-stone-200",
    tagColor: "default",
  },
};

export const OPERATION_FILTER_OPTIONS = [
  { value: "ALL", label: "Mọi thao tác" },
  { value: "CREATE", label: "Thêm mới" },
  { value: "UPDATE", label: "Chỉnh sửa" },
  { value: "DELETE", label: "Xóa / Gỡ" },
  { value: "RESTORE", label: "Khôi phục" },
  { value: "SECURITY", label: "Bảo mật & Quyền" },
  { value: "ORDER", label: "Đơn hàng" },
  { value: "AUTH", label: "Đăng nhập / Đăng ký" },
];

export const ACTION_META = {
  // --- Auth / Login History ---
  LOGIN: { label: "Đăng nhập", color: "green", group: "auth", op: "AUTH", modulePage: "Xác thực & Phiên", route: ADMIN_ROUTES.USERS.HISTORY },
  LOGOUT: { label: "Đăng xuất", color: "orange", group: "auth", op: "AUTH", modulePage: "Xác thực & Phiên", route: ADMIN_ROUTES.USERS.HISTORY },
  SIGNUP: { label: "Đăng ký tài khoản", color: "cyan", group: "auth", op: "CREATE", modulePage: "Xác thực & Phiên", route: ADMIN_ROUTES.USERS.ACCOUNTS },
  LOGIN_FAILED: { label: "Đăng nhập thất bại", color: "red", group: "auth", op: "SECURITY", modulePage: "Xác thực & Phiên", route: ADMIN_ROUTES.USERS.HISTORY },
  RELOGIN: { label: "Đăng nhập lại", color: "geekblue", group: "auth", op: "AUTH", modulePage: "Xác thực & Phiên", route: ADMIN_ROUTES.USERS.HISTORY },
  CREATEACCOUNTFAILED: { label: "Đăng ký thất bại", color: "red", group: "auth", op: "SECURITY", modulePage: "Xác thực & Phiên", route: ADMIN_ROUTES.USERS.HISTORY },

  // --- Account & Security ---
  CHANGE_PASSWORD: { label: "Đổi / tạo mật khẩu", color: "purple", group: "system", op: "SECURITY", modulePage: "Bảo mật tài khoản", route: ADMIN_ROUTES.USERS.ACCOUNTS },
  RESET_PASSWORD: { label: "Đặt lại mật khẩu", color: "purple", group: "system", op: "SECURITY", modulePage: "Bảo mật tài khoản", route: ADMIN_ROUTES.USERS.ACCOUNTS },
  UPDATE_PROFILE: { label: "Cập nhật hồ sơ cá nhân", color: "blue", group: "system", op: "UPDATE", modulePage: "Hồ sơ cá nhân", route: null },
  CREATE_ACCOUNT: { label: "Tạo tài khoản khách hàng", color: "cyan", group: "system", op: "CREATE", modulePage: "Quản lý khách hàng", route: ADMIN_ROUTES.USERS.ACCOUNTS },
  UPDATE_ACCOUNT: { label: "Cập nhật tài khoản", color: "blue", group: "system", op: "UPDATE", modulePage: "Quản lý khách hàng", route: ADMIN_ROUTES.USERS.ACCOUNTS },
  DELETE_ACCOUNT: { label: "Xóa tài khoản", color: "red", group: "system", op: "DELETE", modulePage: "Quản lý khách hàng", route: ADMIN_ROUTES.USERS.ACCOUNTS },
  LOCK_ACCOUNT: { label: "Khóa tài khoản", color: "volcano", group: "system", op: "SECURITY", modulePage: "Tài khoản bị khóa", route: ADMIN_ROUTES.USERS.ACCOUNTSLOCK },
  UNLOCK_ACCOUNT: { label: "Mở khóa tài khoản", color: "lime", group: "system", op: "SECURITY", modulePage: "Tài khoản bị khóa", route: ADMIN_ROUTES.USERS.ACCOUNTSLOCK },

  CREATE_ACCOUNTSTAFF: { label: "Tạo tài khoản nhân viên", color: "cyan", group: "system", op: "CREATE", modulePage: "Quản lý nhân viên", route: ADMIN_ROUTES.USERS.STAFF },
  UPDATE_ACCOUNTSTAFF: { label: "Cập nhật nhân viên", color: "blue", group: "system", op: "UPDATE", modulePage: "Quản lý nhân viên", route: ADMIN_ROUTES.USERS.STAFF },
  DELETE_ACCOUNTSTAFF: { label: "Xóa tài khoản nhân viên", color: "red", group: "system", op: "DELETE", modulePage: "Quản lý nhân viên", route: ADMIN_ROUTES.USERS.STAFF },

  // --- Orders & Invoices ---
  CREATE_ORDER: { label: "Đặt đơn hàng mới", color: "green", group: "system", op: "ORDER", modulePage: "Quản lý đơn hàng", route: ADMIN_ROUTES.INVOICES.LIST },
  UPDATE_ORDER_STATUS: { label: "Cập nhật trạng thái đơn", color: "blue", group: "system", op: "ORDER", modulePage: "Quản lý đơn hàng", route: ADMIN_ROUTES.INVOICES.LIST },
  CANCEL_ORDER: { label: "Hủy đơn hàng", color: "volcano", group: "system", op: "DELETE", modulePage: "Quản lý đơn hàng", route: ADMIN_ROUTES.INVOICES.LIST },

  // --- Catalog & Inventory ---
  CREATE_PRODUCT: { label: "Thêm sản phẩm", color: "green", group: "system", op: "CREATE", modulePage: "Sản phẩm", route: ADMIN_ROUTES.CATALOG.PRODUCTS },
  UPDATE_PRODUCT: { label: "Cập nhật sản phẩm", color: "blue", group: "system", op: "UPDATE", modulePage: "Sản phẩm", route: ADMIN_ROUTES.CATALOG.PRODUCTS },
  DELETE_PRODUCT: { label: "Xóa sản phẩm", color: "red", group: "system", op: "DELETE", modulePage: "Sản phẩm", route: ADMIN_ROUTES.CATALOG.PRODUCTS },

  CREATE_PRODUCTSIZE: { label: "Thêm biến thể / size", color: "green", group: "system", op: "CREATE", modulePage: "Biến thể & Tồn kho", route: ADMIN_ROUTES.CATALOG.PRODUCT_SIZES },
  UPDATE_PRODUCTSIZE: { label: "Cập nhật biến thể / kho", color: "blue", group: "system", op: "UPDATE", modulePage: "Biến thể & Tồn kho", route: ADMIN_ROUTES.CATALOG.PRODUCT_SIZES },
  DELETE_PRODUCTSIZE: { label: "Xóa biến thể sản phẩm", color: "red", group: "system", op: "DELETE", modulePage: "Biến thể & Tồn kho", route: ADMIN_ROUTES.CATALOG.PRODUCT_SIZES },

  CREATE_BRAND: { label: "Thêm thương hiệu", color: "green", group: "system", op: "CREATE", modulePage: "Thương hiệu", route: ADMIN_ROUTES.INVENTORY.BRANDS },
  UPDATE_BRAND: { label: "Cập nhật thương hiệu", color: "blue", group: "system", op: "UPDATE", modulePage: "Thương hiệu", route: ADMIN_ROUTES.INVENTORY.BRANDS },
  DELETE_BRAND: { label: "Xóa thương hiệu", color: "red", group: "system", op: "DELETE", modulePage: "Thương hiệu", route: ADMIN_ROUTES.INVENTORY.BRANDS },

  CREATE_SUPPLIER: { label: "Thêm nhà cung cấp", color: "green", group: "system", op: "CREATE", modulePage: "Nhà cung cấp", route: ADMIN_ROUTES.INVENTORY.SUPPLIERS },
  UPDATE_SUPPLIER: { label: "Cập nhật nhà cung cấp", color: "blue", group: "system", op: "UPDATE", modulePage: "Nhà cung cấp", route: ADMIN_ROUTES.INVENTORY.SUPPLIERS },
  DELETE_SUPPLIER: { label: "Xóa nhà cung cấp", color: "red", group: "system", op: "DELETE", modulePage: "Nhà cung cấp", route: ADMIN_ROUTES.INVENTORY.SUPPLIERS },

  CREATE_SIZE: { label: "Thêm kích cỡ", color: "green", group: "system", op: "CREATE", modulePage: "Kích cỡ", route: ADMIN_ROUTES.INVENTORY.SIZES },
  UPDATE_SIZE: { label: "Cập nhật kích cỡ", color: "blue", group: "system", op: "UPDATE", modulePage: "Kích cỡ", route: ADMIN_ROUTES.INVENTORY.SIZES },
  DELETE_SIZE: { label: "Xóa kích cỡ", color: "red", group: "system", op: "DELETE", modulePage: "Kích cỡ", route: ADMIN_ROUTES.INVENTORY.SIZES },

  CREATE_COLOR: { label: "Thêm màu sắc", color: "green", group: "system", op: "CREATE", modulePage: "Màu sắc", route: ADMIN_ROUTES.CATALOG.PRODUCTS },
  UPDATE_COLOR: { label: "Cập nhật màu sắc", color: "blue", group: "system", op: "UPDATE", modulePage: "Màu sắc", route: ADMIN_ROUTES.CATALOG.PRODUCTS },
  DELETE_COLOR: { label: "Xóa màu sắc", color: "red", group: "system", op: "DELETE", modulePage: "Màu sắc", route: ADMIN_ROUTES.CATALOG.PRODUCTS },

  CREATE_ROLE: { label: "Thêm phân quyền", color: "purple", group: "system", op: "CREATE", modulePage: "Phân quyền hệ thống", route: ADMIN_ROUTES.USERS.ROLES },
  UPDATE_ROLE: { label: "Cập nhật phân quyền", color: "purple", group: "system", op: "SECURITY", modulePage: "Phân quyền hệ thống", route: ADMIN_ROUTES.USERS.ROLES },
  DELETE_ROLE: { label: "Xóa phân quyền", color: "red", group: "system", op: "DELETE", modulePage: "Phân quyền hệ thống", route: ADMIN_ROUTES.USERS.ROLES },

  CREATE_STOCK_RECEIPT: { label: "Tạo phiếu nhập kho", color: "cyan", group: "system", op: "CREATE", modulePage: "Phiếu nhập kho", route: ADMIN_ROUTES.INVENTORY.STOCK_RECEIPTS },
  UPDATE_STOCK_RECEIPT: { label: "Cập nhật phiếu nhập kho", color: "blue", group: "system", op: "UPDATE", modulePage: "Phiếu nhập kho", route: ADMIN_ROUTES.INVENTORY.STOCK_RECEIPTS },
  DELETE_STOCK_RECEIPT: { label: "Xóa phiếu nhập kho", color: "red", group: "system", op: "DELETE", modulePage: "Phiếu nhập kho", route: ADMIN_ROUTES.INVENTORY.STOCK_RECEIPTS },

  CREATE_CATEGORIE: { label: "Thêm danh mục", color: "green", group: "system", op: "CREATE", modulePage: "Danh mục sản phẩm", route: ADMIN_ROUTES.CATALOG.CATEGORIES },
  UPDATE_CATEGORIE: { label: "Cập nhật danh mục", color: "blue", group: "system", op: "UPDATE", modulePage: "Danh mục sản phẩm", route: ADMIN_ROUTES.CATALOG.CATEGORIES },
  DELETE_CATEGORIE: { label: "Xóa danh mục", color: "red", group: "system", op: "DELETE", modulePage: "Danh mục sản phẩm", route: ADMIN_ROUTES.CATALOG.CATEGORIES },

  CREATE_PRODUCTATTRIBUTES: { label: "Thêm thuộc tính SP", color: "green", group: "system", op: "CREATE", modulePage: "Thuộc tính sản phẩm", route: ADMIN_ROUTES.CATALOG.ATTRIBUTES },
  UPDATE_PRODUCTATTRIBUTES: { label: "Cập nhật thuộc tính SP", color: "blue", group: "system", op: "UPDATE", modulePage: "Thuộc tính sản phẩm", route: ADMIN_ROUTES.CATALOG.ATTRIBUTES },
  DELETE_PRODUCTATTRIBUTES: { label: "Xóa thuộc tính SP", color: "red", group: "system", op: "DELETE", modulePage: "Thuộc tính sản phẩm", route: ADMIN_ROUTES.CATALOG.ATTRIBUTES },

  CREATE_VOUCHER: { label: "Tạo mã giảm giá", color: "gold", group: "system", op: "CREATE", modulePage: "Mã giảm giá (Voucher)", route: ADMIN_ROUTES.INVOICES.VOUCHERS },
  UPDATE_VOUCHER: { label: "Cập nhật mã giảm giá", color: "gold", group: "system", op: "UPDATE", modulePage: "Mã giảm giá (Voucher)", route: ADMIN_ROUTES.INVOICES.VOUCHERS },
  DELETE_VOUCHER: { label: "Xóa mã giảm giá", color: "red", group: "system", op: "DELETE", modulePage: "Mã giảm giá (Voucher)", route: ADMIN_ROUTES.INVOICES.VOUCHERS },

  // --- Storefront Content Management ---
  CREATE_HERO_SLIDE: { label: "Thêm slide banner", color: "green", group: "system", op: "CREATE", modulePage: "Slideshow Banner Trang chủ", route: ADMIN_ROUTES.INVOICES.HERO_SLIDES },
  UPDATE_HERO_SLIDE: { label: "Cập nhật slide banner", color: "blue", group: "system", op: "UPDATE", modulePage: "Slideshow Banner Trang chủ", route: ADMIN_ROUTES.INVOICES.HERO_SLIDES },
  DELETE_HERO_SLIDE: { label: "Xóa slide banner", color: "red", group: "system", op: "DELETE", modulePage: "Slideshow Banner Trang chủ", route: ADMIN_ROUTES.INVOICES.HERO_SLIDES },

  CREATE_ANNOUNCEMENT: { label: "Tạo thông báo / dịp lễ", color: "green", group: "system", op: "CREATE", modulePage: "Thông báo & Dịp lễ", route: ADMIN_ROUTES.INVOICES.ANNOUNCEMENTS },
  UPDATE_ANNOUNCEMENT: { label: "Cập nhật thông báo / dịp lễ", color: "blue", group: "system", op: "UPDATE", modulePage: "Thông báo & Dịp lễ", route: ADMIN_ROUTES.INVOICES.ANNOUNCEMENTS },
  DELETE_ANNOUNCEMENT: { label: "Xóa thông báo / dịp lễ", color: "red", group: "system", op: "DELETE", modulePage: "Thông báo & Dịp lễ", route: ADMIN_ROUTES.INVOICES.ANNOUNCEMENTS },

  CREATE_MOTION_SHOWCASE: { label: "Ghim SP Showcase 3D", color: "green", group: "system", op: "CREATE", modulePage: "Showcase 3D Trang chủ", route: ADMIN_ROUTES.INVOICES.MOTION_SHOWCASE },
  UPDATE_MOTION_SHOWCASE: { label: "Cập nhật Showcase 3D", color: "blue", group: "system", op: "UPDATE", modulePage: "Showcase 3D Trang chủ", route: ADMIN_ROUTES.INVOICES.MOTION_SHOWCASE },
  DELETE_MOTION_SHOWCASE: { label: "Gỡ SP khỏi Showcase 3D", color: "red", group: "system", op: "DELETE", modulePage: "Showcase 3D Trang chủ", route: ADMIN_ROUTES.INVOICES.MOTION_SHOWCASE },

  // --- Customer Engagement & Misc ---
  CREATE_COMMENT: { label: "Gửi bình luận", color: "geekblue", group: "system", op: "CREATE", modulePage: "Bình luận & Đánh giá", route: ADMIN_ROUTES.USERS.COMMENTS },
  UPDATE_COMMENT: { label: "Cập nhật bình luận", color: "blue", group: "system", op: "UPDATE", modulePage: "Bình luận & Đánh giá", route: ADMIN_ROUTES.USERS.COMMENTS },
  DELETE_COMMENT: { label: "Xóa bình luận", color: "red", group: "system", op: "DELETE", modulePage: "Bình luận & Đánh giá", route: ADMIN_ROUTES.USERS.COMMENTS },

  CREATE_ADDRESS: { label: "Thêm địa chỉ giao hàng", color: "cyan", group: "system", op: "CREATE", modulePage: "Địa chỉ giao hàng", route: null },
  UPDATE_ADDRESS: { label: "Cập nhật địa chỉ", color: "blue", group: "system", op: "UPDATE", modulePage: "Địa chỉ giao hàng", route: null },
  DELETE_ADDRESS: { label: "Xóa địa chỉ giao hàng", color: "red", group: "system", op: "DELETE", modulePage: "Địa chỉ giao hàng", route: null },

  CREATE_FEEDBACK: { label: "Gửi góp ý", color: "cyan", group: "system", op: "CREATE", modulePage: "Góp ý khách hàng", route: null },
  REPLY_FEEDBACK: { label: "Phản hồi góp ý", color: "blue", group: "system", op: "UPDATE", modulePage: "Góp ý khách hàng", route: null },

  UPLOAD_IMAGE: { label: "Tải lên hình ảnh", color: "default", group: "system", op: "CREATE", modulePage: "Quản lý hình ảnh", route: null },
  DELETE_IMAGE: { label: "Xóa hình ảnh", color: "orange", group: "system", op: "DELETE", modulePage: "Quản lý hình ảnh", route: null },

  RESTORE_DATA: { label: "Khôi phục dữ liệu", color: "green", group: "system", op: "RESTORE", modulePage: "Thùng rác hệ thống", route: ADMIN_ROUTES.USERS.TRASH },
  PERMANENT_DELETE_DATA: { label: "Xóa vĩnh viễn", color: "red", group: "system", op: "DELETE", modulePage: "Thùng rác hệ thống", route: ADMIN_ROUTES.USERS.TRASH },

  ADMIN_ACTION: { label: "Thao tác quản trị", color: "purple", group: "system", op: "SYSTEM", modulePage: "Quản trị hệ thống", route: null },
  SYSTEM_ACTION: { label: "Thao tác hệ thống", color: "default", group: "system", op: "SYSTEM", modulePage: "Hệ thống", route: null },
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
    op: "SYSTEM",
    modulePage: "Hệ thống",
    route: null,
  };
};

export const getOperationMeta = (opCode) =>
  OPERATION_META[String(opCode || "SYSTEM").toUpperCase()] || OPERATION_META.SYSTEM;
