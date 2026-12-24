import React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "utils/cn";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-[13px] font-medium leading-none transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181b]/20 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 cursor-pointer border-solid border",
  {
    variants: {
      variant: {
        default:
          "bg-[#18181b] text-[#fafafa] border-[#18181b] hover:bg-[#27272a] hover:border-[#27272a] shadow-[0_1px_2px_0_rgba(0,0,0,0.06)]",
        destructive:
          "bg-[#dc2626] text-[#fafafa] border-[#dc2626] hover:bg-[#b91c1c] hover:border-[#b91c1c] shadow-[0_1px_2px_0_rgba(0,0,0,0.06)]",
        "destructive-outline":
          "bg-white text-[#dc2626] border-[#fecaca] hover:bg-[#fef2f2] hover:border-[#fca5a5]",
        outline:
          "bg-white text-[#09090b] border-[#e4e4e7] hover:bg-[#f4f4f5] hover:border-[#d4d4d8] shadow-[0_1px_2px_0_rgba(0,0,0,0.03)]",
        dashed:
          "bg-white text-[#09090b] border-dashed border-[#d4d4d8] hover:bg-[#fafafa] hover:border-[#18181b]",
        secondary:
          "bg-[#f4f4f5] text-[#18181b] border-transparent hover:bg-[#e4e4e7]",
        ghost:
          "bg-transparent text-[#09090b] border-transparent hover:bg-[#f4f4f5]",
        link:
          "bg-transparent text-[#18181b] border-transparent underline-offset-4 hover:underline shadow-none px-1",
      },
      size: {
        default: "h-9 px-3.5 py-2 text-[13px]",
        sm: "h-7 rounded-md px-2.5 text-xs",
        lg: "h-10 rounded-md px-5 text-sm",
        icon: "h-9 w-9 p-0",
        "icon-sm": "h-7 w-7 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function resolveVariant(typeProp, variantProp, danger) {
  if (variantProp) {
    if (danger && variantProp === "outline") return "destructive-outline";
    if (danger && variantProp === "default") return "destructive";
    return variantProp;
  }
  if (danger) {
    if (typeProp === "primary") return "destructive";
    if (typeProp === "text") return "ghost";
    if (typeProp === "link") return "link";
    return "destructive-outline";
  }
  switch (typeProp) {
    case "primary":
      return "default";
    case "dashed":
      return "dashed";
    case "text":
      return "ghost";
    case "link":
      return "link";
    case "default":
    default:
      return "outline";
  }
}

function resolveSize(sizeProp, iconOnly) {
  if (iconOnly) {
    return sizeProp === "small" || sizeProp === "sm" ? "icon-sm" : "icon";
  }
  switch (sizeProp) {
    case "small":
    case "sm":
      return "sm";
    case "large":
    case "lg":
      return "lg";
    case "icon":
      return "icon";
    case "icon-sm":
      return "icon-sm";
    case "middle":
    case "default":
    default:
      return "default";
  }
}

export const Button = React.forwardRef(
  (
    {
      className,
      variant,
      size,
      type,
      htmlType,
      danger = false,
      loading = false,
      disabled = false,
      block = false,
      icon = null,
      iconPosition = "start",
      shape,
      ghost = false,
      asChild = false,
      children,
      ...props
    },
    ref
  ) => {
    const isNativeButtonType =
      type === "button" || type === "submit" || type === "reset";
    const resolvedVariant = resolveVariant(
      isNativeButtonType ? undefined : type,
      variant,
      danger
    );
    const hasChildren =
      children !== undefined && children !== null && children !== "";
    const resolvedSize = resolveSize(size, !hasChildren && Boolean(icon || loading));
    const buttonType = htmlType || (isNativeButtonType ? type : "button");
    const Comp = asChild ? Slot : "button";

    const spinner = loading ? (
      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
    ) : null;
    const iconNode = loading ? spinner : icon;

    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : buttonType}
        disabled={asChild ? undefined : disabled || loading}
        className={cn(
          buttonVariants({ variant: resolvedVariant, size: resolvedSize }),
          shape === "circle" && "rounded-full",
          shape === "round" && "rounded-full",
          block && "w-full",
          ghost && "bg-transparent hover:bg-[#f4f4f5]/60",
          danger && resolvedVariant === "ghost" && "text-[#dc2626] hover:bg-[#fef2f2]",
          danger && resolvedVariant === "link" && "text-[#dc2626]",
          className
        )}
        {...props}
      >
        {asChild ? (
          children
        ) : (
          <>
            {iconNode && iconPosition !== "end" && (
              <span className="inline-flex items-center justify-center shrink-0 [&_svg]:w-3.5 [&_svg]:h-3.5">
                {iconNode}
              </span>
            )}
            {children}
            {iconNode && iconPosition === "end" && (
              <span className="inline-flex items-center justify-center shrink-0 [&_svg]:w-3.5 [&_svg]:h-3.5">
                {iconNode}
              </span>
            )}
          </>
        )}
      </Comp>
    );
  }
);
Button.displayName = "Button";

export const ShadcnButton = React.forwardRef(
  ({ className, variant = "default", size = "default", type = "button", ...props }, ref) => (
    <Button ref={ref} variant={variant} size={size} htmlType={type} className={className} {...props} />
  )
);
ShadcnButton.displayName = "ShadcnButton";

export default Button;
