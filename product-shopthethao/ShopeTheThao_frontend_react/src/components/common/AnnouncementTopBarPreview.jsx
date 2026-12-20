import React, { useState } from "react";
import { Pause, Play, X, ChevronLeft, ChevronRight, Monitor, Smartphone } from "lucide-react";

/**
 * Helper to pick readable pill text color based on background luminance.
 */
export const getContrastText = (hex = "#FACC15") => {
  const clean = String(hex || "").replace("#", "");
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(clean)) return "#0A0A0A";
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 150 ? "#0A0A0A" : "#FFFFFF";
};

const TickerBarFrame = ({ item, isMobileFrame = false, paused = false, onTogglePause }) => {
  const bg = item?.tickerBgColor || "#0A0A0A";
  const text = item?.tickerTextColor || "#FFFFFF";
  const accent = item?.tickerAccentColor || "#FACC15";
  const anim = String(item?.tickerAnimation || "FADE").toUpperCase();
  const isMarquee = anim === "MARQUEE";
  const badgeText = item?.badgeText?.trim();
  const mainText = item?.title?.trim() || "Nội dung thông báo hiển thị trên đầu trang";
  const ctaLabel = item?.ctaLabel?.trim();
  const badgeInk = getContrastText(accent);

  const marqueeSeconds = Math.max(10, Math.min(28, Math.round(mainText.length * 0.28 + 6)));

  const contentPill = (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      {badgeText && (
        <span
          className="px-1.5 py-[1px] rounded-[3px] text-[10px] font-extrabold uppercase tracking-[0.06em] leading-[1.35] shrink-0"
          style={{ backgroundColor: accent, color: badgeInk }}
        >
          {badgeText}
        </span>
      )}
      <span className="text-[12px] sm:text-[13px] font-medium tracking-[0.015em]">
        {mainText}
      </span>
      {ctaLabel && (
        <span
          className="text-[11.5px] sm:text-[12px] font-bold underline underline-offset-2 shrink-0"
          style={{ color: accent }}
        >
          {ctaLabel} →
        </span>
      )}
    </span>
  );

  return (
    <div
      className="w-full h-[36px] border-b border-black/15 transition-colors duration-300 select-none"
      style={{ backgroundColor: bg, color: text }}
    >
      <div
        className={`w-full h-full px-2.5 sm:px-4 grid items-center gap-2 ${
          isMobileFrame ? "grid-cols-[1fr_auto]" : "grid-cols-[auto_1fr_auto]"
        }`}
      >
        {!isMobileFrame && (
          <div className="flex items-center gap-0.5 opacity-70 shrink-0">
            <span className="w-5 h-5 inline-flex items-center justify-center rounded-full">
              <ChevronLeft className="w-3.5 h-3.5" />
            </span>
            <span className="w-5 h-5 inline-flex items-center justify-center rounded-full">
              <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
        )}

        <div className="min-w-0 overflow-hidden flex items-center justify-center">
          {isMarquee ? (
            <div className="ss-ticker-marquee-viewport w-full overflow-hidden">
              <div
                className={`ss-ticker-marquee-track ${paused ? "is-paused" : ""}`}
                style={{ "--ss-marquee-duration": `${marqueeSeconds}s` }}
              >
                <span className="pr-10 inline-flex items-center">{contentPill}</span>
                <span className="pr-10 inline-flex items-center" aria-hidden="true">
                  {contentPill}
                </span>
              </div>
            </div>
          ) : (
            <div
              key={`${anim}-${mainText}-${badgeText}`}
              className={`min-w-0 max-w-full truncate text-center ${
                anim === "SLIDE" ? "ss-ticker-slide" : "ss-ticker-fade"
              }`}
            >
              <span className="inline-flex items-center gap-1.5 sm:gap-2 max-w-full">
                {badgeText && (
                  <span
                    className="px-1.5 py-[1px] rounded-[3px] text-[10px] font-extrabold uppercase tracking-[0.06em] leading-[1.35] shrink-0"
                    style={{ backgroundColor: accent, color: badgeInk }}
                  >
                    {badgeText}
                  </span>
                )}
                <span className="text-[12px] sm:text-[13px] font-medium truncate">
                  {mainText}
                </span>
                {ctaLabel && !isMobileFrame && (
                  <span
                    className="text-[12px] font-bold underline underline-offset-2 shrink-0"
                    style={{ color: accent }}
                  >
                    {ctaLabel} →
                  </span>
                )}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 opacity-80">
          {!isMobileFrame && (
            <span className="text-[10.5px] font-mono tabular-nums mr-1 opacity-75">
              1/6
            </span>
          )}
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={paused ? "Tiếp tục" : "Tạm dừng"}
            className="w-5 h-5 inline-flex items-center justify-center rounded-full bg-transparent border-0 text-current cursor-pointer hover:opacity-100"
          >
            {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
          </button>
          <span className="w-5 h-5 inline-flex items-center justify-center rounded-full opacity-75">
            <X className="w-3 h-3" />
          </span>
        </div>
      </div>
    </div>
  );
};

const AnnouncementTopBarPreview = ({ item }) => {
  const [paused, setPaused] = useState(false);

  return (
    <div className="flex flex-col gap-4 p-4 bg-[#F1F5F9] rounded-2xl border border-[#E2E8F0]">
      {/* Desktop Preview */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[11px] font-mono font-bold uppercase tracking-wider text-[#475569]">
          <span className="inline-flex items-center gap-1.5">
            <Monitor className="w-3.5 h-3.5" />
            Xem trước Desktop
          </span>
          <span className="text-[#64748B]">
            Hiệu ứng: {String(item?.tickerAnimation || "FADE").toUpperCase()}
          </span>
        </div>
        <div className="rounded-xl overflow-hidden border border-[#CBD5E1] shadow-sm bg-white">
          <TickerBarFrame
            item={item}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
          />
          <div className="h-12 px-4 flex items-center justify-between bg-white border-b border-[#EFEFEF]">
            <span className="text-xs font-extrabold tracking-tight text-[#0A0A0A]">
              STYLESTORE
            </span>
            <div className="hidden sm:flex items-center gap-4 text-[10px] font-bold uppercase tracking-[0.08em] text-[#525252]">
              <span>Sản phẩm</span>
              <span>Hàng mới</span>
              <span>Bán chạy</span>
              <span>Thương hiệu</span>
              <span className="text-[#DC2626]">Outlet</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-16 h-5 rounded bg-[#F5F5F5]" />
              <span className="w-5 h-5 rounded-full bg-[#0A0A0A]/10" />
            </div>
          </div>
          <div className="h-24 bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0A0A0A] px-5 flex flex-col justify-center">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-white/60">
              Bộ sưu tập mùa giải 2026
            </span>
            <span className="text-base font-extrabold text-white mt-0.5">
              Không gian cửa hàng StyleStore
            </span>
          </div>
        </div>
      </div>

      {/* Mobile Preview */}
      <div className="flex flex-col gap-1.5 items-start">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[#475569]">
          <Smartphone className="w-3.5 h-3.5" />
          Xem trước Mobile (375px)
        </span>
        <div className="w-full max-w-[375px] rounded-xl overflow-hidden border border-[#CBD5E1] shadow-sm bg-white">
          <TickerBarFrame
            item={item}
            isMobileFrame
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
          />
          <div className="h-11 px-3 flex items-center justify-between bg-white border-b border-[#EFEFEF]">
            <div className="flex items-center gap-2">
              <span className="w-4 h-3 border-y border-[#0A0A0A] opacity-75" />
              <span className="w-3.5 h-3.5 rounded-full border border-[#0A0A0A] opacity-50" />
            </div>
            <span className="text-[11px] font-extrabold tracking-tight text-[#0A0A0A]">
              STYLESTORE
            </span>
            <div className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full bg-[#0A0A0A]/15" />
              <span className="w-4 h-4 rounded-sm border border-[#0A0A0A]/30" />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Info */}
      <div className="text-[11.5px] text-[#475569] leading-relaxed bg-white/80 rounded-lg px-3 py-2 border border-[#E2E8F0]">
        💡 Bật nhiều thanh thông báo cùng lúc để đầu trang tự động luân phiên theo thứ tự ưu tiên (số lớn hiện trước). Khách hàng có thể bấm nút <strong>← / →</strong>, <strong>Tạm dừng</strong> hoặc <strong>Đóng</strong>.
      </div>
    </div>
  );
};

export default AnnouncementTopBarPreview;
