import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";
import { ROUTES } from "constants/routeConstants";

const NotFound = () => (
  <div data-theme="store" className="min-h-[65dvh] flex items-center justify-center px-4 py-16 bg-canvas">
    <div className="max-w-md w-full text-center bg-surface border border-line rounded-lg p-8 sm:p-10 shadow-ss-xs">
      <div className="w-12 h-12 mx-auto rounded-full bg-surface-subtle text-ink flex items-center justify-center mb-4">
        <Compass className="w-6 h-6" aria-hidden="true" />
      </div>
      <p className="text-xs font-mono font-bold uppercase tracking-[0.16em] text-accent">
        Lỗi 404
      </p>
      <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-ink mt-1.5">
        Không tìm thấy trang
      </h1>
      <p className="text-sm text-ink-secondary mt-2.5 leading-relaxed">
        Đường dẫn bạn truy cập không tồn tại hoặc đã được di chuyển sang địa chỉ khác.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 mt-7">
        <Link
          to={ROUTES.HOME}
          className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-sm bg-brand text-ink-inverse text-sm font-semibold hover:bg-brand-hover transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Về trang chủ
        </Link>
        <Link
          to="/products"
          className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-sm bg-surface text-ink text-sm font-semibold border border-line-strong hover:border-brand transition-colors"
        >
          Xem sản phẩm
        </Link>
      </div>
    </div>
  </div>
);

export default NotFound;
