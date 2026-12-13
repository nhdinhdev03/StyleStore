import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  LogOut,
  UserCircle,
  ExternalLink,
  ChevronDown,
} from "lucide-react";
import { message } from "antd";
import { useAuth } from "hooks/useAuth";
import uploadApi from "api/service/uploadApi";
import { ROUTES } from "constants/routeConstants";
import { Dropdown } from "components/ui";
import NotificationDropdown from "components/Admin/Notifications/NotificationDropdown";

const AdminHeader = ({ collapsed, isMobile, onToggleSidebar }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    message.success("Đã đăng xuất khỏi trang quản trị.");
    navigate(ROUTES.AUTH.LOGIN);
  };

  const avatarSrc = user?.image ? uploadApi.get(user.image) : "";

  return (
    <header className="sticky top-0 z-header h-16 bg-surface border-b border-line px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={collapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"}
          className="w-10 h-10 rounded-sm border border-line bg-surface hover:bg-surface-subtle text-ink inline-flex items-center justify-center transition-colors shrink-0"
        >
          {isMobile ? (
            <Menu className="w-4 h-4" aria-hidden="true" />
          ) : collapsed ? (
            <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
          )}
        </button>

        <div className="hidden sm:block min-w-0">
          <p className="text-xs font-mono uppercase tracking-[0.1em] text-ink-muted">
            Hệ thống quản trị StyleStore
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <Link
          to={ROUTES.HOME}
          className="hidden sm:inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-sm border border-line bg-canvas text-xs font-semibold text-ink-secondary hover:text-ink hover:border-brand transition-colors"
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
              className="inline-flex items-center gap-2 min-h-[40px] pl-1.5 pr-2.5 rounded-sm border border-line bg-surface hover:border-brand transition-colors"
            >
              <span className="w-7 h-7 rounded-full bg-brand text-ink-inverse text-xs font-bold inline-flex items-center justify-center overflow-hidden shrink-0">
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt={user?.fullname || "Admin"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (user?.fullname || user?.id || "A").slice(0, 1).toUpperCase()
                )}
              </span>
              <span className="hidden md:block text-xs font-semibold text-ink max-w-[120px] truncate">
                {user?.fullname || user?.id || "Quản trị viên"}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
            </button>
          )}
        >
          {({ close }) => (
            <div className="py-1">
              <div className="px-3.5 py-2 border-b border-line-subtle">
                <p className="text-sm font-semibold text-ink truncate">
                  {user?.fullname || user?.id || "Quản trị viên"}
                </p>
                <p className="text-xs text-ink-muted truncate">{user?.email || ""}</p>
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
                className="w-full flex items-center gap-2 px-3.5 py-2 text-sm text-[var(--ss-danger)] hover:bg-[var(--ss-danger-bg)] bg-transparent border-0 text-left transition-colors"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                Đăng xuất
              </button>
            </div>
          )}
        </Dropdown>
      </div>
    </header>
  );
};

export default AdminHeader;
