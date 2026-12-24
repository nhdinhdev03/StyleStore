import React, { useState } from "react";
import * as SeparatorPrimitive from "@radix-ui/react-separator";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  Inbox,
  Loader2,
  X,
  ZoomIn,
} from "lucide-react";
import { cn } from "utils/cn";

export const Separator = React.forwardRef(
  ({ className, orientation = "horizontal", decorative = true, ...props }, ref) => (
    <SeparatorPrimitive.Root
      ref={ref}
      decorative={decorative}
      orientation={orientation}
      className={cn(
        "shrink-0 bg-[#e4e4e7]",
        orientation === "horizontal" ? "h-[1px] w-full" : "h-full w-[1px]",
        className
      )}
      {...props}
    />
  )
);
Separator.displayName = "Separator";

export const Divider = ({
  children,
  orientation = "center",
  dashed = false,
  type = "horizontal",
  className,
  style,
}) => {
  if (type === "vertical") {
    return (
      <span
        style={style}
        className={cn("inline-block h-3.5 w-[1px] bg-[#e4e4e7] mx-1.5 align-middle", className)}
      />
    );
  }
  if (!children) {
    return (
      <div
        role="separator"
        style={style}
        className={cn(
          "w-full h-0 border-0 border-t border-[#e4e4e7] my-4",
          dashed ? "border-dashed" : "border-solid",
          className
        )}
      />
    );
  }
  return (
    <div
      style={style}
      className={cn("flex items-center gap-3 my-4 text-xs font-medium text-[#71717a]", className)}
    >
      {orientation !== "left" && (
        <span
          className={cn(
            "flex-1 h-0 border-0 border-t border-[#e4e4e7]",
            dashed ? "border-dashed" : "border-solid"
          )}
        />
      )}
      <span className="shrink-0">{children}</span>
      {orientation !== "right" && (
        <span
          className={cn(
            "flex-1 h-0 border-0 border-t border-[#e4e4e7]",
            dashed ? "border-dashed" : "border-solid"
          )}
        />
      )}
    </div>
  );
};

const ALERT_STYLES = {
  info: {
    wrap: "bg-[#fafafa] border-[#e4e4e7] text-[#09090b]",
    icon: "text-[#52525b]",
    Icon: Info,
  },
  success: {
    wrap: "bg-[#f0fdf4] border-[#bbf7d0] text-[#14532d]",
    icon: "text-[#16a34a]",
    Icon: CheckCircle2,
  },
  warning: {
    wrap: "bg-[#fffbeb] border-[#fde68a] text-[#78350f]",
    icon: "text-[#d97706]",
    Icon: AlertTriangle,
  },
  error: {
    wrap: "bg-[#fef2f2] border-[#fecaca] text-[#7f1d1d]",
    icon: "text-[#dc2626]",
    Icon: AlertCircle,
  },
};

export const Alert = ({
  type = "info",
  message,
  description,
  showIcon = false,
  icon,
  action,
  closable = false,
  onClose,
  className,
  style,
}) => {
  const [closed, setClosed] = useState(false);
  if (closed) return null;
  const cfg = ALERT_STYLES[type] || ALERT_STYLES.info;
  const Icon = cfg.Icon;
  return (
    <div
      role="alert"
      style={style}
      className={cn(
        "flex items-start gap-2.5 rounded-lg border border-solid px-3.5 py-3 text-[13px] leading-relaxed",
        cfg.wrap,
        className
      )}
    >
      {(showIcon || icon) && (
        <span className={cn("mt-0.5 shrink-0 inline-flex", cfg.icon)}>
          {icon || <Icon className="w-4 h-4" aria-hidden="true" />}
        </span>
      )}
      <div className="flex-1 min-w-0">
        {message && <div className="font-medium leading-snug">{message}</div>}
        {description && (
          <div className={cn("text-xs opacity-90", message && "mt-1")}>{description}</div>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
      {closable && (
        <button
          type="button"
          onClick={() => {
            setClosed(true);
            onClose?.();
          }}
          aria-label="Đóng thông báo"
          className="bg-transparent border-0 p-0.5 text-current opacity-60 hover:opacity-100 cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};

export const Spin = ({
  spinning = true,
  size = "default",
  tip,
  children,
  className,
}) => {
  const iconSize = size === "small" ? "w-4 h-4" : size === "large" ? "w-7 h-7" : "w-5 h-5";
  const spinner = (
    <div className="flex flex-col items-center justify-center gap-2 text-[#71717a]">
      <Loader2 className={cn(iconSize, "animate-spin text-[#18181b]")} aria-hidden="true" />
      {tip && <span className="text-xs font-medium">{tip}</span>}
    </div>
  );

  if (!children) {
    return spinning ? (
      <div className={cn("inline-flex items-center justify-center", className)}>
        {spinner}
      </div>
    ) : null;
  }

  return (
    <div className={cn("relative", className)}>
      <div className={cn(spinning && "opacity-50 pointer-events-none transition-opacity")}>
        {children}
      </div>
      {spinning && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/40 backdrop-blur-[1px] z-10">
          {spinner}
        </div>
      )}
    </div>
  );
};

export const Empty = ({
  description = "Không có dữ liệu",
  image,
  children,
  className,
}) => (
  <div
    className={cn(
      "flex flex-col items-center justify-center text-center py-8 px-4 text-[#71717a]",
      className
    )}
  >
    {image === null ? null : image && typeof image !== "string" ? (
      <div className="mb-2.5">{image}</div>
    ) : (
      <div className="w-11 h-11 rounded-full bg-[#f4f4f5] border border-solid border-[#e4e4e7] inline-flex items-center justify-center mb-3">
        <Inbox className="w-5 h-5 text-[#a1a1aa]" aria-hidden="true" />
      </div>
    )}
    {description !== false && (
      <div className="text-[13px] font-medium text-[#71717a]">{description}</div>
    )}
    {children && <div className="mt-3">{children}</div>}
  </div>
);
Empty.PRESENTED_IMAGE_SIMPLE = null;

export const Typography = {
  Text: ({
    strong = false,
    type,
    code = false,
    delete: strike = false,
    italic = false,
    ellipsis = false,
    className,
    style,
    children,
    ...props
  }) => {
    const colorCls =
      type === "secondary"
        ? "text-[#71717a]"
        : type === "danger"
        ? "text-[#dc2626]"
        : type === "success"
        ? "text-[#15803d]"
        : type === "warning"
        ? "text-[#b45309]"
        : "";
    if (code) {
      return (
        <code
          style={style}
          className={cn(
            "px-1.5 py-0.5 rounded bg-[#f4f4f5] border border-solid border-[#e4e4e7] font-mono text-[12px] text-[#09090b]",
            className
          )}
          {...props}
        >
          {children}
        </code>
      );
    }
    return (
      <span
        style={style}
        className={cn(
          strong && "font-semibold",
          italic && "italic",
          strike && "line-through",
          ellipsis && "truncate block",
          colorCls,
          className
        )}
        {...props}
      >
        {children}
      </span>
    );
  },
  Title: ({ level = 4, className, style, children, ...props }) => {
    const TagName = `h${Math.min(5, Math.max(1, level))}`;
    const sizeCls = {
      1: "text-3xl font-bold",
      2: "text-2xl font-bold",
      3: "text-xl font-semibold",
      4: "text-lg font-semibold",
      5: "text-base font-semibold",
    }[level];
    return (
      <TagName
        style={style}
        className={cn("m-0 tracking-tight text-[#09090b]", sizeCls, className)}
        {...props}
      >
        {children}
      </TagName>
    );
  },
  Paragraph: ({ className, style, children, ...props }) => (
    <p
      style={style}
      className={cn("text-[13px] leading-relaxed text-[#52525b] m-0", className)}
      {...props}
    >
      {children}
    </p>
  ),
};

export const Descriptions = ({
  title,
  bordered = false,
  column = 2,
  size = "default",
  items,
  children,
  className,
  labelStyle,
}) => {
  const cols = typeof column === "number" ? column : column?.md || column?.sm || 2;
  const list = Array.isArray(items)
    ? items
    : React.Children.toArray(children)
        .filter(React.isValidElement)
        .map((ch, idx) => ({
          key: ch.key || idx,
          label: ch.props.label,
          span: ch.props.span || 1,
          children: ch.props.children,
        }));

  return (
    <div className={cn("w-full", className)}>
      {title && (
        <div className="text-[14px] font-semibold text-[#09090b] mb-2.5">{title}</div>
      )}
      <div
        className={cn(
          "grid",
          bordered
            ? "rounded-lg border border-solid border-[#e4e4e7] overflow-hidden divide-y divide-[#f4f4f5]"
            : "gap-y-2.5 gap-x-4"
        )}
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
        }}
      >
        {list.map((item, i) => (
          <div
            key={item.key ?? i}
            style={{
              gridColumn: item.span ? `span ${Math.min(cols, item.span)} / span ${Math.min(cols, item.span)}` : undefined,
            }}
            className={cn(
              "min-w-0",
              bordered
                ? "flex flex-col sm:flex-row bg-white"
                : "flex flex-col gap-0.5"
            )}
          >
            <div
              style={labelStyle}
              className={cn(
                "text-xs font-medium text-[#71717a] shrink-0",
                bordered &&
                  cn(
                    "bg-[#fafafa] sm:w-[150px] border-0 sm:border-r border-solid border-[#f4f4f5]",
                    size === "small" ? "px-3 py-2" : "px-4 py-2.5"
                  )
              )}
            >
              {item.label}
            </div>
            <div
              className={cn(
                "text-[13px] text-[#09090b] min-w-0 break-words flex-1",
                bordered && (size === "small" ? "px-3 py-2" : "px-4 py-2.5")
              )}
            >
              {item.children}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
Descriptions.Item = ({ children }) => children || null;

// Responsive 24-col Row / Col powered by CSS grid/flex without AntD
const RowContext = React.createContext({ gutterX: 0, gutterY: 0 });

export const Row = ({
  gutter = 0,
  align,
  justify,
  wrap = true,
  className,
  style,
  children,
  ...props
}) => {
  const gx = Array.isArray(gutter)
    ? typeof gutter[0] === "object"
      ? gutter[0].sm || gutter[0].xs || 12
      : gutter[0]
    : typeof gutter === "object"
    ? gutter.sm || gutter.xs || 12
    : Number(gutter) || 0;
  const gy = Array.isArray(gutter) ? Number(gutter[1]) || 0 : 0;

  return (
    <RowContext.Provider value={{ gutterX: gx, gutterY: gy }}>
      <div
        className={cn(
          "flex w-full min-w-0",
          wrap ? "flex-wrap" : "flex-nowrap",
          align === "middle" && "items-center",
          align === "bottom" && "items-end",
          align === "top" && "items-start",
          justify === "space-between" && "justify-between",
          justify === "center" && "justify-center",
          justify === "end" && "justify-end",
          justify === "start" && "justify-start",
          className
        )}
        style={{
          marginLeft: gx ? -gx / 2 : undefined,
          marginRight: gx ? -gx / 2 : undefined,
          rowGap: gy || undefined,
          width: gx ? `calc(100% + ${gx}px)` : "100%",
          ...style,
        }}
        {...props}
      >
        {children}
      </div>
    </RowContext.Provider>
  );
};

const colWidthClass = (prefix, span) => {
  if (span === undefined || span === null) return "";
  const pct = (Math.min(24, Math.max(0, Number(span))) / 24) * 100;
  if (pct === 0) return prefix ? `${prefix}:hidden` : "hidden";
  // Map standard 24-grid spans to Tailwind arbitrary or standard widths
  const map = {
    24: "w-full",
    18: "w-3/4",
    16: "w-2/3",
    12: "w-1/2",
    8: "w-1/3",
    6: "w-1/4",
    4: "w-1/6",
    3: "w-1/8",
  };
  const base = map[span] || `w-[${pct.toFixed(4)}%]`;
  return prefix ? `${prefix}:${base}` : base;
};

const COL_CSS_VAR = (n) =>
  n !== undefined && n !== null ? `${((Number(n) / 24) * 100).toFixed(4)}%` : undefined;

export const Col = ({
  span,
  xs,
  sm,
  md,
  lg,
  xl,
  xxl,
  flex,
  className,
  style,
  children,
  ...props
}) => {
  const { gutterX } = React.useContext(RowContext);
  const xsVal = typeof xs === "object" ? xs?.span : xs;
  const smVal = typeof sm === "object" ? sm?.span : sm;
  const mdVal = typeof md === "object" ? md?.span : md;
  const lgVal = typeof lg === "object" ? lg?.span : lg;
  const xlVal = typeof xl === "object" ? xl?.span : xl;
  const xxlVal = typeof xxl === "object" ? xxl?.span : xxl;

  // Use reliable inline CSS variables + stylesheet class ss-col for exact responsive widths
  const hasResponsive =
    xsVal !== undefined ||
    smVal !== undefined ||
    mdVal !== undefined ||
    lgVal !== undefined ||
    xlVal !== undefined ||
    xxlVal !== undefined;

  const colStyle = {
    paddingLeft: gutterX ? gutterX / 2 : undefined,
    paddingRight: gutterX ? gutterX / 2 : undefined,
    boxSizing: "border-box",
    ...(flex !== undefined ? { flex } : {}),
    ...(span !== undefined && !hasResponsive
      ? { width: COL_CSS_VAR(span), flex: `0 0 ${COL_CSS_VAR(span)}`, maxWidth: COL_CSS_VAR(span) }
      : {}),
    ...(hasResponsive
      ? {
          "--col-xs": COL_CSS_VAR(xsVal ?? span ?? 24),
          ...(smVal !== undefined ? { "--col-sm": COL_CSS_VAR(smVal) } : {}),
          ...(mdVal !== undefined ? { "--col-md": COL_CSS_VAR(mdVal) } : {}),
          ...(lgVal !== undefined ? { "--col-lg": COL_CSS_VAR(lgVal) } : {}),
          ...(xlVal !== undefined ? { "--col-xl": COL_CSS_VAR(xlVal) } : {}),
          ...(xxlVal !== undefined ? { "--col-xxl": COL_CSS_VAR(xxlVal) } : {}),
        }
      : {}),
    ...style,
  };

  return (
    <div
      className={cn(
        "min-w-0",
        hasResponsive && "ss-col",
        !hasResponsive && span === undefined && flex === undefined && "flex-1",
        className
      )}
      data-ss-col={hasResponsive ? "1" : undefined}
      style={colStyle}
      {...props}
    >
      {children}
    </div>
  );
};

// Keep colWidthClass referenced so linter stays quiet if unused later
void colWidthClass;

export const Space = React.forwardRef(({
  direction = "horizontal",
  size = "small",
  wrap = false,
  align = "center",
  split = null,
  className,
  style,
  children,
  ...props
}, ref) => {
  const gapPx =
    typeof size === "number"
      ? size
      : size === "large"
      ? 20
      : size === "middle"
      ? 12
      : 8;
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <div
      ref={ref}
      className={cn(
        "inline-flex",
        direction === "vertical" ? "flex-col items-stretch" : "flex-row",
        wrap && "flex-wrap",
        direction !== "vertical" && align === "center" && "items-center",
        direction !== "vertical" && align === "start" && "items-start",
        direction !== "vertical" && align === "end" && "items-end",
        className
      )}
      style={{ gap: gapPx, ...style }}
      {...props}
    >
      {split
        ? items.map((child, idx) => (
            <React.Fragment key={child.key ?? idx}>
              {child}
              {idx < items.length - 1 && split}
            </React.Fragment>
          ))
        : items}
    </div>
  );
});
Space.displayName = "Space";

// Lightbox Image + PreviewGroup
const PreviewGroupContext = React.createContext(null);

export const Image = ({
  src,
  alt = "",
  width,
  height,
  preview = true,
  fallback,
  className,
  style,
  onClick,
  ...props
}) => {
  const group = React.useContext(PreviewGroupContext);
  const [open, setOpen] = useState(false);
  const [errored, setErrored] = useState(false);
  const resolvedSrc = errored && fallback ? fallback : src;
  const canPreview = preview !== false;

  React.useEffect(() => {
    if (!group || !src) return undefined;
    return group.register(src);
  }, [group, src]);

  const handleOpen = (e) => {
    onClick?.(e);
    if (!canPreview || !resolvedSrc) return;
    if (group) {
      group.openSrc(resolvedSrc);
    } else {
      setOpen(true);
    }
  };

  return (
    <>
      <span
        onClick={handleOpen}
        style={{ width, height, ...style }}
        className={cn(
          "relative inline-block overflow-hidden group",
          canPreview && resolvedSrc && "cursor-pointer",
          className
        )}
      >
        <img
          src={resolvedSrc}
          alt={alt}
          onError={() => setErrored(true)}
          className="w-full h-full object-cover block"
          {...props}
        />
        {canPreview && resolvedSrc && (
          <span className="absolute inset-0 bg-[#09090b]/0 group-hover:bg-[#09090b]/35 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-events-none">
            <ZoomIn className="w-4 h-4 text-white" aria-hidden="true" />
          </span>
        )}
      </span>
      {!group && canPreview && (
        <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className="fixed inset-0 z-[1300] bg-[#09090b]/85 backdrop-blur-sm" />
            <DialogPrimitive.Content
              aria-label={alt || "Xem ảnh"}
              className="fixed inset-0 z-[1301] flex items-center justify-center p-4 outline-none"
              onClick={() => setOpen(false)}
            >
              <button
                type="button"
                aria-label="Đóng xem ảnh"
                onClick={() => setOpen(false)}
                className="fixed top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white border-0 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={resolvedSrc}
                alt={alt}
                onClick={(e) => e.stopPropagation()}
                className="max-w-[92vw] max-h-[88dvh] object-contain rounded-lg shadow-2xl"
              />
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
      )}
    </>
  );
};

Image.PreviewGroup = ({ children }) => {
  const [images, setImages] = useState([]);
  const [activeIdx, setActiveIdx] = useState(-1);

  const api = React.useMemo(
    () => ({
      register: (url) => {
        setImages((prev) => (prev.includes(url) ? prev : [...prev, url]));
        return () => {};
      },
      openSrc: (url) => {
        setImages((prev) => {
          const idx = prev.indexOf(url);
          if (idx >= 0) {
            setActiveIdx(idx);
            return prev;
          }
          setActiveIdx(prev.length);
          return [...prev, url];
        });
      },
    }),
    []
  );

  const isOpen = activeIdx >= 0 && images[activeIdx];

  return (
    <PreviewGroupContext.Provider value={api}>
      {children}
      <DialogPrimitive.Root
        open={Boolean(isOpen)}
        onOpenChange={(next) => {
          if (!next) setActiveIdx(-1);
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[1300] bg-[#09090b]/85 backdrop-blur-sm" />
          <DialogPrimitive.Content
            aria-label="Xem bộ ảnh"
            className="fixed inset-0 z-[1301] flex items-center justify-center p-4 outline-none"
            onClick={() => setActiveIdx(-1)}
          >
            <button
              type="button"
              aria-label="Đóng xem ảnh"
              onClick={() => setActiveIdx(-1)}
              className="fixed top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white border-0 inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Ảnh trước"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIdx((i) => (i - 1 + images.length) % images.length);
                  }}
                  className="fixed left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white border-0 inline-flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  aria-label="Ảnh sau"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIdx((i) => (i + 1) % images.length);
                  }}
                  className="fixed right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white border-0 inline-flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
            {isOpen && (
              <img
                src={images[activeIdx]}
                alt={`Ảnh ${activeIdx + 1}`}
                onClick={(e) => e.stopPropagation()}
                className="max-w-[90vw] max-h-[85dvh] object-contain rounded-lg shadow-2xl"
              />
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </PreviewGroupContext.Provider>
  );
};
