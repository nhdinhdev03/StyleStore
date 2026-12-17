import { ADMIN_ROUTES } from "constants/routeConstants";

export const ROLES = {
  ADMIN: 'ADMIN',
  MANAGER: 'MANAGER',
  SUPPLIER: 'SUPPLIER',
  STAFF: 'STAFF',
  SELLER: 'SELLER',
  SUPPORT: 'SUPPORT',
  MARKETING: 'MARKETING',
  USER: 'USER',
  CUSTOMER: 'CUSTOMER',
};

export const ROLE_META = {
  ADMIN: { label: 'Quản trị viên', color: 'volcano', description: 'Toàn quyền quản trị hệ thống' },
  MANAGER: { label: 'Quản lý', color: 'orange', description: 'Quản lý vận hành, đơn hàng và nhân sự' },
  SUPPLIER: { label: 'Nhà cung cấp', color: 'purple', description: 'Đối tác cung cấp hàng hóa và kho' },
  STAFF: { label: 'Nhân viên', color: 'blue', description: 'Nhân viên cửa hàng và xử lý đơn' },
  SELLER: { label: 'Bán hàng', color: 'cyan', description: 'Nhân viên kinh doanh và bán hàng' },
  SUPPORT: { label: 'CSKH', color: 'geekblue', description: 'Chăm sóc và hỗ trợ khách hàng' },
  MARKETING: { label: 'Marketing', color: 'magenta', description: 'Khuyến mãi và truyền thông' },
  USER: { label: 'Người dùng', color: 'default', description: 'Tài khoản người dùng thông thường' },
  CUSTOMER: { label: 'Khách hàng', color: 'default', description: 'Khách hàng mua sắm' },
  VIP: { label: 'Khách VIP', color: 'gold', description: 'Khách hàng thân thiết' },
  GUEST: { label: 'Khách vãng lai', color: 'default', description: 'Quyền xem cơ bản' },
};

export const getRoleMeta = (roleName) => {
  const key = String(roleName || '').trim().replace(/^ROLE_/i, '').toUpperCase();
  return ROLE_META[key] || { label: key || 'Khác', color: 'default', description: '' };
};

export const ROLE_ROUTES = {
  [ROLES.ADMIN]: ADMIN_ROUTES.PORTAL,
  [ROLES.MANAGER]: ADMIN_ROUTES.PORTAL,
  [ROLES.SUPPLIER]: ADMIN_ROUTES.PORTAL,
  [ROLES.STAFF]: ADMIN_ROUTES.PORTAL,
  [ROLES.SELLER]: ADMIN_ROUTES.PORTAL,
  [ROLES.SUPPORT]: ADMIN_ROUTES.PORTAL,
  [ROLES.MARKETING]: ADMIN_ROUTES.PORTAL,
  [ROLES.USER]: '/',
  [ROLES.CUSTOMER]: '/',
};

export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: ['all', 'access_admin'],
  [ROLES.MANAGER]: ['manage_orders', 'manage_users', 'view_reports', 'access_admin'],
  [ROLES.SUPPLIER]: ['manage_products', 'view_inventory', 'access_admin'],
  [ROLES.STAFF]: ['process_orders', 'view_products', 'access_admin'],
  [ROLES.SELLER]: ['process_orders', 'view_products', 'access_admin'],
  [ROLES.SUPPORT]: ['process_orders', 'view_products', 'access_admin'],
  [ROLES.MARKETING]: ['manage_products', 'view_products', 'access_admin'],
  [ROLES.USER]: ['view_products', 'place_orders'],
  [ROLES.CUSTOMER]: ['view_products', 'place_orders'],
};

export const ROLE_MESSAGES = {
  [ROLES.ADMIN]: 'Chào mừng Quản trị viên!',
  [ROLES.MANAGER]: 'Chào mừng Quản lý!',
  [ROLES.SUPPLIER]: 'Chào mừng Nhà cung cấp!',
  [ROLES.STAFF]: 'Chào mừng Nhân viên!',
  [ROLES.SELLER]: 'Chào mừng Nhân viên bán hàng!',
  [ROLES.SUPPORT]: 'Chào mừng Nhân viên CSKH!',
  [ROLES.MARKETING]: 'Chào mừng Nhân viên Marketing!',
  [ROLES.USER]: 'Đăng nhập thành công!',
  [ROLES.CUSTOMER]: 'Đăng nhập thành công!',
};
