import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from "lucide-react";
import { ADMIN_PREFIX } from "constants/routeConstants";

const ToastContext = createContext(null);

// Imperative pub-sub bridge so modules/context can trigger toasts without AntD
const listeners = new Set();
const emitToast = (payload) => {
  listeners.forEach((fn) => fn(payload));
};

export const toast = {
  show: (opts) => emitToast(opts),
  success: (title, description, duration = 4500) =>
    emitToast({ title, description, tone: "success", duration }),
  error: (title, description, duration = 5000) =>
    emitToast({ title, description, tone: "error", duration }),
  warning: (title, description, duration = 4200) =>
    emitToast({ title, description, tone: "warning", duration }),
  info: (title, description, duration = 3800) =>
    emitToast({ title, description, tone: "info", duration }),
};

const TONE_MAP = {
  success: {
    Icon: CheckCircle2,
    classes: "border-[var(--ss-success-border)] border-l-4 border-l-[var(--ss-success)] bg-[var(--ss-success-bg)] text-ink",
    iconClass: "text-[var(--ss-success)]",
  },
  error: {
    Icon: AlertCircle,
    classes: "border-[var(--ss-danger-border)] border-l-4 border-l-[var(--ss-danger)] bg-[var(--ss-danger-bg)] text-ink",
    iconClass: "text-[var(--ss-danger)]",
  },
  warning: {
    Icon: AlertTriangle,
    classes: "border-[var(--ss-warning-border)] border-l-4 border-l-[var(--ss-warning)] bg-[var(--ss-warning-bg)] text-ink",
    iconClass: "text-[var(--ss-warning)]",
  },
  info: {
    Icon: Info,
    classes: "border-line border-l-4 border-l-brand bg-surface text-ink",
    iconClass: "text-[var(--ss-info)]",
  },
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());
  const lastShownRef = useRef({ key: "", at: 0 });

  const dismiss = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    ({ title, description, tone = "info", duration = 3600 }) => {
      if (!title) return null;
      const now = Date.now();
      const dedupeKey = `${tone}|${String(title).trim()}|${String(description || "").trim()}`;
      // Skip exact duplicate notifications triggered back-to-back
      if (lastShownRef.current.key === dedupeKey && now - lastShownRef.current.at < 2500) {
        return null;
      }
      lastShownRef.current = { key: dedupeKey, at: now };

      // Clear any previous toast timers so strictly 1 notification is shown at a time
      timersRef.current.forEach((timerId) => clearTimeout(timerId));
      timersRef.current.clear();

      const id = `${now}-${Math.random().toString(36).slice(2, 7)}`;
      const theme =
        typeof window !== "undefined" &&
        window.location.pathname.startsWith(`/${ADMIN_PREFIX}`)
          ? "admin"
          : "store";
      setToasts([{ id, title, description, tone, theme }]);
      if (duration > 0) {
        const timer = setTimeout(() => dismiss(id), duration);
        timersRef.current.set(id, timer);
      }
      return id;
    },
    [dismiss]
  );

  useEffect(() => {
    listeners.add(show);
    const timers = timersRef.current;
    return () => {
      listeners.delete(show);
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, [show]);

  const api = useMemo(
    () => ({
      show,
      dismiss,
      success: (title, description) => show({ title, description, tone: "success" }),
      error: (title, description) =>
        show({ title, description, tone: "error", duration: 5000 }),
      warning: (title, description) => show({ title, description, tone: "warning" }),
      info: (title, description) => show({ title, description, tone: "info" }),
    }),
    [show, dismiss]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed top-[calc(var(--ss-header-height,56px)+var(--ss-topbar-height,0px)+12px+env(safe-area-inset-top,0px))] sm:top-20 right-3 sm:right-4 z-toast flex flex-col gap-2.5 w-[calc(100vw-1.5rem)] sm:w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      >
        <AnimatePresence initial={false}>
          {toasts.slice(-1).map((item) => {
            const cfg = TONE_MAP[item.tone] || TONE_MAP.info;
            const Icon = cfg.Icon;
            return (
              <motion.div
                key={item.id}
                data-theme={item.theme || "store"}
                role="status"
                initial={{ opacity: 0, x: 16, scale: 0.98 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 16, scale: 0.98, transition: { duration: 0.09 } }}
                transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
                className={`pointer-events-auto absolute right-0 top-0 w-full flex items-start gap-2.5 sm:gap-3 p-3 sm:p-4 rounded-md border shadow-ss-lg ${cfg.classes}`}
              >
                <Icon
                  className={`w-5 h-5 mt-0.5 shrink-0 ${cfg.iconClass}`}
                  aria-hidden="true"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] sm:text-sm font-semibold leading-snug text-ink">
                    {item.title}
                  </p>
                  {item.description && (
                    <p className="text-[11.5px] sm:text-xs text-ink-secondary mt-0.5 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Đóng thông báo"
                  className="w-7 h-7 inline-flex items-center justify-center rounded-xs text-ink-muted hover:text-ink hover:bg-surface-subtle bg-transparent border-0 shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export const useAppToast = () => {
  const ctx = useContext(ToastContext);
  return ctx || toast;
};

export default ToastProvider;
