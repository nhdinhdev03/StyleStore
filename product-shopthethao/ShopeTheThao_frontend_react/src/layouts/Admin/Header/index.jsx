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
import { message } from "antd";
import { useAuth } from "hooks/useAuth";
import { ROUTES, ADMIN_ROUTES } from "constants/routeConstants";
import { Dropdown } from "components/ui";
import { matchesVietnamese } from "utils/vietnameseSearch";
import { canAccessAdminRoute, getStoredRoles, isStrictAdmin } from "utils/roleManager";
import NotificationDropdown from "components/Admin/Notifications/NotificationDropdown";
import UserAvatar from "components/Admin/Accounts/UserAvatar";
import { ADMIN_NAV_GROUPS } from "../Sidebar/Sidebar";

const AdminHeader = ({ collapsed, isMobile, onToggleSidebar }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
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
      <header className="shrink-0 z-header h-16 bg-surface border-b border-line px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Left: Sidebar Toggle + Command Search Trigger */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={collapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"}
            className="w-10 h-10 rounded-sm border border-line bg-surface hover:bg-surface-subtle hover:border-brand text-ink inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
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
            className="hidden sm:inline-flex items-center justify-between gap-3 w-full max-w-xs h-10 px-3 rounded-sm border border-line bg-canvas hover:border-brand/60 hover:bg-surface text-xs text-ink-muted transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Chuyển nhanh chức năng quản trị...</span>
            </span>
            <kbd className="px-1.5 py-0.5 rounded-xs bg-surface border border-line font-mono text-[10px] font-semibold text-ink-secondary shrink-0">
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Right: Live Status, Storefront Link, Notifications, Profile */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--ss-success-bg)] border border-[var(--ss-success-border)] text-[11px] font-semibold text-[var(--ss-success)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--ss-success)]" />
            Trực tuyến
          </span>

          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            aria-label="Tìm nhanh chức năng quản trị"
            className="sm:hidden w-10 h-10 rounded-sm border border-line bg-surface text-ink inline-flex items-center justify-center cursor-pointer"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>

          <Link
            to={ROUTES.HOME}
            className="hidden md:inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-sm border border-line bg-canvas text-xs font-semibold text-ink-secondary hover:text-ink hover:border-brand transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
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
                className="inline-flex items-center gap-2 min-h-[40px] pl-1.5 pr-2.5 rounded-sm border border-line bg-surface hover:border-brand transition-colors cursor-pointer"
              >
                <UserAvatar
                  src={user?.image}
                  name={user?.fullname || user?.id || "A"}
                  size={28}
                />
                <span className="hidden md:block text-xs font-semibold text-ink max-w-[120px] truncate">
                  {user?.fullname || user?.id || "Quản trị viên"}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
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
          className="fixed inset-0 z-modal flex items-start justify-center pt-[12vh] px-4 bg-brand/55 backdrop-blur-[3px]"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-surface border border-line-strong rounded-lg shadow-ss-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleCmdKeyDown}
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-line">
              <Search className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={cmdQuery}
                onChange={(e) => {
                  setCmdQuery(e.target.value);
                  setActiveIdx(0);
                }}
                placeholder="Tìm trang quản trị (VD: don hang, san pham, nhap kho, khach hang)..."
                className="flex-1 min-w-0 text-sm text-ink bg-transparent border-0 focus:outline-none placeholder:text-ink-muted"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                aria-label="Đóng hộp tìm kiếm"
                className="w-7 h-7 rounded-xs inline-flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-subtle bg-transparent border-0 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <ul className="max-h-80 overflow-y-auto py-1.5 m-0 p-0 list-none">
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

            <div className="px-4 py-2 border-t border-line-subtle bg-canvas flex items-center justify-between text-[11px] text-ink-muted">
              <span>↑↓ di chuyển · Enter để mở · ESC để đóng</span>
              <span className="font-mono">{filteredCommands.length} mục</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AdminHeader;
