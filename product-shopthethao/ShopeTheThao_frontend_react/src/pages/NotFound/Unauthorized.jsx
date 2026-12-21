import React from "react";
import { Link } from "react-router-dom";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { ROUTES } from "constants/routeConstants";

const Unauthorized = () => (
  <div data-theme="store" className="min-h-[65dvh] flex items-center justify-center px-4 py-16 bg-canvas">
    <div className="max-w-md w-full text-center bg-surface border border-line rounded-lg p-8 sm:p-10 shadow-ss-xs">
      <div className="w-12 h-12 mx-auto rounded-full bg-[var(--ss-danger-bg)] text-[var(--ss-danger)] flex items-center justify-center mb-4">
        <ShieldAlert className="w-6 h-6" aria-hidden="true" />
      </div>
      <p className="text-xs font-mono font-bold uppercase tracking-[0.16em] text-accent">
        Lỗi 403 · Không đủ quyền truy cập
      </p>
      <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-ink mt-1.5">
        Truy cập bị từ chối
      </h1>
      <p className="text-sm text-ink-secondary mt-2.5 leading-relaxed">
        Tài khoản của bạn cần đăng nhập hoặc có quyền phù hợp để xem trang này.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 mt-7">
        <Link
          to={ROUTES.AUTH.LOGIN}
          className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-sm bg-brand text-ink-inverse text-sm font-semibold hover:bg-brand-hover transition-colors"
        >
          Đăng nhập
        </Link>
        <Link
          to={ROUTES.HOME}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-sm bg-surface text-ink text-sm font-semibold border border-line-strong hover:border-brand transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Trang chủ
        </Link>
      </div>
    </div>
  </div>
);

export default Unauthorized;
