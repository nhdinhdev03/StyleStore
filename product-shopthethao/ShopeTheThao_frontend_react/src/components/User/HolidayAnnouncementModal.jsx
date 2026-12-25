import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import axiosClient from "api/global/axiosClient";
import AnnouncementStage, { hasBuiltInCloseControl } from "components/common/AnnouncementStage";
import { getPopupSizeConfig } from "constants/announcementPresets";
import { ADMIN_PREFIX } from "constants/routeConstants";
import { lockScroll, unlockScroll } from "utils/scrollLock";
import { isExternalHttpUrl, sanitizeCtaUrl } from "utils/urlSanitizer";

const EXCLUDED_PREFIXES = [
  `/${ADMIN_PREFIX}`,
  "/login",
  "/verify-otp",
  "/auth",
  "/register",
  "/forgotpassword",
  "/otp",
  "/oauth2",
  "/403",
];

const isExcludedPath = (pathname = "") => {
  const lower = String(pathname || "").toLowerCase();
  return EXCLUDED_PREFIXES.some((prefix) => lower.startsWith(prefix));
};

const getTodayKey = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const getRevisionTag = (item) =>
  `${item?.id || "0"}_${item?.updatedAt || "v1"}`;

const hasSeenAnnouncement = (item) => {
  if (!item?.id) return true;
  const rev = getRevisionTag(item);
  const todayKey = `ss_announce_hide_day_${rev}_${getTodayKey()}`;
  try {
    if (localStorage.getItem(todayKey) === "1") return true;
    const freq = String(item.displayFrequency || "ONCE_PER_SESSION").toUpperCase();
    if (freq === "EVERY_VISIT") return false;
    if (freq === "ONCE_PER_DAY") {
      return localStorage.getItem(`ss_announce_seen_day_${rev}_${getTodayKey()}`) === "1";
    }
    return sessionStorage.getItem(`ss_announce_seen_sess_${rev}`) === "1";
  } catch {
    return false;
  }
};

const markSeenAnnouncement = (item, hideForToday = false) => {
  if (!item?.id) return;
  const rev = getRevisionTag(item);
  try {
    if (hideForToday) {
      localStorage.setItem(`ss_announce_hide_day_${rev}_${getTodayKey()}`, "1");
    }
    const freq = String(item.displayFrequency || "ONCE_PER_SESSION").toUpperCase();
    if (freq === "ONCE_PER_DAY") {
      localStorage.setItem(`ss_announce_seen_day_${rev}_${getTodayKey()}`, "1");
    } else if (freq === "ONCE_PER_SESSION") {
      sessionStorage.setItem(`ss_announce_seen_sess_${rev}`, "1");
    }
  } catch {
    // Ignore storage quota / private mode restrictions
  }
};

const HolidayAnnouncementModal = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [announcement, setAnnouncement] = useState(null);
  const [open, setOpen] = useState(false);
  const lastVisitPathRef = useRef(null);
  const abortRef = useRef(null);

  const excluded = isExcludedPath(location.pathname);

  const fetchActiveAnnouncement = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    axiosClient
      .get("/announcements/active", { signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return;
        if (res?.status === 200 && res?.data?.id) {
          setAnnouncement(res.data);
        } else {
          setAnnouncement(null);
          setOpen(false);
        }
      })
      .catch((err) => {
        if (
          !controller.signal.aborted &&
          err?.name !== "CanceledError" &&
          err?.code !== "ERR_CANCELED"
        ) {
          setAnnouncement(null);
          setOpen(false);
        }
      });
  }, []);

  // Fetch active announcement on entering storefront routes (especially home /) and when Admin updates it
  useEffect(() => {
    if (excluded) {
      setOpen(false);
      lastVisitPathRef.current = null;
      return undefined;
    }

    fetchActiveAnnouncement();
    const onUpdated = () => {
      lastVisitPathRef.current = null;
      fetchActiveAnnouncement();
    };
    const onStorage = (e) => {
      if (e.key === "stylestore_announcements_updated") onUpdated();
    };
    let channel = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        channel = new BroadcastChannel("stylestore_announcements");
        channel.onmessage = onUpdated;
      } catch {
        channel = null;
      }
    }
    window.addEventListener("announcements-updated", onUpdated);
    window.addEventListener("ss:be-reconnected", onUpdated);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("announcements-updated", onUpdated);
      window.removeEventListener("ss:be-reconnected", onUpdated);
      window.removeEventListener("storage", onStorage);
      if (channel) channel.close();
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, [excluded, location.pathname, fetchActiveAnnouncement]);

  useEffect(() => {
    if (excluded || !announcement) {
      setOpen(false);
      return undefined;
    }

    const scope = String(announcement.displayScope || "HOME_ONLY").toUpperCase();
    const isHome = location.pathname === "/";
    const scopeMatches = scope === "ALL_STOREFRONT" ? true : isHome;

    if (!scopeMatches) {
      lastVisitPathRef.current = null;
      setOpen(false);
      return undefined;
    }

    const visitSig = `${location.pathname}__${getRevisionTag(announcement)}`;
    if (lastVisitPathRef.current === visitSig) return undefined;
    lastVisitPathRef.current = visitSig;

    if (!hasSeenAnnouncement(announcement)) {
      const timer = setTimeout(() => setOpen(true), 280);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [excluded, announcement, location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    lockScroll();
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        markSeenAnnouncement(announcement, false);
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      unlockScroll();
    };
  }, [open, announcement]);

  if (!open || !announcement || excluded) return null;

  const handleClose = (hideForToday = false) => {
    markSeenAnnouncement(announcement, hideForToday);
    setOpen(false);
  };

  const handleCtaClick = (targetUrl) => {
    markSeenAnnouncement(announcement, false);
    setOpen(false);
    const safeUrl = sanitizeCtaUrl(targetUrl, "");
    if (!safeUrl) return;
    if (isExternalHttpUrl(safeUrl)) {
      window.open(safeUrl, "_blank", "noopener,noreferrer");
    } else {
      navigate(safeUrl);
    }
  };

  const sizeConfig = getPopupSizeConfig(announcement.popupSize);
  const isCustomCode =
    String(announcement.renderMode || "TEMPLATE").toUpperCase() === "CUSTOM_CODE";
  const isFullViewport = isCustomCode && sizeConfig.value === "FULLSCREEN";
  const customHasOwnClose =
    isCustomCode &&
    hasBuiltInCloseControl(announcement.customHtml, announcement.customJs);

  // Full-Viewport Free Canvas Mode for Custom HTML/CSS/JS — ZERO outer dark box, ZERO duplicate close button
  if (isFullViewport) {
    return (
      <div
        data-theme="store"
        role="dialog"
        aria-modal="true"
        aria-label={announcement.title || announcement.name || "Thông báo sự kiện"}
        className="fixed inset-0 z-[1200] bg-transparent"
      >
        <div className="w-full h-screen h-dvh pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)]">
          <AnnouncementStage
            announcement={announcement}
            fullViewport
            onCtaClick={handleCtaClick}
            onRequestClose={(hideForToday = false) => handleClose(Boolean(hideForToday))}
          />
        </div>

        {/* Guaranteed parent escape hatch so custom HTML can never trap the visitor */}
        <button
          type="button"
          onClick={() => handleClose(false)}
          aria-label="Đóng thông báo"
          className="fixed top-[calc(0.75rem+env(safe-area-inset-top,0px))] right-3.5 z-[1220] w-9 h-9 rounded-full bg-black/65 hover:bg-black/90 text-white border border-white/25 inline-flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        {/* Discreet detached floating escape hatch — only shown if custom artwork has no built-in close control */}
        {!customHasOwnClose && (
          <div className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] right-4 z-[1210] inline-flex flex-wrap items-center gap-x-3 gap-y-1 max-w-[calc(100vw-2rem)] px-3.5 py-2 rounded-full bg-black/70 backdrop-blur-md border border-white/15 text-xs text-white/90 shadow-lg">
            <button
              type="button"
              onClick={() => handleClose(true)}
              className="text-white/80 hover:text-white underline-offset-2 hover:underline bg-transparent border-0 py-1 px-0.5 cursor-pointer"
            >
              Không hiện hôm nay
            </button>
            <span className="w-px h-3 bg-white/25" aria-hidden="true" />
            <button
              type="button"
              onClick={() => handleClose(false)}
              className="inline-flex items-center gap-1 text-white font-semibold hover:text-white/90 bg-transparent border-0 py-1 px-0.5 cursor-pointer"
            >
              <span>Đóng</span>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      data-theme="store"
      role="dialog"
      aria-modal="true"
      aria-label={announcement.title || announcement.name || "Thông báo sự kiện"}
      className="fixed inset-0 z-[1200] flex items-center justify-center pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] px-2.5 sm:p-5"
    >
      {/* Backdrop */}
      <div
        onClick={() => handleClose(false)}
        className="fixed inset-0 bg-black/75 touch-none"
        aria-hidden="true"
      />

      {/* Frameless Canvas + Detached Floating Control Pill */}
      <div
        className={`relative z-10 w-full ${sizeConfig.widthClass} max-h-[calc(100dvh-1.5rem-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))] flex flex-col items-center gap-2.5 sm:gap-3`}
      >
        <div
          className={`relative w-full ${
            customHasOwnClose
              ? "max-h-[calc(100dvh-2rem-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))]"
              : "max-h-[calc(100dvh-5.5rem-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))]"
          } flex flex-col rounded-2xl overflow-hidden shadow-2xl ${
            isCustomCode
              ? "bg-transparent"
              : "bg-surface-dark border border-white/15"
          }`}
        >
          {/* Only render outer X for built-in TEMPLATE mode so Custom HTML cards never get double X buttons */}
          {!isCustomCode && (
            <button
              type="button"
              onClick={() => handleClose(false)}
              aria-label="Đóng thông báo"
              className="absolute top-2.5 right-2.5 sm:top-3.5 sm:right-3.5 z-30 w-10 h-10 rounded-full bg-black/70 hover:bg-black/90 text-white border border-white/30 inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain -webkit-overflow-scrolling-touch">
            <AnnouncementStage
              announcement={announcement}
              onCtaClick={handleCtaClick}
              onRequestClose={(hideForToday = false) => handleClose(Boolean(hideForToday))}
              iframeHeight={sizeConfig.defaultHeight}
              maxIframeHeight={
                typeof window !== "undefined"
                  ? Math.max(
                      300,
                      Math.round(
                        window.innerHeight * (customHasOwnClose ? 0.86 : 0.76)
                      )
                    )
                  : undefined
              }
            />
          </div>
        </div>

        {/* Sleek Detached Control Pill — hidden when imported custom HTML already provides its own close controls */}
        {!customHasOwnClose && (
          <div className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 max-w-full px-4 py-1.5 rounded-full bg-black/75 backdrop-blur-md border border-white/15 text-xs text-white/90 shadow-lg shrink-0">
            <button
              type="button"
              onClick={() => handleClose(true)}
              className="text-white/80 hover:text-white underline-offset-2 hover:underline bg-transparent border-0 py-1 px-0.5 cursor-pointer"
            >
              Không hiển thị lại hôm nay
            </button>
            <span className="w-px h-3 bg-white/25" aria-hidden="true" />
            <button
              type="button"
              onClick={() => handleClose(false)}
              className="inline-flex items-center gap-1 text-white font-semibold hover:text-white/90 bg-transparent border-0 py-1 px-0.5 cursor-pointer"
            >
              <span>Đóng</span>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default HolidayAnnouncementModal;
