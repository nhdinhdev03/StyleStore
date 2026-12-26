import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  LogOut,
  UserCircle,
  ExternalLink,
  ChevronDown,
  Search,
  CornerDownLeft,
  X,
} from "lucide-react";
import { toast as message } from "components/ui/Toast";
import { useAuth } from "hooks/useAuth";
import { ROUTES, ADMIN_ROUTES } from "constants/routeConstants";
import { Dropdown } from "components/ui";
import { matchesVietnamese } from "utils/vietnameseSearch";
import { canAccessAdminRoute, getHighestRole, getStoredRoles, isStrictAdmin } from "utils/roleManager";
import { getRoleMeta } from "hooks/roles";
import { networkStatus, useNetworkStatus } from "utils/networkStatus";
import { lockScroll, unlockScroll } from "utils/scrollLock";
import { trapFocus } from "utils/focusTrap";
import NotificationDropdown from "components/Admin/Notifications/NotificationDropdown";
import UserAvatar from "components/Admin/Accounts/UserAvatar";
import { Separator } from "components/ui/shadcn";
import { ADMIN_NAV_GROUPS } from "../Sidebar/Sidebar";
import BreadcrumbAdmin from "../BreadcrumbAdmin/BreadcrumbAdmin";

const AdminHeader = ({ collapsed, isMobile, onToggleSidebar }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const net = useNetworkStatus();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);
  const cmdDialogRef = useRef(null);
  const cmdOpenerRef = useRef(null);

  const effectiveRoles = useMemo(
    () =>
      Array.isArray(user?.roles) && user.roles.length > 0
        ? user.roles
        : getStoredRoles(),
    [user?.roles]
  );

  const isAdmin = useMemo(() => isStrictAdmin(effectiveRoles), [effectiveRoles]);
  const roleLabel = useMemo(
    () => getRoleMeta(getHighestRole(effectiveRoles)).label || "Vận hành",
    [effectiveRoles]
  );

  const flatCommands = useMemo(() => {
    const out = [];
    ADMIN_NAV_GROUPS.forEach((g) => {
      g.items.forEach((item) => {
        if (item.adminOnly && !isAdmin) return;
        if (!canAccessAdminRoute(effectiveRoles, item.to)) return;
        const displayLabel =
          item.to === ADMIN_ROUTES.USERS.HISTORY && !isAdmin
            ? "Lịch sử đăng nhập"
            : item.label;
        out.push({
          ...item,
          label: displayLabel,
          group: g.title,
        });
      });
    });
    return out;
  }, [isAdmin, effectiveRoles]);

  const filteredCommands = useMemo(() => {
    if (!cmdQuery.trim()) return flatCommands;
    return flatCommands.filter((c) =>
      matchesVietnamese(cmdQuery, c.label, c.group, c.keywords || "")
    );
  }, [flatCommands, cmdQuery]);

  // Global Ctrl+K / Cmd+K quick navigation shortcut
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === "Escape" && cmdOpen) {
        setCmdOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cmdOpen]);

  useEffect(() => {
    if (!cmdOpen) return undefined;
    cmdOpenerRef.current = document.activeElement;
    setCmdQuery("");
    setActiveIdx(0);
    lockScroll();
    const rafId = requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      cancelAnimationFrame(rafId);
      unlockScroll();
      cmdOpenerRef.current?.focus?.();
    };
  }, [cmdOpen]);

  const handleSelectCommand = (item) => {
    if (!item) return;
    setCmdOpen(false);
    setCmdQuery("");
    navigate(item.to);
  };

  const handleCmdKeyDown = (e) => {
    if (e.key === "Tab") {
      trapFocus(cmdDialogRef.current, e);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) =>
        filteredCommands.length > 0 ? (i + 1) % filteredCommands.length : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) =>
        filteredCommands.length > 0
          ? (i - 1 + filteredCommands.length) % filteredCommands.length
          : 0
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      handleSelectCommand(filteredCommands[activeIdx]);
    }
  };

  const handleLogout = async () => {
    await logout();
    message.success("Đã đăng xuất khỏi trang quản trị.");
    navigate(ROUTES.AUTH.LOGIN);
  };

  return (
    <>
      <header className="shrink-0 z-header h-14 bg-white/85 backdrop-blur-md border-b border-[#e4e4e7]/90 px-3 sm:px-5 flex items-center justify-between gap-2 sm:gap-3 shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
        {/* Left: Sidebar Trigger + Inline Breadcrumb (desktop) + Command Search Trigger */}
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={
              isMobile
                ? "Mở menu điều hướng quản trị"
                : collapsed
                ? "Mở rộng thanh điều hướng"
                : "Thu gọn thanh điều hướng"
            }
            className="w-8 h-8 rounded-md border border-transparent hover:border-[#e4e4e7] hover:bg-[#f4f4f5] text-[#09090b] inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer bg-transparent"
          >
            {isMobile ? (
              <Menu className="w-4 h-4" aria-hidden="true" />
            ) : collapsed ? (
              <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <Separator orientation="vertical" className="hidden lg:block h-4 mr-1" />

          <div className="hidden lg:block min-w-0 truncate">
            <BreadcrumbAdmin />
          </div>

          {/* Quick Command Palette Trigger (Ctrl+K) */}
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="hidden sm:inline-flex items-center justify-between gap-3 lg:ml-auto w-full max-w-[260px] xl:max-w-[300px] h-9 px-3 rounded-md border border-[#e4e4e7] bg-[#fafafa] hover:bg-white hover:border-[#d4d4d8] text-xs text-[#71717a] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 shrink-0 text-[#71717a]" aria-hidden="true" />
              <span className="truncate">Tìm chức năng...</span>
            </span>
            <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#e4e4e7] font-mono text-[10px] font-medium text-[#71717a] shrink-0">
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Right: Live Status, Storefront Link, Notifications, Profile */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => networkStatus.probeNow({ force: true })}
            title={
              net.checking
                ? "Đang kết nối với server..."
                : net.status === "online"
                ? `Kết nối server ổn định${net.lastLatencyMs ? ` (${net.lastLatencyMs}ms)` : ""}. Bấm để kiểm tra lại.`
                : "Đang kết nối với server... Bấm để thử lại ngay."
            }
            className={`${
              net.status === "online" ? "hidden xl:inline-flex" : "hidden sm:inline-flex"
            } items-center gap-1.5 h-8 px-2.5 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
              net.status === "online" && !net.checking
                ? "bg-[#f0fdf4] border-[#bbf7d0] text-[#15803d] hover:bg-[#dcfce7]"
                : "bg-[#f4f4f5] border-[#e4e4e7] text-[#52525b] hover:bg-[#e4e4e7]"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                net.status === "online" && !net.checking
                  ? "bg-[#16a34a] ss-live-dot"
                  : "bg-[#71717a] animate-pulse"
              }`}
            />
            {net.status === "online" && !net.checking
              ? "Trực tuyến"
              : "Đang kết nối..."}
          </button>

          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            aria-label="Tìm nhanh chức năng quản trị"
            className="sm:hidden w-9 h-9 rounded-md border border-[#e4e4e7] bg-white text-[#09090b] inline-flex items-center justify-center cursor-pointer"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>

          <Link
            to={ROUTES.HOME}
            className="hidden md:inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-[#e4e4e7] bg-white text-xs font-medium text-[#09090b] hover:bg-[#f4f4f5] transition-colors no-underline shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#71717a]" aria-hidden="true" />
            <span>Cửa hàng</span>
          </Link>

          <NotificationDropdown />

          <Dropdown
            align="right"
            widthClass="w-56"
            trigger={({ open, toggle }) => (
              <button
                type="button"
                onClick={toggle}
                aria-expanded={open}
                aria-label="Menu tài khoản quản trị"
                className="inline-flex items-center gap-1.5 sm:gap-2 h-9 pl-1 pr-2 rounded-md border border-[#e4e4e7] bg-white hover:bg-[#f4f4f5] transition-colors cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
              >
                <UserAvatar
                  src={user?.image}
                  name={user?.fullname || user?.id || "A"}
                  size={26}
                />
                <span className="hidden md:flex flex-col items-start text-left leading-tight">
                  <span className="text-xs font-medium text-[#09090b] max-w-[120px] truncate">
                    {user?.fullname || user?.id || "Quản trị viên"}
                  </span>
                  <span className="text-[10px] text-[#71717a] truncate max-w-[120px]">
                    {roleLabel}
                  </span>
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#71717a] shrink-0" aria-hidden="true" />
              </button>
            )}
          >
            {({ close }) => (
              <div className="py-1">
                <div className="px-3.5 py-3 border-b border-line-subtle bg-surface-subtle/50 flex items-center gap-2.5">
                  <UserAvatar
                    src={user?.image}
                    name={user?.fullname || user?.id || "A"}
                    size={36}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-ink truncate m-0">
                      {user?.fullname || user?.id || "Quản trị viên"}
                    </p>
                    <p className="text-xs text-ink-muted truncate m-0 mt-0.5">{user?.email || ""}</p>
                  </div>
                </div>
                <Link
                  to={ROUTES.USER.PROFILE}
                  onClick={close}
                  role="menuitem"
                  className="flex items-center gap-2 px-3.5 py-2 text-sm text-ink hover:bg-surface-subtle transition-colors"
                >
                  <UserCircle className="w-4 h-4 text-ink-secondary" aria-hidden="true" />
                  Hồ sơ cá nhân
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    close();
                    handleLogout();
                  }}
                  className="w-full flex items-center gap-2 px-3.5 py-2 text-sm text-[var(--ss-danger)] hover:bg-[var(--ss-danger-bg)] bg-transparent border-0 text-left transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  Đăng xuất
                </button>
              </div>
            )}
          </Dropdown>
        </div>
      </header>

      {/* Ctrl+K Quick Command Palette Dialog (shadcn/ui Command style) */}
      {cmdOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Chuyển nhanh trang quản trị"
          className="fixed inset-0 z-modal flex items-start justify-center pt-[max(1rem,calc(env(safe-area-inset-top,0px)+1rem))] sm:pt-[12vh] px-3 sm:px-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] bg-[#09090b]/45 backdrop-blur-[2px]"
          onClick={() => setCmdOpen(false)}
        >
          <div
            ref={cmdDialogRef}
            className="ss-dropdown-enter w-full max-w-lg max-h-[calc(100dvh-2rem)] flex flex-col bg-white border border-[#e4e4e7] rounded-lg shadow-[0_10px_38px_-10px_rgba(0,0,0,0.22),0_10px_20px_-15px_rgba(0,0,0,0.18)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleCmdKeyDown}
          >
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 border-b border-[#e4e4e7] shrink-0 focus-within:ring-2 focus-within:ring-inset focus-within:ring-[#18181b]/20">
              <Search className="w-4 h-4 text-[#71717a] shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={cmdQuery}
                onChange={(e) => {
                  setCmdQuery(e.target.value);
                  setActiveIdx(0);
                }}
                placeholder="Tìm trang quản trị (VD: don hang, san pham)..."
                className="flex-1 min-w-0 text-sm text-[#09090b] bg-transparent border-0 focus:outline-none placeholder:text-[#71717a]"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                aria-label="Đóng hộp tìm kiếm"
                className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[#71717a] hover:text-[#09090b] hover:bg-[#f4f4f5] bg-transparent border-0 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <ul className="flex-1 min-h-0 max-h-80 overflow-y-auto overscroll-contain p-1.5 m-0 list-none">
              {filteredCommands.length === 0 ? (
                <li className="px-4 py-8 text-center text-xs text-[#71717a]">
                  Không tìm thấy mục quản trị phù hợp với “{cmdQuery}”.
                </li>
              ) : (
                filteredCommands.map((item, idx) => {
                  const Icon = item.Icon;
                  const active = idx === activeIdx;
                  return (
                    <li key={item.to}>
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIdx(idx)}
                        onClick={() => handleSelectCommand(item)}
                        className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-md text-left border-0 transition-colors cursor-pointer ${
                          active
                            ? "bg-[#f4f4f5] text-[#09090b]"
                            : "bg-transparent text-[#52525b] hover:bg-[#f4f4f5] hover:text-[#09090b]"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              active ? "text-[#09090b]" : "text-[#71717a]"
                            }`}
                            aria-hidden="true"
                          />
                          <span className="min-w-0">
                            <span className="block text-[13px] font-medium truncate">
                              {item.label}
                            </span>
                            <span className="block text-[11px] truncate text-[#71717a]">
                              {item.group}
                            </span>
                          </span>
                        </span>
                        {active && (
                          <CornerDownLeft className="w-3.5 h-3.5 text-[#71717a] shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>

            <div className="px-3.5 py-2 border-t border-[#e4e4e7] bg-[#fafafa] flex items-center justify-between text-[11px] text-[#71717a] shrink-0">
              <span className="hidden sm:inline">↑↓ di chuyển · Enter để mở · ESC để đóng</span>
              <span className="sm:hidden">Chạm để mở nhanh</span>
              <span className="font-mono">{filteredCommands.length} mục</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AdminHeader;
