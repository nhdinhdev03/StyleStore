import { ADMIN_ROUTES } from "constants/routeConstants";

/**
 * 4 Core System Roles (aligned 1-to-1 with ProductShop.dbo.Roles):
 * 1. ADMIN   — Quản trị viên hệ thống (Full control)
 * 2. MANAGER — Quản lý vận hành (Operations, Catalog, Orders, Customers, Staff — no Roles/OTP/Trash)
 * 3. STAFF   — Nhân viên cửa hàng (Orders, Invoices, Create/Edit Products & Catalog, Stock Receipts, Read-only Comments)
 * 4. USER    — Tài khoản người dùng (Storefront only)
 */
export const ROLES = {
  ADMIN: "ADMIN",
  MANAGER: "MANAGER",
  STAFF: "STAFF",
  USER: "USER",
};

export const ALL_SYSTEM_ROLE_CODES = [
  ROLES.ADMIN,
  ROLES.MANAGER,
  ROLES.STAFF,
  ROLES.USER,
];

export const ADMIN_PORTAL_ROLES = [
  ROLES.ADMIN,
  ROLES.MANAGER,
  ROLES.STAFF,
];

export const ROLE_META = {
  ADMIN: {
    label: "Quản trị viên",
    color: "volcano",
    group: "admin",
    description: "Toàn quyền quản trị hệ thống, nhân sự, phân quyền, xác thực OTP và thùng rác.",
    scopes: [
      "Toàn bộ Bảng điều khiển & Biểu đồ doanh thu",
      "Toàn quyền Sản phẩm, Danh mục, Kho & Nhà cung cấp",
      "Quản lý Đơn hàng, In hóa đơn A4, Voucher & Thông báo Dịp lễ",
      "Quản lý Khách hàng, Nhân viên & Đổi vai trò",
      "Phân quyền, Xác thực OTP, Nhật ký đầy đủ & Thùng rác",
    ],
  },
  MANAGER: {
    label: "Quản lý vận hành",
    color: "orange",
    group: "admin",
    description: "Điều hành kinh doanh, biểu đồ doanh thu, kho hàng, đơn hàng, khách hàng và đội ngũ nhân viên.",
    scopes: [
      "Bảng điều khiển & Biểu đồ doanh thu",
      "Toàn quyền Sản phẩm, Danh mục, Kho & Phiếu nhập",
      "Quản lý Đơn hàng, In hóa đơn A4 & Thông báo Dịp lễ",
      "Quản lý Khách hàng, Nhân viên (thêm/sửa/khóa) & Tài khoản bị khóa",
      "Kiểm duyệt Bình luận & Lịch sử đăng nhập",
    ],
  },
  STAFF: {
    label: "Nhân viên cửa hàng",
    color: "blue",
    group: "admin",
    description: "Xử lý đơn hàng, in hóa đơn A4, thêm/cập nhật sản phẩm, danh mục, thuộc tính, thương hiệu, kích thước, nhà cung cấp và lập phiếu nhập kho (không được xóa dữ liệu hay truy cập hệ thống).",
    scopes: [
      "Bảng điều khiển (đơn hàng & cảnh báo tồn kho)",
      "Thêm & cập nhật Sản phẩm, Danh mục, Thương hiệu, Kích thước, Thuộc tính & Nhà cung cấp",
      "Quản lý Tồn kho theo size, Lập & In Phiếu nhập kho (không được xóa dữ liệu)",
      "Xử lý Đơn hàng, In Chi tiết hóa đơn A4 & Thông báo Dịp lễ",
      "Xem Bình luận & Lịch sử đăng nhập cá nhân",
    ],
  },
  USER: {
    label: "Người dùng",
    color: "default",
    group: "customer",
    description: "Tài khoản khách hàng mua sắm trực tuyến trên cửa hàng StyleStore (không truy cập trang quản trị).",
    scopes: [
      "Mua sắm, Giỏ hàng & Thanh toán",
      "Hồ sơ cá nhân & Sổ địa chỉ 34 Tỉnh/Thành",
      "Theo dõi & Lịch sử đơn hàng",
      "Danh sách yêu thích",
    ],
  },
};

/**
 * Exact Admin portal route allow-list per role.
 * Note: ADMIN_ROUTES.PORTAL ("/admin") is matched strictly by equality in canAccessAdminRoute
 * so it NEVER leaks access to child routes under "/admin/*".
 */
export const ROLE_ALLOWED_ADMIN_ROUTES = {
  [ROLES.ADMIN]: ["*"],
  [ROLES.MANAGER]: [
    ADMIN_ROUTES.PORTAL,
    ADMIN_ROUTES.ANALYTICS.CHARTS,
    ADMIN_ROUTES.CATALOG.PRODUCTS,
    ADMIN_ROUTES.CATALOG.CATEGORIES,
    ADMIN_ROUTES.CATALOG.ATTRIBUTES,
    ADMIN_ROUTES.CATALOG.PRODUCT_SIZES,
    ADMIN_ROUTES.INVENTORY.SIZES,
    ADMIN_ROUTES.INVENTORY.BRANDS,
    ADMIN_ROUTES.INVENTORY.SUPPLIERS,
    ADMIN_ROUTES.INVENTORY.STOCK_RECEIPTS,
    ADMIN_ROUTES.INVOICES.LIST,
    ADMIN_ROUTES.INVOICES.DETAILS,
    ADMIN_ROUTES.INVOICES.ANNOUNCEMENTS,
    ADMIN_ROUTES.INVOICES.HERO_SLIDES,
    ADMIN_ROUTES.INVOICES.MOTION_SHOWCASE,
    ADMIN_ROUTES.USERS.ACCOUNTS,
    ADMIN_ROUTES.USERS.STAFF,
    ADMIN_ROUTES.USERS.ACCOUNTSLOCK,
    ADMIN_ROUTES.USERS.COMMENTS,
    ADMIN_ROUTES.USERS.HISTORY,
  ],
  [ROLES.STAFF]: [
    ADMIN_ROUTES.PORTAL,
    ADMIN_ROUTES.CATALOG.PRODUCTS,
    ADMIN_ROUTES.CATALOG.CATEGORIES,
    ADMIN_ROUTES.CATALOG.ATTRIBUTES,
    ADMIN_ROUTES.CATALOG.PRODUCT_SIZES,
    ADMIN_ROUTES.INVENTORY.SIZES,
    ADMIN_ROUTES.INVENTORY.BRANDS,
    ADMIN_ROUTES.INVENTORY.SUPPLIERS,
    ADMIN_ROUTES.INVENTORY.STOCK_RECEIPTS,
    ADMIN_ROUTES.INVOICES.LIST,
    ADMIN_ROUTES.INVOICES.DETAILS,
    ADMIN_ROUTES.INVOICES.ANNOUNCEMENTS,
    ADMIN_ROUTES.INVOICES.HERO_SLIDES,
    ADMIN_ROUTES.INVOICES.MOTION_SHOWCASE,
    ADMIN_ROUTES.USERS.COMMENTS,
    ADMIN_ROUTES.USERS.HISTORY,
  ],
};

/**
 * Granular operational business actions per role.
 * Any action not explicitly listed is hidden from UI AND blocked at Backend Spring Security.
 */
export const ADMIN_ACTIONS = {
  PRODUCTS_CREATE: "products:create",
  PRODUCTS_EDIT: "products:edit",
  PRODUCTS_DELETE: "products:delete",
  CATALOG_META_WRITE: "catalog_meta:write",
  CATALOG_META_DELETE: "catalog_meta:delete",
  SUPPLIERS_WRITE: "suppliers:write",
  SUPPLIERS_DELETE: "suppliers:delete",
  STOCK_RECEIPTS_CREATE: "stock_receipts:create",
  STOCK_RECEIPTS_EDIT: "stock_receipts:edit",
  STOCK_RECEIPTS_DELETE: "stock_receipts:delete",
  ORDERS_UPDATE_STATUS: "orders:update_status",
  VOUCHERS_WRITE: "vouchers:write",
  VOUCHERS_DELETE: "vouchers:delete",
  ACCOUNTS_CREATE: "accounts:create",
  ACCOUNTS_EDIT: "accounts:edit",
  ACCOUNTS_LOCK: "accounts:lock",
  ACCOUNTS_DELETE: "accounts:delete",
  STAFF_CREATE: "staff:create",
  STAFF_EDIT: "staff:edit",
  STAFF_LOCK: "staff:lock",
  STAFF_DELETE: "staff:delete",
  STAFF_CHANGE_ROLE: "staff:change_role",
  COMMENTS_DELETE: "comments:delete",
};

export const ROLE_ALLOWED_ACTIONS = {
  [ROLES.ADMIN]: ["*"],
  [ROLES.MANAGER]: [
    ADMIN_ACTIONS.PRODUCTS_CREATE,
    ADMIN_ACTIONS.PRODUCTS_EDIT,
    ADMIN_ACTIONS.PRODUCTS_DELETE,
    ADMIN_ACTIONS.CATALOG_META_WRITE,
    ADMIN_ACTIONS.CATALOG_META_DELETE,
    ADMIN_ACTIONS.SUPPLIERS_WRITE,
    ADMIN_ACTIONS.SUPPLIERS_DELETE,
    ADMIN_ACTIONS.STOCK_RECEIPTS_CREATE,
    ADMIN_ACTIONS.STOCK_RECEIPTS_EDIT,
    ADMIN_ACTIONS.STOCK_RECEIPTS_DELETE,
    ADMIN_ACTIONS.ORDERS_UPDATE_STATUS,
    ADMIN_ACTIONS.ACCOUNTS_CREATE,
    ADMIN_ACTIONS.ACCOUNTS_EDIT,
    ADMIN_ACTIONS.ACCOUNTS_LOCK,
    ADMIN_ACTIONS.ACCOUNTS_DELETE,
    ADMIN_ACTIONS.STAFF_CREATE,
    ADMIN_ACTIONS.STAFF_EDIT,
    ADMIN_ACTIONS.STAFF_LOCK,
    ADMIN_ACTIONS.COMMENTS_DELETE,
  ],
  [ROLES.STAFF]: [
    ADMIN_ACTIONS.PRODUCTS_CREATE,
    ADMIN_ACTIONS.PRODUCTS_EDIT,
    ADMIN_ACTIONS.CATALOG_META_WRITE,
    ADMIN_ACTIONS.SUPPLIERS_WRITE,
    ADMIN_ACTIONS.STOCK_RECEIPTS_CREATE,
    ADMIN_ACTIONS.ORDERS_UPDATE_STATUS,
  ],
};

export const getRoleMeta = (roleName) => {
  const key = String(roleName || "").trim().replace(/^ROLE_/i, "").toUpperCase();
  return (
    ROLE_META[key] || {
      label: key || "Khác",
      color: "default",
      group: "customer",
      description: "",
      scopes: [],
    }
  );
};

export const ROLE_ROUTES = {
  [ROLES.ADMIN]: ADMIN_ROUTES.PORTAL,
  [ROLES.MANAGER]: ADMIN_ROUTES.PORTAL,
  [ROLES.STAFF]: ADMIN_ROUTES.PORTAL,
  [ROLES.USER]: "/",
};

export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: ["all", "access_admin"],
  [ROLES.MANAGER]: ["manage_orders", "manage_users", "manage_products", "view_reports", "access_admin"],
  [ROLES.STAFF]: ["process_orders", "manage_products", "view_products", "view_inventory", "access_admin"],
  [ROLES.USER]: ["view_products", "place_orders"],
};

export const ROLE_MESSAGES = {
  [ROLES.ADMIN]: "Chào mừng Quản trị viên!",
  [ROLES.MANAGER]: "Chào mừng Quản lý vận hành!",
  [ROLES.STAFF]: "Chào mừng Nhân viên cửa hàng!",
  [ROLES.USER]: "Đăng nhập thành công!",
};
