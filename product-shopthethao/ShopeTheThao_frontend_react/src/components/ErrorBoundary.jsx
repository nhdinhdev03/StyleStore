import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    if (import.meta.env.DEV) {
      console.error("StyleStore ErrorBoundary caught:", error, info);
    }
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = "/";
  };

  render() {
    if (this.state.hasError) {
      const isAdminPath =
        typeof window !== "undefined" &&
        window.location.pathname.startsWith("/admin");
      return (
        <div
          data-theme={isAdminPath ? "admin" : "store"}
          className="min-h-dvh flex items-center justify-center px-4 py-16 bg-canvas text-ink"
        >
          <div className="max-w-md w-full bg-surface border border-line rounded-lg p-8 text-center shadow-ss-sm">
            <div className="w-12 h-12 mx-auto rounded-full bg-[var(--ss-danger-bg)] text-[var(--ss-danger)] flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <p className="text-xs font-mono font-bold uppercase tracking-[0.14em] text-[var(--ss-danger)]">
              Lỗi hệ thống
            </p>
            <h1 className="text-2xl font-display font-extrabold text-ink mt-1.5">
              Đã xảy ra sự cố hiển thị
            </h1>
            <p className="text-sm text-ink-secondary mt-2 leading-relaxed">
              Ứng dụng vừa gặp lỗi ngoài ý muốn. Bạn có thể tải lại trang để tiếp tục mua sắm an toàn.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-6 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-sm bg-brand text-ink-inverse text-sm font-semibold hover:bg-brand-hover border-0"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              Tải lại trang chủ
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
