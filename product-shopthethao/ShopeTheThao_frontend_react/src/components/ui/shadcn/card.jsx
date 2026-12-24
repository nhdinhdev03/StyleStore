import React from "react";
import { cn } from "utils/cn";

export const Card = React.forwardRef(
  (
    {
      className,
      title,
      extra,
      bordered = true,
      hoverable = false,
      size = "default",
      styles,
      bodyStyle,
      children,
      ...props
    },
    ref
  ) => {
    const hasHeader = title !== undefined || extra !== undefined;
    if (hasHeader) {
      return (
        <div
          ref={ref}
          className={cn(
            "rounded-[10px] bg-white text-[#09090b] shadow-[0_1px_2px_0_rgba(0,0,0,0.03)] overflow-hidden",
            bordered ? "border border-solid border-[#e4e4e7]" : "border-0",
            hoverable && "transition-all hover:border-[#d4d4d8] hover:shadow-sm",
            className
          )}
          {...props}
        >
          <div
            className={cn(
              "flex items-center justify-between gap-3 border-0 border-b border-solid border-[#f4f4f5]",
              size === "small" ? "px-4 py-2.5" : "px-5 py-3.5"
            )}
          >
            <div className="text-[14px] font-semibold text-[#09090b] tracking-tight min-w-0 truncate">
              {title}
            </div>
            {extra && <div className="shrink-0">{extra}</div>}
          </div>
          <div
            style={styles?.body || bodyStyle}
            className={cn(size === "small" ? "p-4" : "p-5")}
          >
            {children}
          </div>
        </div>
      );
    }

    return (
      <div
        ref={ref}
        style={styles?.body || bodyStyle}
        className={cn(
          "rounded-[10px] bg-white text-[#09090b] shadow-[0_1px_2px_0_rgba(0,0,0,0.03)]",
          bordered ? "border border-solid border-[#e4e4e7]" : "border-0",
          hoverable && "transition-all hover:border-[#d4d4d8] hover:shadow-sm",
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);
Card.displayName = "Card";

export const CardHeader = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("flex flex-col gap-1 p-5 sm:p-6", className)} {...props} />
));
CardHeader.displayName = "CardHeader";

export const CardTitle = React.forwardRef(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn("text-[15px] font-semibold leading-none tracking-[-0.015em] text-[#09090b] m-0", className)}
    {...props}
  />
));
CardTitle.displayName = "CardTitle";

export const CardDescription = React.forwardRef(({ className, ...props }, ref) => (
  <p ref={ref} className={cn("text-xs text-[#71717a] leading-relaxed m-0", className)} {...props} />
));
CardDescription.displayName = "CardDescription";

export const CardContent = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-5 sm:p-6 pt-0 sm:pt-0", className)} {...props} />
));
CardContent.displayName = "CardContent";

export const CardFooter = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center px-5 py-3.5 sm:px-6 border-0 border-t border-solid border-[#f4f4f5]", className)}
    {...props}
  />
));
CardFooter.displayName = "CardFooter";

export default Card;
