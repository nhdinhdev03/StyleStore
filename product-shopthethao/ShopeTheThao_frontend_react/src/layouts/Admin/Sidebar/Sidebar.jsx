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
  Ticket,
  Megaphone,
} from "lucide-react";
import { ADMIN_ROUTES, ROUTES } from "constants/routeConstants";
import { BrandLogo } from "components/ui";
import { useAuth } from "hooks/useAuth";
import { getRoleMeta } from "hooks/roles";
import {
  canAccessAdminRoute,
  getHighestRole,
  getStoredRoles,
  isStrictAdmin,
} from "utils/roleManager";

export const ADMIN_NAV_GROUPS = [
  {
    title: "Tổng quan",
    items: [
      { label: "Bảng điều khiển", to: ADMIN_ROUTES.PORTAL, Icon: LayoutDashboard, keywords: "dashboard tong quan" },
      { label: "Biểu đồ & Phân tích", to: ADMIN_ROUTES.ANALYTICS.CHARTS, Icon: BarChart3, keywords: "doanh thu thong ke chart" },
    ],
  },
  {
    title: "Sản phẩm & Kho",
    items: [
      { label: "Sản phẩm", to: ADMIN_ROUTES.CATALOG.PRODUCTS, Icon: Package, keywords: "hang hoa product" },
      { label: "Danh mục", to: ADMIN_ROUTES.CATALOG.CATEGORIES, Icon: FolderTree, keywords: "loai category" },
      { label: "Thuộc tính", to: ADMIN_ROUTES.CATALOG.ATTRIBUTES, Icon: Tags, keywords: "attribute dac tinh" },
      { label: "Tồn kho theo size", to: ADMIN_ROUTES.CATALOG.PRODUCT_SIZES, Icon: Layers, keywords: "bien the variant sku ton kho" },
      { label: "Kích cỡ", to: ADMIN_ROUTES.INVENTORY.SIZES, Icon: Ruler, keywords: "size" },
      { label: "Thương hiệu", to: ADMIN_ROUTES.INVENTORY.BRANDS, Icon: Award, keywords: "brand nike adidas" },
      { label: "Nhà cung cấp", to: ADMIN_ROUTES.INVENTORY.SUPPLIERS, Icon: Building2, keywords: "supplier ncc" },
      { label: "Phiếu nhập kho", to: ADMIN_ROUTES.INVENTORY.STOCK_RECEIPTS, Icon: ClipboardList, keywords: "nhap hang stock receipt" },
    ],
  },
  {
    title: "Đơn hàng & Sự kiện",
    adminTitle: "Đơn hàng & Khuyến mãi",
    items: [
      { label: "Quản lý đơn hàng", to: ADMIN_ROUTES.INVOICES.LIST, Icon: Receipt, keywords: "hoa don order invoice" },
      { label: "Chi tiết hóa đơn", to: ADMIN_ROUTES.INVOICES.DETAILS, Icon: FileSpreadsheet, keywords: "chi tiet don hang" },
      { label: "Mã giảm giá (Voucher)", to: ADMIN_ROUTES.INVOICES.VOUCHERS, Icon: Ticket, keywords: "voucher khuyen mai giam gia ma uu dai le tet", adminOnly: true },
      { label: "Thông báo & Dịp lễ", to: ADMIN_ROUTES.INVOICES.ANNOUNCEMENTS, Icon: Megaphone, keywords: "thong bao popup dip le tet banner import code" },
    ],
  },
  {
    title: "Người dùng & Hệ thống",
    items: [
      { label: "Khách hàng", to: ADMIN_ROUTES.USERS.ACCOUNTS, Icon: Users, keywords: "tai khoan user customer" },
      { label: "Nhân viên", to: ADMIN_ROUTES.USERS.STAFF, Icon: UserCog, keywords: "staff nhan su" },
      { label: "Tài khoản bị khóa", to: ADMIN_ROUTES.USERS.ACCOUNTSLOCK, Icon: Lock, keywords: "khoa ban lock" },
      { label: "Phân quyền", to: ADMIN_ROUTES.USERS.ROLES, Icon: Shield, keywords: "role vai tro" },
      { label: "Bình luận", to: ADMIN_ROUTES.USERS.COMMENTS, Icon: MessageSquare, keywords: "danh gia review comment" },
      { label: "Xác thực OTP", to: ADMIN_ROUTES.ANALYTICS.VERIFICATION, Icon: KeyRound, keywords: "otp email verification" },
      { label: "Nhật ký hoạt động", to: ADMIN_ROUTES.USERS.HISTORY, Icon: History, keywords: "log lich su hoat dong" },
      { label: "Thùng rác", to: ADMIN_ROUTES.USERS.TRASH, Icon: Trash2, keywords: "xoa mem khoi phuc trash", adminOnly: true },
    ],
  },
];

const Sidebar = ({ collapsed = false, onNavigate = null }) => {
  const location = useLocation();
  const { user } = useAuth();
  const activePath = useMemo(() => location.pathname, [location.pathname]);

  const roles = useMemo(
    () =>
      Array.isArray(user?.roles) && user.roles.length > 0
        ? user.roles
        : getStoredRoles(),
    [user?.roles]
  );

  const isAdmin = useMemo(() => isStrictAdmin(roles), [roles]);

  const primaryRoleLabel = useMemo(() => {
    const highest = getHighestRole(roles);
    return getRoleMeta(highest).label || "Vận hành";
  }, [roles]);

  const visibleNavGroups = useMemo(
    () =>
      ADMIN_NAV_GROUPS.map((group) => ({
        ...group,
        title: isAdmin && group.adminTitle ? group.adminTitle : group.title,
        items: group.items.filter(
          (item) =>
            (!item.adminOnly || isAdmin) && canAccessAdminRoute(roles, item.to)
        ),
      })).filter((group) => group.items.length > 0),
    [roles, isAdmin]
  );

  return (
    <div className="h-full flex flex-col overflow-hidden bg-[var(--ss-sidebar-bg)]">
      {/* Brand Header */}
      <div
        className={`h-16 px-4 flex items-center border-b border-white/10 shrink-0 ${
          collapsed
            ? "justify-center"
            : `justify-between gap-2 ${onNavigate ? "pr-12" : ""}`
        }`}
      >
        <Link
          to={ADMIN_ROUTES.PORTAL}
          onClick={onNavigate}
          className="inline-flex items-center group shrink-0"
        >
          <BrandLogo
            size="sm"
            variant="dark"
            subtitle="Operations OS"
            withText={!collapsed}
          />
        </Link>

        {!collapsed && (
          <span className="px-2.5 py-0.5 rounded-full bg-white/[0.08] border border-white/15 text-[10px] font-medium text-white/85 whitespace-nowrap shrink-0">
            {primaryRoleLabel}
          </span>
        )}
      </div>

      {/* Navigation Groups */}
      <nav
        aria-label="Menu quản trị"
        className="flex-1 overflow-y-auto ss-dark-scrollbar py-4 px-2.5 flex flex-col gap-5"
      >
        {visibleNavGroups.map((group) => (
          <div key={group.title} className="flex flex-col gap-1">
            {!collapsed && (
              <p className="px-2.5 mb-1 text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[var(--ss-sidebar-group)] m-0">
                {group.title}
              </p>
            )}
            {group.items.map(({ label, to, Icon }) => {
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
                      "relative flex items-center gap-3 min-h-[38px] px-2.5 rounded-sm text-xs sm:text-[13px] font-medium transition-all duration-fast",
                      collapsed ? "justify-center" : "",
                      isActive
                        ? "bg-white/[0.12] text-white font-semibold before:content-[''] before:absolute before:left-0 before:inset-y-1.5 before:w-[3px] before:rounded-r-full before:bg-[var(--ss-accent-bright)]"
                        : "text-white/75 hover:text-white hover:bg-white/[0.06]",
                    ].join(" ")}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? "text-[var(--ss-accent-bright)]" : "text-white/65"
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
          className={`flex items-center gap-2.5 min-h-[38px] px-2.5 rounded-sm text-xs font-semibold text-white/80 hover:text-white bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 transition-colors ${
            collapsed ? "justify-center" : ""
          }`}
        >
          <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span>Mở giao diện Cửa hàng</span>}
        </Link>
      </div>
    </div>
  );
};

export default Sidebar;
