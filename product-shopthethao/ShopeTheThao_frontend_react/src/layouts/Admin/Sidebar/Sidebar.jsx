import React, { useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Tags,
  Ruler,
  Layers,
  Award,
  Building2,
  ClipboardList,
  Receipt,
  FileSpreadsheet,
  Users,
  UserCog,
  Lock,
  Shield,
  History,
  MessageSquare,
  BarChart3,
  KeyRound,
  ExternalLink,
  Trash2,
} from "lucide-react";
import { ADMIN_ROUTES, ROUTES } from "constants/routeConstants";
import { useAuth } from "hooks/useAuth";
import { getStoredRoles, isStrictAdmin } from "utils/roleManager";

const NAV_GROUPS = [
  {
    title: "Tổng quan",
    items: [
      { label: "Bảng điều khiển", to: ADMIN_ROUTES.PORTAL, Icon: LayoutDashboard },
      { label: "Biểu đồ & Phân tích", to: ADMIN_ROUTES.ANALYTICS.CHARTS, Icon: BarChart3 },
    ],
  },
  {
    title: "Sản phẩm & Kho",
    items: [
      { label: "Sản phẩm", to: ADMIN_ROUTES.CATALOG.PRODUCTS, Icon: Package },
      { label: "Danh mục", to: ADMIN_ROUTES.CATALOG.CATEGORIES, Icon: FolderTree },
      { label: "Thuộc tính", to: ADMIN_ROUTES.CATALOG.ATTRIBUTES, Icon: Tags },
      { label: "Tồn kho theo size", to: ADMIN_ROUTES.CATALOG.PRODUCT_SIZES, Icon: Layers },
      { label: "Kích cỡ", to: ADMIN_ROUTES.INVENTORY.SIZES, Icon: Ruler },
      { label: "Thương hiệu", to: ADMIN_ROUTES.INVENTORY.BRANDS, Icon: Award },
      { label: "Nhà cung cấp", to: ADMIN_ROUTES.INVENTORY.SUPPLIERS, Icon: Building2 },
      { label: "Phiếu nhập kho", to: ADMIN_ROUTES.INVENTORY.STOCK_RECEIPTS, Icon: ClipboardList },
    ],
  },
  {
    title: "Đơn hàng",
    items: [
      { label: "Quản lý đơn hàng", to: ADMIN_ROUTES.INVOICES.LIST, Icon: Receipt },
      { label: "Chi tiết hóa đơn", to: ADMIN_ROUTES.INVOICES.DETAILS, Icon: FileSpreadsheet },
    ],
  },
  {
    title: "Người dùng & Hệ thống",
    items: [
      { label: "Khách hàng", to: ADMIN_ROUTES.USERS.ACCOUNTS, Icon: Users },
      { label: "Nhân viên", to: ADMIN_ROUTES.USERS.STAFF, Icon: UserCog },
      { label: "Tài khoản bị khóa", to: ADMIN_ROUTES.USERS.ACCOUNTSLOCK, Icon: Lock },
      { label: "Phân quyền", to: ADMIN_ROUTES.USERS.ROLES, Icon: Shield },
      { label: "Bình luận", to: ADMIN_ROUTES.USERS.COMMENTS, Icon: MessageSquare },
      { label: "Xác thực OTP", to: ADMIN_ROUTES.ANALYTICS.VERIFICATION, Icon: KeyRound },
      { label: "Nhật ký hoạt động", to: ADMIN_ROUTES.USERS.HISTORY, Icon: History },
      { label: "Thùng rác", to: ADMIN_ROUTES.USERS.TRASH, Icon: Trash2 },
    ],
  },
];

const Sidebar = ({ collapsed = false, onNavigate = null }) => {
  const location = useLocation();
  const { user } = useAuth();
  const activePath = useMemo(() => location.pathname, [location.pathname]);
  const isAdmin = useMemo(() => {
    const roles =
      Array.isArray(user?.roles) && user.roles.length > 0
        ? user.roles
        : getStoredRoles();
    return isStrictAdmin(roles);
  }, [user?.roles]);

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Brand Header */}
      <div
        className={`h-16 px-4 flex items-center border-b border-white/10 shrink-0 ${
          collapsed ? "justify-center" : "gap-2.5"
        }`}
      >
        <Link
          to={ADMIN_ROUTES.PORTAL}
          onClick={onNavigate}
          className="inline-flex items-center gap-2.5 min-w-0"
        >
          <span className="w-8 h-8 rounded-xs bg-white text-brand inline-flex items-center justify-center font-display font-extrabold text-sm shrink-0">
            SS
          </span>
          {!collapsed && (
            <div className="min-w-0 leading-none">
              <span className="block font-display font-extrabold text-sm tracking-[-0.02em] text-white truncate">
                STYLE<span className="text-[var(--ss-accent-bright)]">STORE</span>
              </span>
              <span className="block text-[10px] font-mono uppercase tracking-[0.14em] text-white/50 mt-0.5">
                Admin Console
              </span>
            </div>
          )}
        </Link>
      </div>

      {/* Navigation Groups */}
      <nav
        aria-label="Menu quản trị"
        className="flex-1 overflow-y-auto ss-dark-scrollbar py-4 px-2.5 flex flex-col gap-5"
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="flex flex-col gap-1">
            {!collapsed && (
              <p className="px-2.5 mb-1 text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-[var(--ss-sidebar-group)]">
                {group.title}
              </p>
            )}
            {group.items
              .filter(({ to }) => to !== ADMIN_ROUTES.USERS.TRASH || isAdmin)
              .map(({ label, to, Icon }) => {
              const displayLabel =
                to === ADMIN_ROUTES.USERS.HISTORY && !isAdmin
                  ? "Lịch sử đăng nhập"
                  : label;
              const isActive = activePath === to;
              return (
                <Link
                  key={to}
                  to={to}
                  onClick={onNavigate}
                  title={collapsed ? displayLabel : undefined}
                  aria-current={isActive ? "page" : undefined}
                  className={[
                    "relative flex items-center gap-3 min-h-[38px] px-2.5 rounded-sm text-xs sm:text-[13px] font-medium transition-colors",
                    collapsed ? "justify-center" : "",
                    isActive
                      ? "bg-white/[0.11] text-white font-semibold before:content-[''] before:absolute before:left-0 before:inset-y-1.5 before:w-[3px] before:rounded-r-full before:bg-[var(--ss-accent-bright)]"
                      : "text-white/75 hover:text-white hover:bg-white/[0.06]",
                  ].join(" ")}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-[var(--ss-accent-bright)]" : ""
                    }`}
                    aria-hidden="true"
                  />
                  {!collapsed && <span className="truncate">{displayLabel}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer Link back to Storefront */}
      <div className="p-3 border-t border-white/10 shrink-0">
        <Link
          to={ROUTES.HOME}
          onClick={onNavigate}
          title={collapsed ? "Xem cửa hàng" : undefined}
          className={`flex items-center gap-2.5 min-h-[38px] px-2.5 rounded-sm text-xs font-medium text-white/70 hover:text-white hover:bg-white/10 transition-colors ${
            collapsed ? "justify-center" : ""
          }`}
        >
          <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span>Xem cửa hàng</span>}
        </Link>
      </div>
    </div>
  );
};

export default Sidebar;
