import React from "react";
import { Loader2, CheckCircle2, RefreshCw, X } from "lucide-react";
import { networkStatus, useNetworkStatus } from "utils/networkStatus";

/**
 * Calm, non-blocking loading indicator shown when requests are waiting for
 * or reconnecting to the backend server. Hidden automatically once healthy.
 */
export const ConnectionBanner = ({ variant = "store" }) => {
  const { status, checking, justReconnected, dismissed } = useNetworkStatus();
  const isAdmin = variant === "admin";

  if (justReconnected && status === "online") {
    if (!isAdmin) {
      return (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[calc(var(--ss-header-height,56px)+var(--ss-topbar-height,0px)+8px+env(safe-area-inset-top,0px))] right-3 lg:top-auto lg:bottom-[calc(1.5rem+env(safe-area-inset-bottom,0px))] lg:right-6 z-[1090] max-w-[min(320px,calc(100vw-1.5rem))] border border-[#10B981]/35 bg-[#064E3B]/95 backdrop-blur-md text-white px-3.5 py-2 shadow-ss-lg flex items-center gap-2 text-xs font-medium"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 text-[#6EE7B7]" aria-hidden="true" />
          <span>Đã kết nối với server.</span>
        </div>
      );
    }
    return (
      <div
        role="status"
        aria-live="polite"
        className="w-full shrink-0 border-b border-[#A7F3D0] bg-[#ECFDF5] text-[#047857] px-4 sm:px-6"
      >
        <div className="max-w-[1600px] mx-auto py-1.5 flex items-center justify-center gap-2 text-xs font-medium">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Đã kết nối với server.</span>
        </div>
      </div>
    );
  }

  if (status === "online") return null;
  if (status === "degraded" && dismissed) return null;

  // Storefront: compact chip clears mobile sticky checkout/cart bars & Feedback FAB; desktop stays bottom-right
  if (!isAdmin) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed top-[calc(var(--ss-header-height,56px)+var(--ss-topbar-height,0px)+8px+env(safe-area-inset-top,0px))] right-3 lg:top-auto lg:bottom-[calc(1.5rem+env(safe-area-inset-bottom,0px))] lg:right-6 z-[1090] max-w-[min(340px,calc(100vw-1.5rem))] border border-white/15 bg-[#111216]/95 backdrop-blur-md text-white px-3.5 py-2.5 shadow-ss-lg"
      >
        <div className="flex items-center gap-2.5 text-xs">
          <Loader2
            className="w-4 h-4 shrink-0 animate-spin text-white/90"
            aria-hidden="true"
          />
          <span className="font-medium tracking-wide text-white/95 truncate">
            Đang kết nối với server...
          </span>
          <button
            type="button"
            disabled={checking}
            onClick={() => networkStatus.probeNow({ force: true })}
            aria-label="Thử kết nối lại với server"
            title="Thử kết nối lại"
            className="ml-0.5 w-8 h-8 inline-flex items-center justify-center bg-white/10 hover:bg-white/20 text-white border-0 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${checking ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    );
  }

  // Admin: calm slim loading strip directly below AdminHeader
  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full shrink-0 border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] px-4 sm:px-6"
    >
      <div className="max-w-[1600px] mx-auto py-2 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <Loader2
            className="w-3.5 h-3.5 shrink-0 animate-spin text-[#0F172A]"
            aria-hidden="true"
          />
          <span className="font-medium truncate">
            Đang kết nối với server...
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={checking}
            onClick={() => networkStatus.probeNow({ force: true })}
            className="inline-flex items-center gap-1.5 min-h-[28px] px-2.5 text-[11px] font-semibold rounded-md bg-white border border-[#CBD5E1] text-[#334155] hover:bg-[#F1F5F9] transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3 h-3 ${checking ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Thử lại
          </button>
          {status === "degraded" && (
            <button
              type="button"
              onClick={() => networkStatus.dismissBanner()}
              aria-label="Ẩn thông báo tạm thời"
              className="w-6 h-6 inline-flex items-center justify-center rounded-md bg-transparent border-0 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ConnectionBanner;
