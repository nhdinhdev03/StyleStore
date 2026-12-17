import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, LogIn, ShieldAlert } from "lucide-react";
import authApi from "api/Admin/Auth/auth";
import { ROUTES } from "constants/routeConstants";

const UserNotFound = () => {
  const navigate = useNavigate();

  const handleSwitchAccount = async () => {
    try {
      await authApi.logout();
    } catch {
      // Fallback cleanup handled by authApi.logout
    }
    navigate(ROUTES.AUTH.LOGIN, { replace: true });
  };

  return (
    <div className="min-h-[65dvh] flex items-center justify-center px-4 py-16 bg-canvas">
      <div className="max-w-md w-full text-center bg-surface border border-line rounded-lg p-8 sm:p-10 shadow-ss-xs">
        <div className="w-12 h-12 mx-auto rounded-full bg-[var(--ss-danger-bg)] text-[var(--ss-danger)] flex items-center justify-center mb-4">
          <ShieldAlert className="w-6 h-6" aria-hidden="true" />
        </div>
        <p className="text-xs font-mono font-bold uppercase tracking-[0.16em] text-accent">
          Lỗi 403 · Khu vực quản trị
        </p>
        <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-ink mt-1.5">
          Không có quyền truy cập
        </h1>
        <p className="text-sm text-ink-secondary mt-2.5 leading-relaxed">
          Tài khoản hiện tại không có quyền truy cập vào trang quản trị. Vui lòng quay lại cửa hàng hoặc đăng nhập bằng tài khoản quản trị viên.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 mt-7">
          <Link
            to={ROUTES.HOME}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-sm bg-brand text-ink-inverse text-sm font-semibold hover:bg-brand-hover transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Về trang chủ
          </Link>
          <button
            type="button"
            onClick={handleSwitchAccount}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-sm bg-surface text-ink text-sm font-semibold border border-line-strong hover:border-brand transition-colors"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            Đổi tài khoản
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserNotFound;
