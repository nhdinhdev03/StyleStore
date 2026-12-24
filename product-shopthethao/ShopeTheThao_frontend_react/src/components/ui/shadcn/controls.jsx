import React, { createContext, useContext } from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { Check, Minus } from "lucide-react";
import { cn } from "utils/cn";

export const Checkbox = React.forwardRef(
  (
    {
      className,
      checked,
      defaultChecked,
      onChange,
      onCheckedChange,
      indeterminate = false,
      disabled = false,
      children,
      id,
      value,
      ...props
    },
    ref
  ) => {
    const resolvedChecked = indeterminate ? "indeterminate" : checked;

    const handleCheckedChange = (next) => {
      const boolVal = next === true;
      onCheckedChange?.(boolVal);
      onChange?.({ target: { checked: boolVal, value } });
    };

    const box = (
      <CheckboxPrimitive.Root
        ref={ref}
        id={id}
        disabled={disabled}
        checked={resolvedChecked}
        defaultChecked={defaultChecked}
        onCheckedChange={handleCheckedChange}
        className={cn(
          "peer h-4 w-4 shrink-0 rounded-[4px] border border-solid border-[#d4d4d8] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] inline-flex items-center justify-center p-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181b]/20 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-[#18181b] data-[state=checked]:border-[#18181b] data-[state=checked]:text-[#fafafa] data-[state=indeterminate]:bg-[#18181b] data-[state=indeterminate]:border-[#18181b] data-[state=indeterminate]:text-[#fafafa]",
          !children && className
        )}
        {...props}
      >
        <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
          {indeterminate ? (
            <Minus className="h-3 w-3 stroke-[2.8]" />
          ) : (
            <Check className="h-3 w-3 stroke-[2.8]" />
          )}
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
    );

    if (!children) return box;

    return (
      <label
        className={cn(
          "inline-flex items-center gap-2 text-[13px] text-[#09090b] cursor-pointer select-none",
          disabled && "opacity-50 cursor-not-allowed",
          className
        )}
      >
        {box}
        <span>{children}</span>
      </label>
    );
  }
);
Checkbox.displayName = "Checkbox";

Checkbox.Group = ({ options = [], value = [], onChange, className }) => {
  const arr = Array.isArray(value) ? value : [];
  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      {options.map((opt) => {
        const val = typeof opt === "object" ? opt.value : opt;
        const lbl = typeof opt === "object" ? opt.label : opt;
        return (
          <Checkbox
            key={String(val)}
            checked={arr.includes(val)}
            disabled={typeof opt === "object" ? opt.disabled : false}
            onCheckedChange={(checked) => {
              const next = checked
                ? [...arr, val]
                : arr.filter((item) => item !== val);
              onChange?.(next);
            }}
          >
            {lbl}
          </Checkbox>
        );
      })}
    </div>
  );
};

export const Switch = React.forwardRef(
  (
    {
      className,
      checked,
      defaultChecked,
      onChange,
      onCheckedChange,
      checkedChildren,
      unCheckedChildren,
      size = "default",
      disabled = false,
      loading = false,
      ...props
    },
    ref
  ) => {
    const isSmall = size === "small";
    const handleChange = (next) => {
      onCheckedChange?.(next);
      onChange?.(next);
    };

    const hasLabels = Boolean(checkedChildren || unCheckedChildren);

    return (
      <SwitchPrimitive.Root
        ref={ref}
        checked={checked}
        defaultChecked={defaultChecked}
        onCheckedChange={handleChange}
        disabled={disabled || loading}
        className={cn(
          "peer relative inline-flex shrink-0 cursor-pointer items-center rounded-full border-2 border-solid border-transparent p-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181b]/20 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-[#18181b] data-[state=unchecked]:bg-[#e4e4e7]",
          isSmall ? "h-4 w-7" : "h-5 w-9",
          hasLabels && "w-auto min-w-[44px] px-1",
          className
        )}
        {...props}
      >
        {hasLabels && checked && (
          <span className="text-[10px] font-medium text-[#fafafa] pr-4 pl-1 whitespace-nowrap">
            {checkedChildren}
          </span>
        )}
        <SwitchPrimitive.Thumb
          className={cn(
            "pointer-events-none block rounded-full bg-white shadow-sm ring-0 transition-transform",
            isSmall ? "h-3 w-3" : "h-4 w-4",
            hasLabels
              ? "absolute top-0.5 transition-all data-[state=checked]:right-0.5 data-[state=unchecked]:left-0.5"
              : isSmall
              ? "data-[state=checked]:translate-x-3 data-[state=unchecked]:translate-x-0"
              : "data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0"
          )}
        />
        {hasLabels && !checked && (
          <span className="text-[10px] font-medium text-[#52525b] pl-4 pr-1 whitespace-nowrap">
            {unCheckedChildren}
          </span>
        )}
      </SwitchPrimitive.Root>
    );
  }
);
Switch.displayName = "Switch";

const RadioGroupContext = createContext(null);

export const Radio = React.forwardRef(
  ({ className, value, disabled, children, ...props }, ref) => (
    <label
      className={cn(
        "inline-flex items-center gap-2 text-[13px] text-[#09090b] cursor-pointer select-none",
        disabled && "opacity-50 cursor-not-allowed",
        className
      )}
    >
      <RadioGroupPrimitive.Item
        ref={ref}
        value={String(value)}
        disabled={disabled}
        className="aspect-square h-4 w-4 rounded-full border border-solid border-[#d4d4d8] bg-white p-0 inline-flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181b]/20 data-[state=checked]:border-[#18181b]"
        {...props}
      >
        <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
          <span className="h-2 w-2 rounded-full bg-[#18181b]" />
        </RadioGroupPrimitive.Indicator>
      </RadioGroupPrimitive.Item>
      {children && <span>{children}</span>}
    </label>
  )
);
Radio.displayName = "Radio";

const RadioButton = React.forwardRef(
  ({ className, value, disabled, children, ...props }, ref) => {
    const ctx = useContext(RadioGroupContext);
    const isActive = ctx ? String(ctx.value) === String(value) : false;
    return (
      <RadioGroupPrimitive.Item
        ref={ref}
        value={String(value)}
        disabled={disabled}
        className={cn(
          "inline-flex items-center justify-center gap-1.5 rounded-md border border-solid px-3 text-xs font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181b]/20 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap",
          ctx?.size === "small" ? "h-7 px-2.5 text-[11.5px]" : "h-8 px-3",
          ctx?.buttonStyle === "solid"
            ? isActive
              ? "bg-[#18181b] text-[#fafafa] border-[#18181b]"
              : "bg-white text-[#52525b] border-[#e4e4e7] hover:bg-[#f4f4f5] hover:text-[#09090b]"
            : isActive
            ? "bg-[#f4f4f5] text-[#09090b] border-[#18181b]"
            : "bg-white text-[#52525b] border-[#e4e4e7] hover:bg-[#fafafa] hover:text-[#09090b]",
          className
        )}
        {...props}
      >
        {children}
      </RadioGroupPrimitive.Item>
    );
  }
);
RadioButton.displayName = "RadioButton";
Radio.Button = RadioButton;

Radio.Group = ({
  value,
  defaultValue,
  onChange,
  options,
  optionType = "default",
  buttonStyle = "outline",
  size = "middle",
  className,
  children,
  disabled = false,
  ...props
}) => {
  const stringVal = value !== undefined && value !== null ? String(value) : undefined;
  const stringDefault =
    defaultValue !== undefined && defaultValue !== null ? String(defaultValue) : undefined;

  const mapBack = (raw) => {
    if (typeof value === "number") {
      const n = Number(raw);
      return Number.isNaN(n) ? raw : n;
    }
    if (typeof value === "boolean") {
      return raw === "true";
    }
    if (options) {
      const found = options.find((o) => String(typeof o === "object" ? o.value : o) === raw);
      if (found !== undefined) return typeof found === "object" ? found.value : found;
    }
    if (React.Children.count(children) > 0) {
      let matched = raw;
      React.Children.forEach(children, (ch) => {
        if (React.isValidElement(ch) && String(ch.props.value) === raw) {
          matched = ch.props.value;
        }
      });
      return matched;
    }
    return raw;
  };

  return (
    <RadioGroupContext.Provider value={{ value, buttonStyle, size }}>
      <RadioGroupPrimitive.Root
        value={stringVal}
        defaultValue={stringDefault}
        disabled={disabled}
        onValueChange={(nextStr) => {
          const parsed = mapBack(nextStr);
          onChange?.({ target: { value: parsed } });
        }}
        className={cn(
          "flex flex-wrap items-center",
          optionType === "button" || buttonStyle === "solid" ? "gap-1.5" : "gap-3",
          className
        )}
        {...props}
      >
        {options
          ? options.map((opt) => {
              const v = typeof opt === "object" ? opt.value : opt;
              const l = typeof opt === "object" ? opt.label : opt;
              const d = typeof opt === "object" ? opt.disabled : false;
              return optionType === "button" ? (
                <RadioButton key={String(v)} value={v} disabled={d}>
                  {l}
                </RadioButton>
              ) : (
                <Radio key={String(v)} value={v} disabled={d}>
                  {l}
                </Radio>
              );
            })
          : children}
      </RadioGroupPrimitive.Root>
    </RadioGroupContext.Provider>
  );
};

export const Slider = React.forwardRef(
  (
    {
      className,
      value,
      defaultValue,
      onChange,
      min = 0,
      max = 100,
      step = 1,
      disabled = false,
      ...props
    },
    ref
  ) => {
    const valArr = value !== undefined ? (Array.isArray(value) ? value : [value]) : undefined;
    const defArr =
      defaultValue !== undefined
        ? Array.isArray(defaultValue)
          ? defaultValue
          : [defaultValue]
        : [min];
    return (
      <SliderPrimitive.Root
        ref={ref}
        value={valArr}
        defaultValue={defArr}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onValueChange={(next) => {
          onChange?.(Array.isArray(value) ? next : next[0]);
        }}
        className={cn(
          "relative flex w-full touch-none select-none items-center py-2",
          className
        )}
        {...props}
      >
        <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-[#e4e4e7]">
          <SliderPrimitive.Range className="absolute h-full bg-[#18181b]" />
        </SliderPrimitive.Track>
        {(valArr || defArr).map((_, i) => (
          <SliderPrimitive.Thumb
            key={i}
            className="block h-4 w-4 rounded-full border-2 border-solid border-[#18181b] bg-white shadow transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181b]/20 disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
          />
        ))}
      </SliderPrimitive.Root>
    );
  }
);
Slider.displayName = "Slider";
