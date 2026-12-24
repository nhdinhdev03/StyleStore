import React, { useMemo, useState } from "react";
import dayjs from "dayjs";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "utils/cn";

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

function buildMonthGrid(monthCursor) {
  const first = monthCursor.startOf("month");
  const startDow = (first.day() + 6) % 7; // Monday = 0
  const daysInMonth = monthCursor.daysInMonth();
  const cells = [];
  for (let i = 0; i < startDow; i += 1) {
    cells.push({ date: first.subtract(startDow - i, "day"), outside: true });
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push({ date: first.date(d), outside: false });
  }
  while (cells.length < 42) {
    const last = cells[cells.length - 1].date;
    cells.push({ date: last.add(1, "day"), outside: true });
  }
  return cells;
}

const CalendarMonth = ({
  cursor,
  onPrev,
  onNext,
  selectedDate,
  rangeStart,
  rangeEnd,
  hoverDate,
  onHoverDate,
  onPick,
  disabledDate,
  showNext = true,
  showPrev = true,
}) => {
  const cells = useMemo(() => buildMonthGrid(cursor), [cursor]);
  const today = dayjs();

  return (
    <div className="w-[248px] shrink-0">
      <div className="flex items-center justify-between px-1 pb-2">
        {showPrev ? (
          <button
            type="button"
            onClick={onPrev}
            aria-label="Tháng trước"
            className="w-7 h-7 rounded-md bg-transparent border border-solid border-[#e4e4e7] hover:bg-[#f4f4f5] inline-flex items-center justify-center cursor-pointer text-[#09090b]"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        ) : (
          <span className="w-7" />
        )}
        <span className="text-[13px] font-semibold text-[#09090b] capitalize">
          Tháng {cursor.month() + 1}, {cursor.year()}
        </span>
        {showNext ? (
          <button
            type="button"
            onClick={onNext}
            aria-label="Tháng sau"
            className="w-7 h-7 rounded-md bg-transparent border border-solid border-[#e4e4e7] hover:bg-[#f4f4f5] inline-flex items-center justify-center cursor-pointer text-[#09090b]"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <span className="w-7" />
        )}
      </div>

      <div className="grid grid-cols-7 gap-0.5 mb-1">
        {WEEKDAYS.map((wd) => (
          <span
            key={wd}
            className="text-center text-[10.5px] font-medium text-[#71717a] py-1"
          >
            {wd}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-0.5">
        {cells.map(({ date, outside }) => {
          const isDisabled = typeof disabledDate === "function" && disabledDate(date);
          const isToday = date.isSame(today, "day");
          const isPicked = selectedDate && date.isSame(selectedDate, "day");
          const isStart = rangeStart && date.isSame(rangeStart, "day");
          const isEnd = rangeEnd && date.isSame(rangeEnd, "day");
          const effectiveEnd = rangeEnd || hoverDate;
          const inRange =
            rangeStart &&
            effectiveEnd &&
            ((date.isAfter(rangeStart, "day") && date.isBefore(effectiveEnd, "day")) ||
              (date.isAfter(effectiveEnd, "day") && date.isBefore(rangeStart, "day")));

          return (
            <button
              key={date.format("YYYY-MM-DD")}
              type="button"
              disabled={isDisabled}
              onMouseEnter={() => onHoverDate?.(date)}
              onClick={() => onPick(date)}
              className={cn(
                "h-8 w-full rounded-md text-xs font-medium border-0 bg-transparent inline-flex items-center justify-center cursor-pointer transition-colors disabled:opacity-30 disabled:cursor-not-allowed tabular-nums",
                outside && "text-[#a1a1aa]",
                !outside && "text-[#09090b] hover:bg-[#f4f4f5]",
                isToday && !isPicked && !isStart && !isEnd && "ring-1 ring-[#18181b]/30 font-semibold",
                inRange && "bg-[#f4f4f5] rounded-none text-[#09090b]",
                (isPicked || isStart || isEnd) &&
                  "bg-[#18181b] text-[#fafafa] hover:bg-[#27272a] font-semibold"
              )}
            >
              {date.date()}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const DatePicker = ({
  value,
  defaultValue,
  onChange,
  format,
  showTime = false,
  placeholder = "Chọn ngày",
  allowClear = true,
  disabled = false,
  disabledDate,
  className,
  style,
  id,
  size = "middle",
}) => {
  const [open, setOpen] = useState(false);
  const [innerVal, setInnerVal] = useState(defaultValue || null);
  const isControlled = value !== undefined;
  const current = isControlled ? value : innerVal;
  const dayjsVal = current ? (dayjs.isDayjs(current) ? current : dayjs(current)) : null;
  const validVal = dayjsVal && dayjsVal.isValid() ? dayjsVal : null;
  const [cursor, setCursor] = useState(validVal || dayjs());

  const resolvedFormat = format || (showTime ? "DD/MM/YYYY HH:mm" : "DD/MM/YYYY");

  const commit = (next) => {
    if (!isControlled) setInnerVal(next);
    onChange?.(next, next ? next.format(resolvedFormat) : "");
  };

  const handlePickDay = (date) => {
    let next = date;
    if (showTime && validVal) {
      next = date.hour(validVal.hour()).minute(validVal.minute()).second(validVal.second());
    }
    commit(next);
    if (!showTime) setOpen(false);
  };

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (disabled) return;
        setOpen(next);
        if (next && validVal) setCursor(validVal);
      }}
    >
      <PopoverPrimitive.Trigger asChild>
        <button
          id={id}
          type="button"
          disabled={disabled}
          style={style}
          className={cn(
            "inline-flex items-center justify-between gap-2 w-full rounded-md border border-solid border-[#e4e4e7] bg-white px-3 text-[13px] text-[#09090b] shadow-[0_1px_2px_0_rgba(0,0,0,0.03)] cursor-pointer transition-colors hover:border-[#a1a1aa] focus-visible:outline-none focus-visible:border-[#18181b] focus-visible:ring-2 focus-visible:ring-[#18181b]/10 disabled:opacity-50 disabled:cursor-not-allowed font-sans",
            size === "small" ? "h-8 text-xs" : size === "large" ? "h-10 text-sm" : "h-9",
            className
          )}
        >
          <span className="inline-flex items-center gap-2 min-w-0 truncate">
            <CalendarIcon className="w-3.5 h-3.5 text-[#71717a] shrink-0" />
            <span className={cn("truncate", !validVal && "text-[#a1a1aa]")}>
              {validVal ? validVal.format(resolvedFormat) : placeholder}
            </span>
          </span>
          {allowClear && validVal && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Xóa ngày"
              onClick={(e) => {
                e.stopPropagation();
                commit(null);
              }}
              className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#e4e4e7] text-[#52525b] hover:bg-[#d4d4d8] shrink-0"
            >
              <X className="w-2.5 h-2.5" />
            </span>
          )}
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-[1250] rounded-lg border border-solid border-[#e4e4e7] bg-white p-3 shadow-[0_12px_28px_-8px_rgba(0,0,0,0.18)] outline-none max-w-[calc(100vw-24px)]"
        >
          <CalendarMonth
            cursor={cursor}
            onPrev={() => setCursor((c) => c.subtract(1, "month"))}
            onNext={() => setCursor((c) => c.add(1, "month"))}
            selectedDate={validVal}
            onPick={handlePickDay}
            disabledDate={disabledDate}
          />
          {showTime && (
            <div className="flex items-center justify-between gap-2 pt-2.5 mt-2.5 border-0 border-t border-solid border-[#f4f4f5]">
              <span className="text-xs text-[#71717a]">Giờ:</span>
              <input
                type="time"
                value={validVal ? validVal.format("HH:mm") : "00:00"}
                onChange={(e) => {
                  const [hh, mm] = String(e.target.value || "00:00").split(":").map(Number);
                  const base = validVal || dayjs();
                  commit(base.hour(hh || 0).minute(mm || 0).second(0));
                }}
                className="h-8 rounded-md border border-solid border-[#e4e4e7] px-2 text-xs font-mono text-[#09090b] outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-8 px-3 rounded-md bg-[#18181b] text-[#fafafa] text-xs font-medium border-0 cursor-pointer"
              >
                Xong
              </button>
            </div>
          )}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
};

DatePicker.RangePicker = ({
  value,
  defaultValue,
  onChange,
  format,
  showTime = false,
  placeholder = ["Từ ngày", "Đến ngày"],
  allowClear = true,
  disabled = false,
  disabledDate,
  presets = [],
  className,
  style,
  size = "middle",
}) => {
  const [open, setOpen] = useState(false);
  const [innerVal, setInnerVal] = useState(defaultValue || null);
  const [hoverDate, setHoverDate] = useState(null);
  const isControlled = value !== undefined;
  const current = isControlled ? value : innerVal;
  const start = current?.[0] ? (dayjs.isDayjs(current[0]) ? current[0] : dayjs(current[0])) : null;
  const end = current?.[1] ? (dayjs.isDayjs(current[1]) ? current[1] : dayjs(current[1])) : null;
  const [draftStart, setDraftStart] = useState(null);
  const [cursor, setCursor] = useState(start || dayjs());

  const resolvedFormat = format || (showTime ? "DD/MM/YYYY HH:mm" : "DD/MM/YYYY");

  const commit = (pair) => {
    if (!isControlled) setInnerVal(pair);
    onChange?.(
      pair,
      pair && pair[0] && pair[1]
        ? [pair[0].format(resolvedFormat), pair[1].format(resolvedFormat)]
        : ["", ""]
    );
  };

  const handlePick = (date) => {
    if (!draftStart) {
      setDraftStart(date.startOf("day"));
      setHoverDate(null);
    } else {
      const [s, e] = date.isBefore(draftStart, "day")
        ? [date.startOf("day"), draftStart.endOf("day")]
        : [draftStart.startOf("day"), date.endOf("day")];
      setDraftStart(null);
      setHoverDate(null);
      commit([s, e]);
      if (!showTime) setOpen(false);
    }
  };

  const displayStart = start ? start.format(resolvedFormat) : "";
  const displayEnd = end ? end.format(resolvedFormat) : "";
  const hasValue = Boolean(displayStart || displayEnd);

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (disabled) return;
        setOpen(next);
        if (!next) {
          setDraftStart(null);
          setHoverDate(null);
        }
      }}
    >
      <PopoverPrimitive.Trigger asChild>
        <button
          type="button"
          disabled={disabled}
          style={style}
          className={cn(
            "inline-flex items-center justify-between gap-2 w-full rounded-md border border-solid border-[#e4e4e7] bg-white px-3 text-[13px] text-[#09090b] shadow-[0_1px_2px_0_rgba(0,0,0,0.03)] cursor-pointer transition-colors hover:border-[#a1a1aa] focus-visible:outline-none focus-visible:border-[#18181b] focus-visible:ring-2 focus-visible:ring-[#18181b]/10 disabled:opacity-50 font-sans",
            size === "small" ? "h-8 text-xs" : size === "large" ? "h-10 text-sm" : "h-9",
            className
          )}
        >
          <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
            <CalendarIcon className="w-3.5 h-3.5 text-[#71717a] shrink-0" />
            <span className={cn("truncate", !displayStart && "text-[#a1a1aa]")}>
              {displayStart || placeholder[0]}
            </span>
            <span className="text-[#a1a1aa] shrink-0">→</span>
            <span className={cn("truncate", !displayEnd && "text-[#a1a1aa]")}>
              {displayEnd || placeholder[1]}
            </span>
          </span>
          {allowClear && hasValue && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Xóa khoảng ngày"
              onClick={(e) => {
                e.stopPropagation();
                commit(null);
              }}
              className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#e4e4e7] text-[#52525b] hover:bg-[#d4d4d8] shrink-0"
            >
              <X className="w-2.5 h-2.5" />
            </span>
          )}
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-[1250] rounded-lg border border-solid border-[#e4e4e7] bg-white p-3 shadow-[0_12px_28px_-8px_rgba(0,0,0,0.18)] outline-none max-w-[calc(100vw-24px)] overflow-x-auto"
        >
          {Array.isArray(presets) && presets.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pb-2.5 mb-2.5 border-0 border-b border-solid border-[#f4f4f5]">
              {presets.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    const val = typeof p.value === "function" ? p.value() : p.value;
                    commit(val);
                    setOpen(false);
                  }}
                  className="px-2 py-1 rounded bg-[#f4f4f5] hover:bg-[#e4e4e7] text-[11px] font-medium text-[#09090b] border-0 cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}
          <div className="flex flex-col sm:flex-row gap-4">
            <CalendarMonth
              cursor={cursor}
              onPrev={() => setCursor((c) => c.subtract(1, "month"))}
              onNext={() => setCursor((c) => c.add(1, "month"))}
              rangeStart={draftStart || start}
              rangeEnd={draftStart ? null : end}
              hoverDate={draftStart ? hoverDate : null}
              onHoverDate={setHoverDate}
              onPick={handlePick}
              disabledDate={disabledDate}
              showNext={false}
            />
            <div className="hidden sm:block w-[1px] bg-[#f4f4f5]" />
            <div className="hidden sm:block">
              <CalendarMonth
                cursor={cursor.add(1, "month")}
                onPrev={() => setCursor((c) => c.subtract(1, "month"))}
                onNext={() => setCursor((c) => c.add(1, "month"))}
                rangeStart={draftStart || start}
                rangeEnd={draftStart ? null : end}
                hoverDate={draftStart ? hoverDate : null}
                onHoverDate={setHoverDate}
                onPick={handlePick}
                disabledDate={disabledDate}
                showPrev={false}
              />
            </div>
          </div>
          {showTime && start && end && (
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2.5 mt-2.5 border-0 border-t border-solid border-[#f4f4f5]">
              <input
                type="time"
                value={start.format("HH:mm")}
                onChange={(e) => {
                  const [h, m] = String(e.target.value || "00:00").split(":").map(Number);
                  commit([start.hour(h || 0).minute(m || 0), end]);
                }}
                className="h-8 rounded-md border border-solid border-[#e4e4e7] px-2 text-xs font-mono"
              />
              <span className="text-xs text-[#71717a]">→</span>
              <input
                type="time"
                value={end.format("HH:mm")}
                onChange={(e) => {
                  const [h, m] = String(e.target.value || "23:59").split(":").map(Number);
                  commit([start, end.hour(h || 0).minute(m || 0)]);
                }}
                className="h-8 rounded-md border border-solid border-[#e4e4e7] px-2 text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-8 px-3 rounded-md bg-[#18181b] text-[#fafafa] text-xs font-medium border-0 cursor-pointer"
              >
                Xong
              </button>
            </div>
          )}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
};

export default DatePicker;
