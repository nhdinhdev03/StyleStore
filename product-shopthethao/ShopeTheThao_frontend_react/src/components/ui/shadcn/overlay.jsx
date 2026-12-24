import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "utils/cn";
import { Button } from "./button";

/* ==========================================================================
   Modal (Radix Dialog) + imperative Modal.confirm / warning / info / error
   ========================================================================== */
export const Modal = ({
  open,
  visible,
  onCancel,
  onOk,
  title,
  footer,
  okText = "Xác nhận",
  cancelText = "Hủy",
  okButtonProps,
  cancelButtonProps,
  confirmLoading = false,
  width = 520,
  centered = false,
  closable = true,
  maskClosable = true,
  destroyOnClose = false,
  wrapClassName,
  rootClassName,
  className,
  styles,
  style,
  zIndex = 1050,
  children,
}) => {
  const isOpen = open !== undefined ? Boolean(open) : Boolean(visible);

  if (destroyOnClose && !isOpen) return null;

  const resolvedWidth = typeof width === "number" ? `${width}px` : width;
  const hasFooter = footer !== null;

  const handleOpenChange = (next) => {
    if (!next) onCancel?.();
  };

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={handleOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          style={{ zIndex }}
          className="fixed inset-0 bg-[#09090b]/45 backdrop-blur-[2px]"
        />
        <div
          style={{ zIndex: zIndex + 1 }}
          className={cn(
            "fixed inset-0 overflow-y-auto flex justify-center p-2 sm:p-4 pointer-events-none",
            centered ? "items-center" : "items-start sm:pt-[6vh]",
            wrapClassName,
            rootClassName
          )}
        >
          <DialogPrimitive.Content
            onInteractOutside={(e) => {
              if (!maskClosable) e.preventDefault();
            }}
            onEscapeKeyDown={(e) => {
              if (!maskClosable && !closable) e.preventDefault();
            }}
            style={{
              width: "100%",
              maxWidth: resolvedWidth,
              ...style,
              ...(styles?.content || {}),
            }}
            className={cn(
              "pointer-events-auto relative flex flex-col max-h-[calc(100dvh-16px)] sm:max-h-[calc(100dvh-32px)] rounded-[12px] border border-solid border-[#e4e4e7] bg-white text-[#09090b] shadow-[0_20px_48px_-12px_rgba(0,0,0,0.22),0_4px_12px_-4px_rgba(0,0,0,0.08)] outline-none",
              className
            )}
          >
            {(title || closable) && (
              <div
                style={styles?.header}
                className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 border-0 border-b border-solid border-[#f4f4f5] shrink-0"
              >
                <DialogPrimitive.Title className="flex-1 min-w-0 text-[15px] font-semibold tracking-tight text-[#09090b] leading-snug m-0">
                  {title || <span className="sr-only">Hộp thoại</span>}
                </DialogPrimitive.Title>
                {closable && (
                  <DialogPrimitive.Close
                    aria-label="Đóng"
                    className="w-7 h-7 -mt-0.5 -mr-1 rounded-md bg-transparent border-0 text-[#71717a] hover:bg-[#f4f4f5] hover:text-[#09090b] inline-flex items-center justify-center cursor-pointer transition-colors shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </DialogPrimitive.Close>
                )}
              </div>
            )}

            <div
              style={styles?.body}
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6"
            >
              {children}
            </div>

            {hasFooter && (
              <div
                style={styles?.footer}
                className="flex flex-wrap items-center justify-end gap-2 px-4 py-3 sm:px-6 sm:py-3.5 border-0 border-t border-solid border-[#f4f4f5] shrink-0"
              >
                {footer !== undefined ? (
                  Array.isArray(footer) ? (
                    footer.map((node, idx) => (
                      <React.Fragment key={node?.key ?? idx}>{node}</React.Fragment>
                    ))
                  ) : (
                    footer
                  )
                ) : (
                  <>
                    <Button
                      variant="outline"
                      onClick={onCancel}
                      {...cancelButtonProps}
                    >
                      {cancelText}
                    </Button>
                    <Button
                      type="primary"
                      loading={confirmLoading}
                      onClick={onOk}
                      {...okButtonProps}
                    >
                      {okText}
                    </Button>
                  </>
                )}
              </div>
            )}
          </DialogPrimitive.Content>
        </div>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};

function openImperativeModal(kind, config) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);

  const destroy = () => {
    setTimeout(() => {
      try {
        root.unmount();
      } finally {
        container.remove();
      }
    }, 0);
  };

  const ICON_MAP = {
    confirm: { Icon: AlertCircle, cls: "text-[#d97706] bg-[#fffbeb] border-[#fde68a]" },
    warning: { Icon: AlertTriangle, cls: "text-[#d97706] bg-[#fffbeb] border-[#fde68a]" },
    info: { Icon: Info, cls: "text-[#1d4ed8] bg-[#eff6ff] border-[#bfdbfe]" },
    success: { Icon: CheckCircle2, cls: "text-[#16a34a] bg-[#f0fdf4] border-[#bbf7d0]" },
    error: { Icon: AlertCircle, cls: "text-[#dc2626] bg-[#fef2f2] border-[#fecaca]" },
  };

  const ImperativeDialog = () => {
    const [open, setOpen] = useState(true);
    const [loading, setLoading] = useState(false);
    const cfg = ICON_MAP[kind] || ICON_MAP.confirm;
    const Icon = cfg.Icon;
    const isSingle = kind === "warning" || kind === "info" || kind === "error" || kind === "success";

    const close = () => {
      setOpen(false);
      destroy();
    };

    const handleCancel = () => {
      config.onCancel?.();
      close();
    };

    const handleOk = async () => {
      if (!config.onOk) {
        close();
        return;
      }
      try {
        const res = config.onOk();
        if (res && typeof res.then === "function") {
          setLoading(true);
          await res;
        }
        close();
      } catch {
        setLoading(false);
      }
    };

    return (
      <Modal
        open={open}
        centered={config.centered !== false}
        width={config.width || 440}
        zIndex={1250}
        closable={false}
        maskClosable={!loading}
        onCancel={handleCancel}
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            {!isSingle && (
              <Button variant="outline" disabled={loading} onClick={handleCancel} {...config.cancelButtonProps}>
                {config.cancelText || "Hủy"}
              </Button>
            )}
            <Button
              type="primary"
              danger={Boolean(config.okButtonProps?.danger || config.okType === "danger")}
              loading={loading}
              onClick={handleOk}
              {...config.okButtonProps}
            >
              {config.okText || (isSingle ? "Đã hiểu" : "Xác nhận")}
            </Button>
          </div>
        }
      >
        <div className="flex items-start gap-3">
          <span
            className={cn(
              "w-9 h-9 rounded-lg border border-solid inline-flex items-center justify-center shrink-0 mt-0.5",
              cfg.cls
            )}
          >
            {config.icon || <Icon className="w-4 h-4" />}
          </span>
          <div className="flex-1 min-w-0">
            {config.title && (
              <div className="text-[15px] font-semibold text-[#09090b] leading-snug mb-1.5">
                {config.title}
              </div>
            )}
            {config.content && (
              <div className="text-[13px] text-[#52525b] leading-relaxed">
                {config.content}
              </div>
            )}
          </div>
        </div>
      </Modal>
    );
  };

  root.render(<ImperativeDialog />);
  return { destroy };
}

Modal.confirm = (cfg) => openImperativeModal("confirm", cfg);
Modal.warning = (cfg) => openImperativeModal("warning", cfg);
Modal.info = (cfg) => openImperativeModal("info", cfg);
Modal.success = (cfg) => openImperativeModal("success", cfg);
Modal.error = (cfg) => openImperativeModal("error", cfg);

/* ==========================================================================
   Drawer (Radix Dialog Sheet)
   ========================================================================== */
export const Drawer = ({
  open,
  onClose,
  title,
  extra,
  footer,
  placement = "right",
  width = 460,
  height = "92dvh",
  closable = true,
  destroyOnClose = false,
  zIndex = 1100,
  rootClassName,
  className,
  styles,
  children,
}) => {
  if (destroyOnClose && !open) return null;

  const sideClass = {
    right: "top-0 right-0 h-dvh max-w-[100vw]",
    left: "top-0 left-0 h-dvh max-w-[100vw]",
    bottom: "bottom-0 left-0 right-0 w-full max-h-[100dvh]",
    top: "top-0 left-0 right-0 w-full max-h-[100dvh]",
  }[placement];

  const dimStyle =
    placement === "left" || placement === "right"
      ? { width: typeof width === "number" ? `${width}px` : width }
      : { height: typeof height === "number" ? `${height}px` : height };

  return (
    <DialogPrimitive.Root open={Boolean(open)} onOpenChange={(next) => !next && onClose?.()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          style={{ zIndex }}
          className="fixed inset-0 bg-[#09090b]/45 backdrop-blur-[2px]"
        />
        <div className={rootClassName}>
          <DialogPrimitive.Content
            style={{
              zIndex: zIndex + 1,
              ...dimStyle,
              ...(styles?.wrapper || {}),
              ...(styles?.content || {}),
            }}
            className={cn(
              "fixed flex flex-col bg-white text-[#09090b] shadow-2xl border border-solid border-[#e4e4e7] outline-none overflow-hidden",
              sideClass,
              className
            )}
          >
            {(title || closable || extra) && (
              <div className="flex items-center justify-between gap-3 px-4 py-3 border-0 border-b border-solid border-[#e4e4e7] shrink-0">
                <DialogPrimitive.Title className="text-[15px] font-semibold text-[#09090b] m-0 min-w-0 truncate">
                  {title || <span className="sr-only">Bảng chi tiết</span>}
                </DialogPrimitive.Title>
                <div className="flex items-center gap-2 shrink-0">
                  {extra}
                  {closable && (
                    <DialogPrimitive.Close
                      aria-label="Đóng"
                      className="w-8 h-8 rounded-md bg-transparent border-0 text-[#71717a] hover:bg-[#f4f4f5] hover:text-[#09090b] inline-flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </DialogPrimitive.Close>
                  )}
                </div>
              </div>
            )}
            <div
              style={styles?.body}
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain flex flex-col"
            >
              {children}
            </div>
            {footer && (
              <div className="px-4 py-3 border-0 border-t border-solid border-[#e4e4e7] shrink-0">
                {footer}
              </div>
            )}
          </DialogPrimitive.Content>
        </div>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};

/* ==========================================================================
   Tooltip (Radix Tooltip — forwardRef safe so Popconfirm/Dropdown can wrap it!)
   ========================================================================== */
export const Tooltip = React.forwardRef(
  ({ title, placement = "top", children, ...triggerProps }, ref) => {
    if (!title) {
      if (React.isValidElement(children) && (ref || Object.keys(triggerProps).length > 0)) {
        const mergedOnClick = triggerProps.onClick
          ? (e) => {
              children.props.onClick?.(e);
              triggerProps.onClick(e);
            }
          : children.props.onClick;
        return React.cloneElement(children, {
          ...triggerProps,
          onClick: mergedOnClick,
          ...(ref ? { ref } : {}),
        });
      }
      return children;
    }

    const side =
      placement.startsWith("bottom")
        ? "bottom"
        : placement.startsWith("left")
        ? "left"
        : placement.startsWith("right")
        ? "right"
        : "top";

    return (
      <TooltipPrimitive.Provider delayDuration={180}>
        <TooltipPrimitive.Root>
          <TooltipPrimitive.Trigger ref={ref} asChild {...triggerProps}>
            {children}
          </TooltipPrimitive.Trigger>
          <TooltipPrimitive.Portal>
            <TooltipPrimitive.Content
              side={side}
              sideOffset={6}
              collisionPadding={8}
              className="z-[1400] max-w-[280px] rounded-md bg-[#18181b] px-2.5 py-1.5 text-[11.5px] font-medium text-[#fafafa] shadow-md leading-snug pointer-events-none"
            >
              {title}
            </TooltipPrimitive.Content>
          </TooltipPrimitive.Portal>
        </TooltipPrimitive.Root>
      </TooltipPrimitive.Provider>
    );
  }
);
Tooltip.displayName = "Tooltip";

/* ==========================================================================
   Popconfirm (Radix Popover — forwardRef safe)
   ========================================================================== */
export const Popconfirm = React.forwardRef(
  (
    {
      title,
      description,
      okText = "Xác nhận",
      cancelText = "Hủy",
      okButtonProps,
      cancelButtonProps,
      onConfirm,
      onCancel,
      placement = "top",
      disabled = false,
      children,
      ...triggerProps
    },
    ref
  ) => {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);

    if (disabled) return children;

    const side = placement.startsWith("bottom")
      ? "bottom"
      : placement.startsWith("left")
      ? "left"
      : placement.startsWith("right")
      ? "right"
      : "top";

    const handleConfirm = async (e) => {
      e?.stopPropagation?.();
      if (!onConfirm) {
        setOpen(false);
        return;
      }
      try {
        const res = onConfirm();
        if (res && typeof res.then === "function") {
          setLoading(true);
          await res;
        }
        setOpen(false);
      } finally {
        setLoading(false);
      }
    };

    return (
      <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
        <PopoverPrimitive.Trigger ref={ref} asChild {...triggerProps}>
          {children}
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            side={side}
            align="end"
            sideOffset={6}
            collisionPadding={12}
            onClick={(e) => e.stopPropagation()}
            className="z-[1250] w-[285px] max-w-[calc(100vw-24px)] rounded-lg border border-solid border-[#e4e4e7] bg-white p-3.5 text-[#09090b] shadow-[0_14px_32px_-8px_rgba(0,0,0,0.2)] outline-none"
          >
            <div className="text-[13px] font-semibold text-[#09090b] leading-snug">
              {title}
            </div>
            {description && (
              <div className="text-[12px] text-[#71717a] mt-1 leading-relaxed">
                {description}
              </div>
            )}
            <div className="flex items-center justify-end gap-2 mt-3">
              <Button
                size="small"
                variant="outline"
                disabled={loading}
                onClick={(e) => {
                  e.stopPropagation();
                  onCancel?.();
                  setOpen(false);
                }}
                {...cancelButtonProps}
              >
                {cancelText}
              </Button>
              <Button
                size="small"
                type="primary"
                danger={Boolean(okButtonProps?.danger)}
                loading={loading}
                onClick={handleConfirm}
                {...okButtonProps}
              >
                {okText}
              </Button>
            </div>
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    );
  }
);
Popconfirm.displayName = "Popconfirm";

/* ==========================================================================
   Dropdown (Radix DropdownMenu for menu={{ items }} OR Popover for dropdownRender)
   ========================================================================== */
export const Dropdown = React.forwardRef(
  (
    {
      menu,
      dropdownRender,
      open,
      onOpenChange,
      placement = "bottomRight",
      disabled = false,
      trigger: _trigger,
      arrow: _arrow,
      destroyPopupOnHide: _destroyPopupOnHide,
      getPopupContainer: _getPopupContainer,
      overlayClassName: _overlayClassName,
      children,
      ...triggerProps
    },
    ref
  ) => {
    void _trigger;
    void _arrow;
    void _destroyPopupOnHide;
    void _getPopupContainer;
    void _overlayClassName;
    const align = placement.toLowerCase().includes("right")
      ? "end"
      : placement.toLowerCase().includes("left")
      ? "start"
      : "center";
    const side = placement.toLowerCase().startsWith("top") ? "top" : "bottom";

    if (typeof dropdownRender === "function") {
      return (
        <PopoverPrimitive.Root open={open} onOpenChange={onOpenChange}>
          <PopoverPrimitive.Trigger ref={ref} asChild disabled={disabled} {...triggerProps}>
            {children}
          </PopoverPrimitive.Trigger>
          <PopoverPrimitive.Portal>
            <PopoverPrimitive.Content
              side={side}
              align={align}
              sideOffset={8}
              collisionPadding={12}
              className="z-[1200] outline-none bg-transparent border-0 p-0 shadow-none"
            >
              {dropdownRender()}
            </PopoverPrimitive.Content>
          </PopoverPrimitive.Portal>
        </PopoverPrimitive.Root>
      );
    }

    const items = menu?.items || [];

    return (
      <DropdownMenuPrimitive.Root open={open} onOpenChange={onOpenChange}>
        <DropdownMenuPrimitive.Trigger ref={ref} asChild disabled={disabled} {...triggerProps}>
          {children}
        </DropdownMenuPrimitive.Trigger>
        <DropdownMenuPrimitive.Portal>
          <DropdownMenuPrimitive.Content
            side={side}
            align={align}
            sideOffset={6}
            collisionPadding={10}
            className="z-[1200] min-w-[170px] rounded-md border border-solid border-[#e4e4e7] bg-white p-1 shadow-[0_10px_25px_-8px_rgba(0,0,0,0.16)] outline-none"
          >
            {items.map((item, idx) => {
              if (!item) return null;
              if (item.type === "divider") {
                return (
                  <DropdownMenuPrimitive.Separator
                    key={`div-${idx}`}
                    className="h-[1px] bg-[#f4f4f5] my-1 -mx-1"
                  />
                );
              }
              return (
                <DropdownMenuPrimitive.Item
                  key={item.key ?? idx}
                  disabled={item.disabled}
                  onSelect={(e) => {
                    item.onClick?.({ key: item.key, domEvent: e });
                    menu?.onClick?.({ key: item.key, domEvent: e });
                  }}
                  className={cn(
                    "flex items-center gap-2 rounded px-2.5 py-2 text-[13px] outline-none cursor-pointer select-none transition-colors data-[disabled]:opacity-45 data-[disabled]:pointer-events-none",
                    item.danger
                      ? "text-[#dc2626] focus:bg-[#fef2f2] data-[highlighted]:bg-[#fef2f2]"
                      : "text-[#09090b] focus:bg-[#f4f4f5] data-[highlighted]:bg-[#f4f4f5]"
                  )}
                >
                  {item.icon && (
                    <span className="inline-flex items-center shrink-0 opacity-80">
                      {item.icon}
                    </span>
                  )}
                  <span className="flex-1 min-w-0 truncate">{item.label}</span>
                </DropdownMenuPrimitive.Item>
              );
            })}
          </DropdownMenuPrimitive.Content>
        </DropdownMenuPrimitive.Portal>
      </DropdownMenuPrimitive.Root>
    );
  }
);
Dropdown.displayName = "Dropdown";
