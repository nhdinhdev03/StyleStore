import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Check, Info, ShieldAlert, Phone, Mail, ArrowRight, X } from "lucide-react";
import { ROUTES } from "constants/routeConstants";
import { BrandLogo } from "components/ui";

/**
 * Crisp geometric Vietnam flag emblem (red circle + 5-point gold star).
 * Uses vector SVG rather than emoji for cross-platform consistency.
 */
export const VietnamStarIcon = ({ className = "w-4 h-4" }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    <circle cx="12" cy="12" r="11" fill="#DA251D" />
    <path
      d="M12 5.4l1.55 4.78h5.03l-4.07 2.95 1.56 4.78L12 14.96l-4.07 2.95 1.56-4.78-4.07-2.95h5.03L12 5.4z"
      fill="#FFCD00"
    />
  </svg>
);

/**
 * Unified StyleStore Flagship Brand Lockup (matches Header & LoadingState).
 */
export const AuthBrandLockup = ({ variant = "light", to = ROUTES.HOME }) => {
  return (
    <Link
      to={to}
      className="inline-flex items-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 rounded-lg"
    >
      <BrandLogo size="md" variant={variant} subtitle="Athletic Studio" />
    </Link>
  );
};

/**
 * Dignified Vietnam Sovereignty Mark displayed across Authentication screens.
 */
export const SovereigntyMark = ({ variant = "light", className = "" }) => {
  const isDark = variant === "dark";
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11.5px] font-medium tracking-[0.015em] transition-colors ${
        isDark
          ? "bg-[#070D19]/70 border-white/20 text-white/95 backdrop-blur-md shadow-[0_4px_16px_rgba(0,0,0,0.28)]"
          : "bg-[#F8FAFC] border-[#0B1324]/[0.1] text-ink-secondary shadow-[0_1px_2px_rgba(11,19,36,0.04)]"
      } ${className}`}
    >
      <VietnamStarIcon className="w-3.5 h-3.5" />
      <span>Hoang Sa, Truong Sa belong to Viet Nam.</span>
    </div>
  );
};

/**
 * Subtle high-contrast notice reminding users to check Spam/Junk if OTP email isn't in Inbox.
 * Appears smoothly after `delayMs` (default 10s) so users who receive email promptly aren't interrupted.
 */
export const OtpSpamHint = ({ className = "", delayMs = 10000, resetKey = 0 }) => {
  const [visible, setVisible] = useState(delayMs <= 0);

  useEffect(() => {
    if (delayMs <= 0) {
      setVisible(true);
      return undefined;
    }
    setVisible(false);
    const timer = setTimeout(() => setVisible(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs, resetKey]);

  if (!visible) return null;

  return (
    <motion.div
      role="note"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={`flex items-start gap-2 px-3 py-2.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[12px] leading-relaxed text-[#92400E] ${className}`}
    >
      <Info className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" aria-hidden="true" />
      <span>
        Nếu chưa thấy mã trong{" "}
        <strong className="font-semibold text-[#78350F]">Hộp thư chính</strong>, vui
        lòng kiểm tra thêm mục{" "}
        <strong className="font-semibold text-[#78350F]">Thư rác (Spam / Junk)</strong>{" "}
        hoặc <strong className="font-semibold text-[#78350F]">Quảng cáo</strong>.
      </span>
    </motion.div>
  );
};

/**
 * Shared spring transition preset for Auth panels (GPU transform & opacity only).
 */
export const AUTH_PANEL_TRANSITION = {
  duration: 0.28,
  ease: [0.22, 1, 0.36, 1],
};

/**
 * Animated 2-Step Visual Progress Indicator for Register & Forgot Password flows.
 */
export const AuthStepIndicator = ({ currentStep = 1, steps = [] }) => (
  <div
    className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] mb-1"
    aria-label={`Bước ${currentStep} trên ${steps.length}`}
  >
    {steps.map((label, idx) => {
      const stepNum = idx + 1;
      const active = stepNum === currentStep;
      const completed = stepNum < currentStep;
      return (
        <React.Fragment key={label}>
          <div className="flex items-center gap-2 min-w-0">
            <motion.span
              initial={false}
              animate={{ scale: active ? 1.06 : 1 }}
              transition={{ type: "spring", stiffness: 440, damping: 28 }}
              className={`w-6 h-6 rounded-full text-[11px] font-mono font-bold inline-flex items-center justify-center shrink-0 transition-colors duration-200 ${
                active
                  ? "bg-[#0B1324] text-white shadow-[0_0_0_4px_rgba(11,19,36,0.10)]"
                  : completed
                  ? "bg-[#047857] text-white shadow-[0_2px_8px_-2px_rgba(4,120,87,0.45)]"
                  : "bg-white text-ink-muted border border-[#CBD5E1]"
              }`}
            >
              {completed ? (
                <Check className="w-3.5 h-3.5" strokeWidth={2.8} aria-hidden="true" />
              ) : (
                stepNum
              )}
            </motion.span>
            <span
              className={`text-xs truncate transition-colors duration-200 ${
                active
                  ? "font-bold text-ink"
                  : completed
                  ? "font-semibold text-[#047857]"
                  : "font-medium text-ink-muted"
              }`}
            >
              {label}
            </span>
          </div>
          {idx < steps.length - 1 && (
            <div
              className="flex-1 h-[2.5px] rounded-full bg-[#E2E8F0] overflow-hidden"
              aria-hidden="true"
            >
              <motion.div
                initial={false}
                animate={{ scaleX: completed ? 1 : 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full origin-left rounded-full bg-[#047857]"
              />
            </div>
          )}
        </React.Fragment>
      );
    })}
  </div>
);

export const ACCOUNT_RESTRICTED_CODE = "ACCOUNT_RESTRICTED";
export const ACCOUNT_RESTRICTED_FALLBACK_MSG =
  "Hiện tại tài khoản đang bị hạn chế. Vui lòng liên hệ bộ phận hỗ trợ StyleStore (Hotline: 1900 6868 hoặc Email: support@stylestore.vn) để được kiểm tra và hỗ trợ.";

export const isAccountRestrictedError = (err) => {
  const data = err?.response?.data;
  if (data?.code === ACCOUNT_RESTRICTED_CODE) return true;
  const msg = String(data?.message || "");
  return /đang bị hạn chế/i.test(msg);
};

/**
 * High-contrast inline alert rendered on auth views when an account is soft-deleted/restricted.
 * Provides direct clickable support actions (hotline, email, /contact).
 */
export const AccountRestrictedAlert = ({
  message,
  onDismiss,
  className = "",
}) => {
  const text = message || ACCOUNT_RESTRICTED_FALLBACK_MSG;
  return (
    <motion.div
      role="alert"
      aria-live="assertive"
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className={`relative bg-[#FEF2F2] border border-[#FECACA] border-l-4 border-l-[#DC2626] p-3.5 text-left ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <ShieldAlert
          className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-bold text-[#991B1B] m-0 leading-snug">
            Tài khoản hiện đang bị hạn chế
          </p>
          <p className="text-[12.5px] text-[#7F1D1D] m-0 mt-1 leading-relaxed">
            {text}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-2.5 pt-2 border-t border-[#FECACA]">
            <a
              href="tel:19006868"
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#991B1B] hover:text-[#7F1D1D] no-underline hover:underline"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Hotline: 1900 6868</span>
            </a>
            <a
              href="mailto:support@stylestore.vn"
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#991B1B] hover:text-[#7F1D1D] no-underline hover:underline"
            >
              <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>support@stylestore.vn</span>
            </a>
            <Link
              to="/contact"
              className="inline-flex items-center gap-1 text-[12px] font-bold text-[#0B1324] hover:text-[#DC2626] no-underline hover:underline"
            >
              <span>Liên hệ hỗ trợ</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Đóng thông báo"
            className="bg-transparent border-0 p-1 -m-1 text-[#991B1B]/70 hover:text-[#7F1D1D] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </motion.div>
  );
};
