import React from "react";
import { AlertTriangle, RefreshCw, WifiOff, Home } from "lucide-react";

function isChunkLoadError(error) {
  const msg = String(error?.message || error?.name || "");
  return (
    /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module|Importing a module script failed/i.test(
      msg
    )
  );
}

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

  handleRetryCurrent = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  handleGoHome = () => {
    const isAdminPath =
      typeof window !== "undefined" &&
      window.location.pathname.startsWith("/admin");
    this.setState({ hasError: false, error: null });
    window.location.href = isAdminPath ? "/admin" : "/";
  };

  render() {
    if (this.state.hasError) {
      const isAdminPath =
        typeof window !== "undefined" &&
        window.location.pathname.startsWith("/admin");
      const isChunkError = isChunkLoadError(this.state.error);
      const isOffline =
        typeof navigator !== "undefined" && navigator.onLine === false;
      const Icon = isChunkError || isOffline ? WifiOff : AlertTriangle;

      return (
        <div
          data-theme={isAdminPath ? "admin" : "store"}
          className="min-h-dvh flex items-center justify-center px-4 py-16 bg-canvas text-ink"
        >
          <div className="max-w-md w-full bg-surface border border-line rounded-lg p-8 text-center shadow-ss-sm">
            <div className="w-12 h-12 mx-auto rounded-full bg-[var(--ss-danger-bg)] text-[var(--ss-danger)] flex items-center justify-center mb-4">
              <Icon className="w-6 h-6" aria-hidden="true" />
            </div>
            <p className="text-xs font-mono font-bold uppercase tracking-[0.14em] text-[var(--ss-danger)]">
              {isChunkError || isOffline ? "Lỗi kết nối tải trang" : "Lỗi hệ thống"}
            </p>
            <h1 className="text-2xl font-display font-extrabold text-ink mt-1.5">
              {isChunkError
                ? "Không thể tải mô-đun trang"
                : isOffline
                ? "Đang kết nối với server..."
                : "Đã xảy ra sự cố hiển thị"}
            </h1>
            <p className="text-sm text-ink-secondary mt-2 leading-relaxed">
              {isChunkError
                ? "Kết nối vừa bị gián đoạn hoặc hệ thống có bản cập nhật mới. Vui lòng tải lại trang để tiếp tục."
                : isOffline
                ? "Đang chờ kết nối mạng ổn định lại để tiếp tục."
                : isAdminPath
                ? "Trang quản trị vừa gặp lỗi ngoài ý muốn. Bạn có thể tải lại trang hiện tại để tiếp tục làm việc."
                : "Ứng dụng vừa gặp lỗi ngoài ý muốn. Bạn có thể tải lại trang để tiếp tục mua sắm an toàn."}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={this.handleRetryCurrent}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 rounded-sm bg-brand text-ink-inverse text-sm font-semibold hover:bg-brand-hover border-0 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                Thử tải lại trang
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-sm bg-surface border border-line text-ink text-sm font-semibold hover:border-ink cursor-pointer"
              >
                <Home className="w-4 h-4" aria-hidden="true" />
                {isAdminPath ? "Về quản trị" : "Về trang chủ"}
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
