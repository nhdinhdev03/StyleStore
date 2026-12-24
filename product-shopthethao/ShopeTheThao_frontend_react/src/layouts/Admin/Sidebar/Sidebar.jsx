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
    <div className="h-full flex flex-col overflow-hidden bg-white">
      {/* Brand Header — Executive Operations Sidebar */}
      <div
        className={`shrink-0 border-b border-[#e4e4e7]/90 ${
          collapsed
            ? "h-14 px-2 flex items-center justify-center"
            : `px-3.5 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] pb-3 ${onNavigate ? "pr-14" : ""}`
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
          className="inline-flex items-center group shrink-0 no-underline"
        >
          <BrandLogo
            size="sm"
            variant="light"
            subtitle="Operations OS"
            withText={!collapsed}
          />
        </Link>

        {!collapsed && (
          <div className="mt-2.5 flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#fafafa] border border-[#e4e4e7] shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            <span className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#09090b] truncate">
              <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
              </span>
              <span className="truncate">{primaryRoleLabel}</span>
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#18181b] text-[#fafafa] font-mono text-[9.5px] font-semibold tracking-wider shrink-0">
              v2.6
            </span>
          </div>
        )}
      </div>

      {/* Navigation Groups */}
      <nav
        aria-label="Menu quản trị"
        className="flex-1 overflow-y-auto ss-sidebar-scrollbar py-3 px-2.5 flex flex-col gap-3.5"
      >
        {visibleNavGroups.map((group, gIdx) => (
          <div
            key={group.title}
            className={`flex flex-col gap-0.5 ${
              gIdx > 0 ? "pt-3 border-t border-[#f4f4f5]" : ""
            }`}
          >
            {!collapsed && (
              <p className="px-2.5 mb-1 text-[10px] font-semibold uppercase tracking-[0.07em] text-[#71717a] m-0">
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
                    "group relative flex items-center gap-2.5 min-h-[38px] lg:min-h-[34px] px-2.5 rounded-lg text-[13px] transition-all duration-150 no-underline",
                    collapsed ? "justify-center px-0" : "",
                    isActive
                      ? "bg-gradient-to-r from-[#09090b] to-[#27272a] text-[#fafafa] font-medium shadow-[0_2px_8px_-2px_rgba(9,9,11,0.35)]"
                      : "text-[#52525b] font-normal hover:text-[#09090b] hover:bg-[#f4f4f5]",
                  ].join(" ")}
                >
                  {isActive && !collapsed && (
                    <span
                      className="w-[3px] h-4 rounded-full bg-white absolute left-1 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isActive
                        ? "text-[#fafafa] ml-1"
                        : "text-[#71717a] group-hover:text-[#09090b]"
                    } ${collapsed ? "!ml-0" : ""}`}
                    strokeWidth={isActive ? 2.1 : 1.8}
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
      <div className="p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom,0px))] border-t border-[#e4e4e7]/90 shrink-0 bg-[#fafafa]/70">
        <Link
          to={ROUTES.HOME}
          onClick={onNavigate}
          title={collapsed ? "Xem cửa hàng" : undefined}
          className={`group flex items-center gap-2 min-h-[36px] px-3 rounded-lg text-xs font-medium text-[#09090b] bg-white hover:bg-[#18181b] hover:text-[#fafafa] hover:border-[#18181b] border border-[#e4e4e7] transition-all no-underline shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${
            collapsed ? "justify-center px-0" : "justify-between"
          }`}
        >
          <span className="inline-flex items-center gap-2 truncate">
            <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#71717a] group-hover:text-[#fafafa] transition-colors" aria-hidden="true" />
            {!collapsed && <span className="truncate">Mở cửa hàng</span>}
          </span>
          {!collapsed && (
            <span className="text-[10px] font-mono text-[#a1a1aa] group-hover:text-white/60">↗</span>
          )}
        </Link>
      </div>
    </div>
  );
};

export default Sidebar;
