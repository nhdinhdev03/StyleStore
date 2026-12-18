import React from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "constants/routeConstants";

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
  const isDark = variant === "dark";
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 rounded-sm"
    >
      <span
        className={`w-9 h-9 rounded-sm inline-flex items-center justify-center font-display font-extrabold text-sm tracking-tighter transition-transform duration-200 group-hover:scale-[1.03] ${
          isDark
            ? "bg-white text-brand shadow-ss-sm"
            : "bg-brand text-white shadow-ss-xs"
        }`}
      >
        SS
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display font-extrabold text-base sm:text-lg tracking-[-0.03em] ${
            isDark ? "text-white" : "text-ink"
          }`}
        >
          STYLE
          <span className={isDark ? "text-[#ff4d5a]" : "text-accent"}>
            STORE
          </span>
        </span>
        <span
          className={`text-[9px] font-mono uppercase tracking-[0.22em] mt-0.5 ${
            isDark ? "text-white/60" : "text-ink-muted"
          }`}
        >
          Athletic Studio
        </span>
      </span>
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
      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium tracking-[0.015em] transition-colors ${
        isDark
          ? "bg-white/[0.06] border-white/15 text-white/90"
          : "bg-surface border-line text-ink-secondary shadow-ss-xs"
      } ${className}`}
    >
      <VietnamStarIcon className="w-4 h-4" />
      <span>Hoang Sa, Truong Sa belong to Viet Nam.</span>
    </div>
  );
};

/**
 * Compact 2-Step Visual Progress Bar for Register & Forgot Password flows.
 */
export const AuthStepIndicator = ({ currentStep = 1, steps = [] }) => (
  <div
    className="flex items-center gap-2 mb-5"
    aria-label={`Bước ${currentStep} trên ${steps.length}`}
  >
    {steps.map((label, idx) => {
      const stepNum = idx + 1;
      const active = stepNum === currentStep;
      const completed = stepNum < currentStep;
      return (
        <React.Fragment key={label}>
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-6 h-6 rounded-full text-[11px] font-mono font-bold inline-flex items-center justify-center shrink-0 transition-colors ${
                active
                  ? "bg-brand text-white ring-4 ring-brand/10"
                  : completed
                  ? "bg-emerald-600 text-white"
                  : "bg-surface-subtle text-ink-muted border border-line"
              }`}
            >
              {completed ? "✓" : stepNum}
            </span>
            <span
              className={`text-xs truncate ${
                active
                  ? "font-semibold text-ink"
                  : completed
                  ? "font-medium text-emerald-700"
                  : "font-medium text-ink-muted"
              }`}
            >
              {label}
            </span>
          </div>
          {idx < steps.length - 1 && (
            <div
              className={`flex-1 h-[2px] rounded-full transition-colors ${
                completed ? "bg-emerald-500" : "bg-line"
              }`}
              aria-hidden="true"
            />
          )}
        </React.Fragment>
      );
    })}
  </div>
);
