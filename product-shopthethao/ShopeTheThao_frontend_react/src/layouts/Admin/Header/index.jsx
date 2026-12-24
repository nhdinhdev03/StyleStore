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
import NotificationDropdown from "components/Admin/Notifications/NotificationDropdown";
import UserAvatar from "components/Admin/Accounts/UserAvatar";
import { ADMIN_NAV_GROUPS } from "../Sidebar/Sidebar";

const AdminHeader = ({ collapsed, isMobile, onToggleSidebar }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const net = useNetworkStatus();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);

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
    if (cmdOpen) {
      setCmdQuery("");
      setActiveIdx(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [cmdOpen]);

  const handleSelectCommand = (item) => {
    if (!item) return;
    setCmdOpen(false);
    setCmdQuery("");
    navigate(item.to);
  };

  const handleCmdKeyDown = (e) => {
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
      <header className="shrink-0 z-header h-16 bg-white/90 backdrop-blur-md border-b border-[#0B1324]/[0.07] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 shadow-[0_1px_2px_rgba(11,19,36,0.025)]">
        {/* Left: Sidebar Toggle + Command Search Trigger */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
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
            className="w-10 h-10 rounded-[10px] border border-[#0B1324]/[0.1] bg-white hover:bg-[#F5F7FB] hover:border-[#0B1324]/25 text-ink inline-flex items-center justify-center transition-all duration-fast shrink-0 cursor-pointer shadow-[0_1px_2px_rgba(11,19,36,0.04)]"
          >
            {isMobile ? (
              <Menu className="w-4 h-4" aria-hidden="true" />
            ) : collapsed ? (
              <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          {/* Quick Command Palette Trigger (Ctrl+K) */}
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="hidden sm:inline-flex items-center justify-between gap-3 w-full max-w-sm h-[38px] px-3.5 rounded-[10px] border border-[#0B1324]/[0.09] bg-[#F5F7FB] hover:border-[#0B1324]/25 hover:bg-white text-xs text-ink-muted transition-all duration-fast cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              <span className="truncate">Chuyển nhanh chức năng quản trị...</span>
            </span>
            <kbd className="px-1.5 py-0.5 rounded-[5px] bg-white border border-[#0B1324]/[0.1] font-mono text-[10px] font-semibold text-ink-secondary shrink-0 shadow-[0_1px_1px_rgba(11,19,36,0.04)]">
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Right: Live Status, Storefront Link, Notifications, Profile */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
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
            } items-center gap-2 px-3 py-1.5 rounded-full border text-[11px] font-semibold transition-colors cursor-pointer ${
              net.status === "online" && !net.checking
                ? "bg-[#ECFDF5] border-[#A7F3D0]/80 text-[#047857] hover:bg-[#D1FAE5]"
                : "bg-[#F1F5F9] border-[#CBD5E1] text-[#334155] hover:bg-[#E2E8F0]"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                net.status === "online" && !net.checking
                  ? "bg-[#059669] ss-live-dot"
                  : "bg-[#64748B] animate-pulse"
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
            className="sm:hidden w-10 h-10 rounded-[10px] border border-[#0B1324]/[0.1] bg-white text-ink inline-flex items-center justify-center cursor-pointer"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>

          <Link
            to={ROUTES.HOME}
            className="hidden md:inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-[10px] border border-[#0B1324]/[0.1] bg-white text-xs font-semibold text-ink-secondary hover:text-ink hover:border-[#0B1324]/30 hover:bg-[#F8FAFC] transition-all duration-fast shadow-[0_1px_2px_rgba(11,19,36,0.03)]"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Cửa hàng</span>
          </Link>

          <NotificationDropdown />

          <Dropdown
            align="right"
            widthClass="w-60"
            trigger={({ open, toggle }) => (
              <button
                type="button"
                onClick={toggle}
                aria-expanded={open}
                aria-label="Menu tài khoản quản trị"
                className="inline-flex items-center gap-1.5 sm:gap-2.5 min-h-[40px] pl-1 pr-2 sm:pl-1.5 sm:pr-3 rounded-[10px] border border-[#0B1324]/[0.1] bg-white hover:border-[#0B1324]/25 hover:bg-[#F8FAFC] transition-all duration-fast cursor-pointer shadow-[0_1px_2px_rgba(11,19,36,0.03)]"
              >
                <UserAvatar
                  src={user?.image}
                  name={user?.fullname || user?.id || "A"}
                  size={28}
                />
                <span className="hidden md:flex flex-col items-start text-left leading-tight">
                  <span className="text-xs font-bold text-ink max-w-[120px] truncate">
                    {user?.fullname || user?.id || "Quản trị viên"}
                  </span>
                  <span className="text-[10px] font-medium text-ink-muted truncate max-w-[120px]">
                    {roleLabel}
                  </span>
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-ink-muted shrink-0" aria-hidden="true" />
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

      {/* Ctrl+K Quick Command Palette Modal */}
      {cmdOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Chuyển nhanh trang quản trị"
          className="fixed inset-0 z-modal flex items-start justify-center pt-[max(1rem,calc(env(safe-area-inset-top,0px)+1rem))] sm:pt-[11vh] px-3 sm:px-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] bg-[#0B1324]/55 backdrop-blur-[4px]"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="ss-dropdown-enter w-full max-w-lg max-h-[calc(100dvh-2rem)] flex flex-col bg-surface border border-[#0B1324]/[0.12] rounded-2xl shadow-[0_32px_64px_-16px_rgba(11,19,36,0.32)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleCmdKeyDown}
          >
            <div className="flex items-center gap-2.5 px-3.5 sm:px-4 py-2.5 sm:py-3 border-b border-line shrink-0">
              <Search className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={cmdQuery}
                onChange={(e) => {
                  setCmdQuery(e.target.value);
                  setActiveIdx(0);
                }}
                placeholder="Tìm trang quản trị (VD: don hang, san pham)..."
                className="flex-1 min-w-0 text-base sm:text-sm text-ink bg-transparent border-0 focus:outline-none placeholder:text-ink-muted"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                aria-label="Đóng hộp tìm kiếm"
                className="w-10 h-10 -mr-1.5 rounded-lg inline-flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-subtle bg-transparent border-0 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <ul className="flex-1 min-h-0 max-h-80 overflow-y-auto overscroll-contain py-1.5 m-0 p-0 list-none">
              {filteredCommands.length === 0 ? (
                <li className="px-4 py-8 text-center text-xs text-ink-muted">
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
                        className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left border-0 transition-colors cursor-pointer ${
                          active
                            ? "bg-brand text-white"
                            : "bg-transparent text-ink hover:bg-surface-subtle"
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              active ? "text-white" : "text-ink-muted"
                            }`}
                            aria-hidden="true"
                          />
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold truncate">
                              {item.label}
                            </span>
                            <span
                              className={`block text-[11px] truncate ${
                                active ? "text-white/70" : "text-ink-muted"
                              }`}
                            >
                              {item.group}
                            </span>
                          </span>
                        </span>
                        {active && (
                          <CornerDownLeft className="w-3.5 h-3.5 text-white/80 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>

            <div className="px-4 py-2 border-t border-line-subtle bg-canvas flex items-center justify-between text-[11px] text-ink-muted shrink-0">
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
