import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, AlertTriangle } from "lucide-react";
import { lockScroll, unlockScroll } from "utils/scrollLock";
import { trapFocus } from "utils/focusTrap";
import Button from "./Button";

const SIZE_MAX = {
  sm: "max-w-md",
  md: "max-w-xl",
  lg: "max-w-3xl",
  xl: "max-w-5xl",
};

export const Modal = ({
  open,
  onClose,
  title,
  subtitle,
  size = "md",
  footer = null,
  showClose = true,
  children,
  className = "",
  theme = undefined,
}) => {
  const dialogRef = useRef(null);
  const openerRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    openerRef.current = document.activeElement;
    lockScroll();

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onCloseRef.current?.();
      else trapFocus(dialogRef.current, e);
    };
    window.addEventListener("keydown", handleKeyDown);
    const frame = requestAnimationFrame(() => {
      dialogRef.current?.focus();
    });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", handleKeyDown);
      unlockScroll();
      if (openerRef.current && typeof openerRef.current.focus === "function") {
        openerRef.current.focus();
      }
    };
  }, [open]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          data-theme={theme}
          className="fixed inset-0 z-modal flex items-center justify-center p-2.5 sm:p-6"
          role="presentation"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-brand/50 backdrop-blur-[4px] touch-none"
            aria-hidden="true"
          />
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === "string" ? title : "Hộp thoại"}
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={[
              "relative z-10 w-full bg-surface text-ink rounded-[var(--ss-radius-md,4px)] border border-line shadow-ss-lg",
              "max-h-[calc(100dvh-1.25rem-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))] sm:max-h-[90dvh] flex flex-col overflow-hidden outline-none",
              SIZE_MAX[size] || SIZE_MAX.md,
              className,
            ].join(" ")}
          >
            {(title || showClose) && (
              <div className="flex items-start justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-line-subtle shrink-0">
                <div className="min-w-0">
                  {title && (
                    <h2
                      className={
                        theme === "store"
                          ? "ss-athletic-heading text-[26px] sm:text-[30px] text-ink leading-none tracking-[0.01em]"
                          : "text-lg font-display font-bold text-ink leading-snug"
                      }
                    >
                      {title}
                    </h2>
                  )}
                  {subtitle && (
                    <p
                      className={
                        theme === "store"
                          ? "text-[13px] text-ink-secondary mt-1.5 leading-relaxed"
                          : "text-xs text-ink-muted mt-0.5"
                      }
                    >
                      {subtitle}
                    </p>
                  )}
                </div>
                {showClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Đóng hộp thoại"
                    className="inline-flex items-center justify-center w-10 h-10 -mr-1.5 -mt-1 shrink-0 rounded-[var(--ss-control-radius,4px)] text-ink-secondary hover:text-ink hover:bg-surface-subtle bg-transparent border-0 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto overscroll-contain ss-scrollbar px-4 sm:px-6 py-4 sm:py-5">
              {children}
            </div>

            {footer && (
              <div className="px-4 sm:px-6 py-3.5 sm:py-4 pb-[max(0.875rem,env(safe-area-inset-bottom,0px))] border-t border-line-subtle bg-surface-subtle/60 flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 shrink-0">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export const ConfirmDialog = ({
  open,
  onClose,
  onConfirm,
  title = "Xác nhận thao tác",
  description = "Bạn có chắc chắn muốn thực hiện thao tác này?",
  confirmText = "Xác nhận",
  cancelText = "Hủy bỏ",
  tone = "danger",
  loading = false,
  theme = undefined,
}) => {
  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      theme={theme}
      size="sm"
      showClose={!loading}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {cancelText}
          </Button>
          <Button
            variant={tone === "danger" ? "danger" : "primary"}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmText}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-4">
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
            tone === "danger"
              ? "bg-[var(--ss-danger-bg)] text-[var(--ss-danger)]"
              : "bg-brand-soft text-brand"
          }`}
          aria-hidden="true"
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-base font-display font-bold text-ink">{title}</h3>
          <p className="text-sm text-ink-secondary mt-1.5 leading-relaxed">
            {description}
          </p>
        </div>
      </div>
    </Modal>
  );
};

export default Modal;
