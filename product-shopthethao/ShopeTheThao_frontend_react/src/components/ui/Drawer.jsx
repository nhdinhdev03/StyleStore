import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { lockScroll, unlockScroll } from "utils/scrollLock";
import { trapFocus } from "utils/focusTrap";

export const Drawer = ({
  open,
  onClose,
  title,
  subtitle,
  placement = "right",
  widthClass = "w-full max-w-[400px]",
  footer = null,
  theme = "store",
  children,
}) => {
  const panelRef = useRef(null);
  const openerRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    openerRef.current = document.activeElement;
    lockScroll();

    const onKeyDown = (e) => {
      if (e.key === "Escape") onCloseRef.current?.();
      else trapFocus(panelRef.current, e);
    };
    window.addEventListener("keydown", onKeyDown);
    const frame = requestAnimationFrame(() => panelRef.current?.focus());

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      unlockScroll();
      openerRef.current?.focus?.();
    };
  }, [open]);

  if (typeof document === "undefined") return null;

  const isLeft = placement === "left";
  const isBottom = placement === "bottom";

  const motionProps = isBottom
    ? {
        initial: { y: "100%" },
        animate: { y: 0 },
        exit: { y: "100%" },
      }
    : {
        initial: { x: isLeft ? "-100%" : "100%" },
        animate: { x: 0 },
        exit: { x: isLeft ? "-100%" : "100%" },
      };

  const positionClass = isBottom
    ? "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-xl"
    : isLeft
    ? `inset-y-0 left-0 h-dvh ${widthClass}`
    : `inset-y-0 right-0 h-dvh ${widthClass}`;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div data-theme={theme} className="fixed inset-0 z-drawer" role="presentation">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-brand/50 backdrop-blur-[4px] touch-none"
            aria-hidden="true"
          />
          <motion.aside
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === "string" ? title : "Ngăn điều hướng"}
            {...motionProps}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className={`fixed z-10 bg-surface text-ink shadow-ss-lg flex flex-col outline-none ${positionClass}`}
          >
            <div
              className={`flex items-center justify-between gap-3 px-4 sm:px-5 pb-3.5 sm:pb-4 border-b border-line shrink-0 ${
                isBottom
                  ? "pt-3.5 sm:pt-4"
                  : "pt-[calc(0.875rem+env(safe-area-inset-top,0px))] sm:pt-4"
              }`}
            >
              <div className="min-w-0">
                {title && (
                  <h2 className="text-base font-display font-bold text-ink truncate">
                    {title}
                  </h2>
                )}
                {subtitle && (
                  <p className="text-xs text-ink-muted mt-0.5 truncate">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng"
                className="inline-flex items-center justify-center w-10 h-10 -mr-1.5 rounded-[var(--ss-control-radius,4px)] text-ink-secondary hover:text-ink hover:bg-surface-subtle bg-transparent border-0 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain ss-scrollbar px-4 sm:px-5 py-3.5 sm:py-4">{children}</div>

            {footer && (
              <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-t border-line bg-surface shrink-0 ss-safe-bottom">
                {footer}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default Drawer;
