import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export const Dropdown = ({
  trigger,
  align = "right",
  widthClass = "min-w-[210px]",
  children,
  className = "",
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div ref={rootRef} className={`relative inline-block ${className}`}>
      {typeof trigger === "function"
        ? trigger({ open, toggle: () => setOpen((v) => !v), close })
        : React.cloneElement(trigger, {
            onClick: (e) => {
              trigger.props?.onClick?.(e);
              setOpen((v) => !v);
            },
            "aria-expanded": open,
            "aria-haspopup": "menu",
          })}

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className={[
              "absolute top-full mt-2 z-dropdown bg-surface border border-line rounded-md shadow-ss-md py-1.5 max-w-[calc(100vw-24px)]",
              align === "left" ? "left-0" : "right-0",
              widthClass,
            ].join(" ")}
          >
            {typeof children === "function" ? children({ close }) : children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const Tooltip = ({ content, children, position = "top", className = "" }) => {
  const [visible, setVisible] = useState(false);

  if (!content) return children;

  const posClass =
    position === "bottom"
      ? "top-full left-1/2 -translate-x-1/2 mt-2"
      : "bottom-full left-1/2 -translate-x-1/2 mb-2";

  return (
    <span
      className={`relative inline-flex ${className}`}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      <AnimatePresence>
        {visible && (
          <motion.span
            role="tooltip"
            initial={{ opacity: 0, y: position === "bottom" ? -3 : 3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className={`pointer-events-none absolute z-toast whitespace-nowrap px-2.5 py-1 text-xs font-medium text-ink-inverse bg-brand rounded-xs shadow-ss-sm ${posClass}`}
          >
            {content}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
};

export default Dropdown;
