import React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { cn } from "utils/cn";

export const Tabs = ({
  items = [],
  activeKey,
  defaultActiveKey,
  onChange,
  centered = false,
  type = "line",
  size = "middle",
  tabBarExtraContent = null,
  className,
  ...props
}) => {
  const firstKey = items.length > 0 ? String(items[0].key) : undefined;
  const resolvedValue = activeKey !== undefined ? String(activeKey) : undefined;
  const resolvedDefault =
    defaultActiveKey !== undefined ? String(defaultActiveKey) : firstKey;
  const isCard = type === "card";

  return (
    <TabsPrimitive.Root
      value={resolvedValue}
      defaultValue={resolvedDefault}
      onValueChange={(nextKey) => onChange?.(nextKey)}
      className={cn("w-full min-w-0", className)}
      {...props}
    >
      <div
        className={cn(
          "flex items-center gap-3 overflow-x-auto ss-no-scrollbar",
          isCard
            ? "mb-4"
            : "border-0 border-b border-solid border-[#e4e4e7] mb-4"
        )}
      >
        <TabsPrimitive.List
          className={cn(
            "inline-flex items-center shrink-0",
            isCard
              ? "rounded-lg bg-[#f4f4f5] p-1 gap-1"
              : "gap-4 bg-transparent",
            centered && "mx-auto"
          )}
        >
          {items.map((item) => (
            <TabsPrimitive.Trigger
              key={String(item.key)}
              value={String(item.key)}
              disabled={item.disabled}
              className={cn(
                "inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-medium bg-transparent cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181b]/20",
                size === "small" ? "text-xs" : "text-[13px]",
                isCard
                  ? "rounded-md border-0 px-3 py-1.5 text-[#71717a] hover:text-[#09090b] data-[state=active]:bg-white data-[state=active]:text-[#09090b] data-[state=active]:shadow-sm"
                  : "border-0 border-b-2 border-solid border-transparent -mb-[1px] px-1 py-2.5 text-[#71717a] hover:text-[#09090b] data-[state=active]:border-[#18181b] data-[state=active]:text-[#09090b] data-[state=active]:font-semibold"
              )}
            >
              {item.icon && <span className="inline-flex items-center">{item.icon}</span>}
              {item.label}
            </TabsPrimitive.Trigger>
          ))}
        </TabsPrimitive.List>
        {tabBarExtraContent && (
          <div className="ml-auto shrink-0">{tabBarExtraContent}</div>
        )}
      </div>

      {items.map(
        (item) =>
          item.children !== undefined && (
            <TabsPrimitive.Content
              key={String(item.key)}
              value={String(item.key)}
              className="outline-none min-w-0"
            >
              {item.children}
            </TabsPrimitive.Content>
          )
      )}
    </TabsPrimitive.Root>
  );
};

export default Tabs;
