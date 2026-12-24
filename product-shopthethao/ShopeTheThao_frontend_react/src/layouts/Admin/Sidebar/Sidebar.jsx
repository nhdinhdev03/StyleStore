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
  Images,
  Sparkles,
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
    title: "Sản phẩm",
    items: [
      { label: "Sản phẩm", to: ADMIN_ROUTES.CATALOG.PRODUCTS, Icon: Package, keywords: "hang hoa product" },
      { label: "Danh mục", to: ADMIN_ROUTES.CATALOG.CATEGORIES, Icon: FolderTree, keywords: "loai category" },
      { label: "Thuộc tính", to: ADMIN_ROUTES.CATALOG.ATTRIBUTES, Icon: Tags, keywords: "attribute dac tinh" },
      { label: "Thương hiệu", to: ADMIN_ROUTES.INVENTORY.BRANDS, Icon: Award, keywords: "brand nike adidas" },
    ],
  },
  {
    title: "Kho & Nhập hàng",
    items: [
      { label: "Tồn kho theo size", to: ADMIN_ROUTES.CATALOG.PRODUCT_SIZES, Icon: Layers, keywords: "bien the variant sku ton kho" },
      { label: "Kích cỡ", to: ADMIN_ROUTES.INVENTORY.SIZES, Icon: Ruler, keywords: "size" },
      { label: "Nhà cung cấp", to: ADMIN_ROUTES.INVENTORY.SUPPLIERS, Icon: Building2, keywords: "supplier ncc" },
      { label: "Phiếu nhập kho", to: ADMIN_ROUTES.INVENTORY.STOCK_RECEIPTS, Icon: ClipboardList, keywords: "nhap hang stock receipt" },
    ],
  },
  {
    title: "Đơn hàng & Khuyến mãi",
    items: [
      { label: "Quản lý đơn hàng", to: ADMIN_ROUTES.INVOICES.LIST, Icon: Receipt, keywords: "hoa don order invoice" },
      { label: "Chi tiết hóa đơn", to: ADMIN_ROUTES.INVOICES.DETAILS, Icon: FileSpreadsheet, keywords: "chi tiet don hang" },
      { label: "Mã giảm giá (Voucher)", to: ADMIN_ROUTES.INVOICES.VOUCHERS, Icon: Ticket, keywords: "voucher khuyen mai giam gia ma uu dai le tet", adminOnly: true },
    ],
  },
  {
    title: "Giao diện Trang chủ",
    items: [
      { label: "Slideshow Trang chủ", to: ADMIN_ROUTES.INVOICES.HERO_SLIDES, Icon: Images, keywords: "slideshow banner trang chu hero anh quang cao" },
      { label: "Showcase 3D Trang chủ", to: ADMIN_ROUTES.INVOICES.MOTION_SHOWCASE, Icon: Sparkles, keywords: "sport in motion showcase 3d ghim san pham trang chu" },
      { label: "Thông báo & Dịp lễ", to: ADMIN_ROUTES.INVOICES.ANNOUNCEMENTS, Icon: Megaphone, keywords: "thong bao popup dip le tet banner import code" },
    ],
  },
  {
    title: "Khách hàng & Nhân sự",
    items: [
      { label: "Khách hàng", to: ADMIN_ROUTES.USERS.ACCOUNTS, Icon: Users, keywords: "tai khoan user customer" },
      { label: "Nhân viên", to: ADMIN_ROUTES.USERS.STAFF, Icon: UserCog, keywords: "staff nhan su" },
      { label: "Tài khoản bị khóa", to: ADMIN_ROUTES.USERS.ACCOUNTSLOCK, Icon: Lock, keywords: "khoa ban lock" },
      { label: "Phân quyền", to: ADMIN_ROUTES.USERS.ROLES, Icon: Shield, keywords: "role vai tro" },
      { label: "Bình luận", to: ADMIN_ROUTES.USERS.COMMENTS, Icon: MessageSquare, keywords: "danh gia review comment" },
    ],
  },
  {
    title: "Hệ thống & Bảo mật",
    items: [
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
    <div className="h-full flex flex-col overflow-hidden bg-transparent">
      {/* Brand Header */}
      <div
        className={`shrink-0 border-b border-white/[0.07] ${
          collapsed
            ? "h-16 px-3 flex items-center justify-center"
            : `px-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-3.5 ${onNavigate ? "pr-16" : ""}`
        }`}
      >
        <Link
          to={ADMIN_ROUTES.PORTAL}
          onClick={() => {
            onNavigate?.();
            document
              .querySelector(".ss-admin-main")
              ?.scrollTo({ top: 0, behavior: "smooth" });
          }}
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
          <div className="mt-3 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/[0.05] border border-white/[0.08]">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/85 truncate">
              <span
                className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 shadow-[0_0_8px_rgba(52,211,153,0.8)]"
                aria-hidden="true"
              />
              <span className="truncate">{primaryRoleLabel}</span>
            </span>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-white/45 shrink-0">
              v2.6
            </span>
          </div>
        )}
      </div>

      {/* Navigation Groups */}
      <nav
        aria-label="Menu quản trị"
        className="flex-1 overflow-y-auto ss-dark-scrollbar py-4 px-3 flex flex-col gap-5"
      >
        {visibleNavGroups.map((group) => (
          <div key={group.title} className="flex flex-col gap-0.5">
            {!collapsed && (
              <p className="px-2.5 mb-1.5 text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[var(--ss-sidebar-group)] m-0">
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
                    "group relative flex items-center gap-2.5 min-h-[42px] lg:min-h-[38px] px-2.5 rounded-[10px] text-[13px] transition-all duration-fast",
                    collapsed ? "justify-center" : "",
                    isActive
                      ? "bg-white/[0.11] text-white font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_4px_12px_-6px_rgba(0,0,0,0.45)] before:content-[''] before:absolute before:left-0 before:inset-y-2 before:w-[3px] before:rounded-r-full before:bg-[var(--ss-accent-bright)] before:shadow-[0_0_10px_rgba(225,45,57,0.85)]"
                      : "text-white/70 font-medium hover:text-white hover:bg-white/[0.06]",
                  ].join(" ")}
                >
                  <Icon
                    className={`w-[17px] h-[17px] shrink-0 transition-colors ${
                      isActive
                        ? "text-[var(--ss-accent-bright)]"
                        : "text-white/55 group-hover:text-white/90"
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
      <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] border-t border-white/[0.07] shrink-0">
        <Link
          to={ROUTES.HOME}
          onClick={onNavigate}
          title={collapsed ? "Xem cửa hàng" : undefined}
          className={`group flex items-center gap-2.5 min-h-[40px] px-3 rounded-[10px] text-xs font-semibold text-white/85 hover:text-white bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.09] hover:border-white/[0.18] transition-all duration-fast ${
            collapsed ? "justify-center px-0" : "justify-between"
          }`}
        >
          <span className="inline-flex items-center gap-2.5 truncate">
            <ExternalLink className="w-4 h-4 shrink-0 text-white/70 group-hover:text-white" aria-hidden="true" />
            {!collapsed && <span className="truncate">Mở giao diện Cửa hàng</span>}
          </span>
        </Link>
      </div>
    </div>
  );
};

export default Sidebar;
