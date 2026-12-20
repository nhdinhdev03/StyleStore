/**
 * Curated Holiday & Event Announcement Presets (Visual Templates + Importable HTML/CSS/JS Code)
 * Custom HTML + CSS + JS executes inside an opaque-origin sandboxed iframe (zero access to parent DOM, cookies, or JWT).
 */

export const DISPLAY_TYPE_OPTIONS = [
  { value: "POPUP", label: "Popup dịp lễ / toàn màn hình" },
  { value: "TOP_BAR", label: "Thanh thông báo đầu trang (Header)" },
];

export const TICKER_ANIMATION_OPTIONS = [
  { value: "FADE", label: "Mờ dần mượt (Fade)" },
  { value: "SLIDE", label: "Trượt ngang (Slide)" },
  { value: "MARQUEE", label: "Chạy chữ liên tục (Marquee)" },
];

export const TOP_BAR_THEMES = [
  { key: "OBSIDIAN", label: "Đen Obsidian", bg: "#0A0A0A", text: "#FFFFFF", accent: "#FACC15" },
  { key: "EMERALD", label: "Xanh Emerald", bg: "#064E3B", text: "#FFFFFF", accent: "#6EE7B7" },
  { key: "NAVY", label: "Xanh Navy", bg: "#0F172A", text: "#FFFFFF", accent: "#38BDF8" },
  { key: "CRIMSON", label: "Đỏ Flash Sale", bg: "#991B1B", text: "#FFFFFF", accent: "#FDE047" },
  { key: "TET_GOLD", label: "Đỏ Tết & Vàng", bg: "#7F1D1D", text: "#FFFBEB", accent: "#F5D076" },
  { key: "INDIGO", label: "Tím Indigo", bg: "#1E1B4B", text: "#FFFFFF", accent: "#C4B5FD" },
  { key: "CHARCOAL", label: "Xám Than", bg: "#18181B", text: "#F4F4F5", accent: "#FB7185" },
  { key: "MINIMAL", label: "Trắng Tối Giản", bg: "#F8FAFC", text: "#0A0A0A", accent: "#DC2626" },
];

export const TOP_BAR_PRESETS = [
  {
    key: "FREESHIP",
    label: "Freeship 500K",
    values: {
      name: "Thanh thông báo: Miễn phí vận chuyển 500K",
      badgeText: "FREESHIP",
      title: "Miễn phí vận chuyển toàn quốc cho đơn hàng từ 500.000₫",
      ctaLabel: "Mua ngay",
      ctaUrl: "/products",
      tickerBgColor: "#0A0A0A",
      tickerTextColor: "#FFFFFF",
      tickerAccentColor: "#FACC15",
      tickerAnimation: "FADE",
      tickerSpeedMs: 4500,
      displayScope: "ALL_STOREFRONT",
    },
  },
  {
    key: "RETURNS",
    label: "Đổi size 30 ngày",
    values: {
      name: "Thanh thông báo: Đổi size tận nhà 30 ngày",
      badgeText: "CAM KẾT",
      title: "Đổi size tận nhà miễn phí trong 30 ngày · Cam kết chính hãng 100%",
      ctaLabel: "Xem chính sách",
      ctaUrl: "/policy/returns",
      tickerBgColor: "#064E3B",
      tickerTextColor: "#FFFFFF",
      tickerAccentColor: "#6EE7B7",
      tickerAnimation: "SLIDE",
      tickerSpeedMs: 4800,
      displayScope: "ALL_STOREFRONT",
    },
  },
  {
    key: "FLASH_SALE",
    label: "Flash Sale 40%",
    values: {
      name: "Thanh thông báo: Flash Sale Cuối Tuần",
      badgeText: "HOT SALE",
      title: "Ưu đãi lên đến 40% các mẫu giày chạy bộ & áo tập luyện chọn lọc",
      ctaLabel: "Săn deal",
      ctaUrl: "/products?sort=price-asc",
      tickerBgColor: "#991B1B",
      tickerTextColor: "#FFFFFF",
      tickerAccentColor: "#FDE047",
      tickerAnimation: "MARQUEE",
      tickerSpeedMs: 6500,
      displayScope: "ALL_STOREFRONT",
    },
  },
  {
    key: "NEW_DROP",
    label: "Hàng mới 2026",
    values: {
      name: "Thanh thông báo: Hàng mới mùa giải 2026",
      badgeText: "MỚI",
      title: "Hàng mới về mùa giải 2026 — Khám phá bộ sưu tập thể thao ngay",
      ctaLabel: "Khám phá",
      ctaUrl: "/products?sort=newest",
      tickerBgColor: "#0F172A",
      tickerTextColor: "#FFFFFF",
      tickerAccentColor: "#38BDF8",
      tickerAnimation: "SLIDE",
      tickerSpeedMs: 4800,
      displayScope: "ALL_STOREFRONT",
    },
  },
  {
    key: "TET_TOPBAR",
    label: "Chào Tết",
    values: {
      name: "Thanh thông báo: Chúc Mừng Năm Mới",
      badgeText: "XUÂN 2027",
      title: "StyleStore chúc Quý Khách Năm Mới An Khang Thịnh Vượng — Giao hàng xuyên Tết",
      ctaLabel: "Xem BST Xuân",
      ctaUrl: "/products?sort=newest",
      tickerBgColor: "#7F1D1D",
      tickerTextColor: "#FFFBEB",
      tickerAccentColor: "#F5D076",
      tickerAnimation: "MARQUEE",
      tickerSpeedMs: 7000,
      displayScope: "ALL_STOREFRONT",
    },
  },
  {
    key: "NOEL_TOPBAR",
    label: "Giáng Sinh",
    values: {
      name: "Thanh thông báo: Mùa Giáng Sinh",
      badgeText: "NOEL",
      title: "Mừng Giáng Sinh an lành — Quà tặng thể thao ấm áp, giao nhanh toàn quốc",
      ctaLabel: "Chọn quà",
      ctaUrl: "/products",
      tickerBgColor: "#0F3D2E",
      tickerTextColor: "#FFFFFF",
      tickerAccentColor: "#FECDD3",
      tickerAnimation: "FADE",
      tickerSpeedMs: 5000,
      displayScope: "ALL_STOREFRONT",
    },
  },
  {
    key: "SUPPORT",
    label: "Hotline CSKH",
    values: {
      name: "Thanh thông báo: Hỗ trợ tư vấn size",
      badgeText: "HỖ TRỢ",
      title: "Hotline tư vấn chọn size & đơn hàng 1900 6868 (08:00 – 21:00 mỗi ngày)",
      ctaLabel: "Liên hệ",
      ctaUrl: "/about",
      tickerBgColor: "#18181B",
      tickerTextColor: "#F4F4F5",
      tickerAccentColor: "#FB7185",
      tickerAnimation: "FADE",
      tickerSpeedMs: 5000,
      displayScope: "HOME_ONLY",
    },
  },
];

export const POPUP_SIZE_OPTIONS = [
  { value: "FULLSCREEN", label: "Toàn màn hình tự do (Không khung sẵn — Hợp Import Code)", widthClass: "max-w-[94vw] w-[94vw]", modalWidth: "94vw", defaultHeight: 740 },
  { value: "XLARGE", label: "Khung rất lớn (1040px)", widthClass: "max-w-[1040px]", modalWidth: 1040, defaultHeight: 680 },
  { value: "LARGE", label: "Khung lớn (860px)", widthClass: "max-w-[860px]", modalWidth: 860, defaultHeight: 620 },
  { value: "MEDIUM", label: "Khung vừa (680px)", widthClass: "max-w-[680px]", modalWidth: 680, defaultHeight: 520 },
];

export const getPopupSizeConfig = (sizeKey = "LARGE") =>
  POPUP_SIZE_OPTIONS.find((opt) => opt.value === String(sizeKey || "LARGE").toUpperCase()) ||
  POPUP_SIZE_OPTIONS[2];

export const ANNOUNCEMENT_THEMES = {
  TET: {
    key: "TET",
    label: "Tết Nguyên Đán (Đỏ Son & Vàng Kim)",
    bgStyle: "linear-gradient(145deg, #8B0F1A 0%, #590710 58%, #3B040A 100%)",
    borderColor: "rgba(245, 208, 118, 0.55)",
    badgeBg: "rgba(245, 208, 118, 0.16)",
    badgeText: "#FDE68A",
    titleColor: "#FFFBEB",
    subtitleColor: "#F5D076",
    bodyColor: "rgba(255, 251, 235, 0.88)",
    ctaBg: "linear-gradient(135deg, #F5D076 0%, #D99B26 100%)",
    ctaText: "#2D070A",
    accentGlow: "rgba(245, 208, 118, 0.22)",
    isDark: true,
  },
  NATIONAL_DAY: {
    key: "NATIONAL_DAY",
    label: "Lễ Quốc Khánh / 30-4 (Đỏ Cờ & Sao Vàng)",
    bgStyle: "linear-gradient(145deg, #B91C1C 0%, #8A0E16 60%, #5B080D 100%)",
    borderColor: "rgba(253, 224, 71, 0.55)",
    badgeBg: "rgba(253, 224, 71, 0.18)",
    badgeText: "#FEF08A",
    titleColor: "#FFFFFF",
    subtitleColor: "#FDE047",
    bodyColor: "rgba(255, 255, 255, 0.90)",
    ctaBg: "#FACC15",
    ctaText: "#450A0A",
    accentGlow: "rgba(250, 204, 21, 0.22)",
    isDark: true,
  },
  CHRISTMAS: {
    key: "CHRISTMAS",
    label: "Giáng Sinh / Noel (Xanh Thông & Vàng Ấm)",
    bgStyle: "linear-gradient(145deg, #0F3D2E 0%, #09261D 60%, #071B15 100%)",
    borderColor: "rgba(234, 197, 120, 0.45)",
    badgeBg: "rgba(225, 29, 46, 0.24)",
    badgeText: "#FECDD3",
    titleColor: "#FFFFFF",
    subtitleColor: "#F3D38C",
    bodyColor: "rgba(236, 253, 245, 0.86)",
    ctaBg: "#E11D2E",
    ctaText: "#FFFFFF",
    accentGlow: "rgba(243, 211, 140, 0.18)",
    isDark: true,
  },
  MID_AUTUMN: {
    key: "MID_AUTUMN",
    label: "Tết Trung Thu (Xanh Đêm & Trăng Vàng)",
    bgStyle: "linear-gradient(145deg, #16224A 0%, #0E1533 60%, #090E23 100%)",
    borderColor: "rgba(251, 191, 36, 0.48)",
    badgeBg: "rgba(251, 191, 36, 0.16)",
    badgeText: "#FDE68A",
    titleColor: "#FFFDF5",
    subtitleColor: "#FBBF24",
    bodyColor: "rgba(226, 232, 240, 0.88)",
    ctaBg: "linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)",
    ctaText: "#1E1B4B",
    accentGlow: "rgba(251, 191, 36, 0.24)",
    isDark: true,
  },
  BLACK_FRIDAY: {
    key: "BLACK_FRIDAY",
    label: "Black Friday / Siêu Sale (Đen Obsidian & Đỏ)",
    bgStyle: "linear-gradient(145deg, #141720 0%, #0B0D12 65%, #1A0B0E 100%)",
    borderColor: "rgba(225, 29, 46, 0.55)",
    badgeBg: "rgba(225, 29, 46, 0.2)",
    badgeText: "#FDA4AF",
    titleColor: "#FFFFFF",
    subtitleColor: "#FB7185",
    bodyColor: "rgba(226, 232, 240, 0.85)",
    ctaBg: "#E11D2E",
    ctaText: "#FFFFFF",
    accentGlow: "rgba(225, 29, 46, 0.24)",
    isDark: true,
  },
  MINIMAL: {
    key: "MINIMAL",
    label: "Tối giản StyleStore (Trắng Thanh Lịch)",
    bgStyle: "linear-gradient(160deg, #FFFFFF 0%, #F8FAFC 100%)",
    borderColor: "#E2E8F0",
    badgeBg: "#F1F5F9",
    badgeText: "#0F172A",
    titleColor: "#0F172A",
    subtitleColor: "#E11D2E",
    bodyColor: "#475569",
    ctaBg: "#0F172A",
    ctaText: "#FFFFFF",
    accentGlow: "rgba(15, 23, 42, 0.06)",
    isDark: false,
  },
};

export const ANNOUNCEMENT_EFFECTS = [
  { value: "BLOSSOM", label: "Hoa mai / Hoa đào rơi" },
  { value: "SNOW", label: "Tuyết rơi mùa đông" },
  { value: "CONFETTI", label: "Pháo giấy lễ hội" },
  { value: "STARS", label: "Ánh sao lấp lánh" },
  { value: "NONE", label: "Không hiệu ứng rơi" },
];

export const DISPLAY_SCOPE_OPTIONS = [
  { value: "HOME_ONLY", label: "Chỉ trang chủ (đường dẫn đầu /)" },
  { value: "ALL_STOREFRONT", label: "Toàn bộ trang cửa hàng" },
];

export const DISPLAY_FREQUENCY_OPTIONS = [
  { value: "ONCE_PER_SESSION", label: "1 lần mỗi phiên mở trình duyệt" },
  { value: "ONCE_PER_DAY", label: "1 lần mỗi ngày" },
  { value: "EVERY_VISIT", label: "Mỗi lần truy cập đường dẫn đầu" },
];

export const TEMPLATE_HOLIDAY_PRESETS = [
  {
    key: "TET",
    label: "Tết Nguyên Đán",
    values: {
      name: "Chúc Mừng Năm Mới — Xuân An Khang",
      renderMode: "TEMPLATE",
      popupSize: "LARGE",
      themePreset: "TET",
      effectType: "BLOSSOM",
      badgeText: "CHÚC MỪNG NĂM MỚI · XUÂN AN KHANG",
      title: "An Khang Thịnh Vượng — Vạn Sự Như Ý",
      subtitle: "StyleStore kính chúc Quý Khách một năm mới bứt phá & tràn đầy năng lượng!",
      message:
        "Cảm ơn bạn đã luôn đồng hành cùng StyleStore trong suốt chặng đường vừa qua.\nKính chúc bạn và gia đình một mùa Xuân bình an, mạnh khỏe và sẵn sàng chinh phục mọi mục tiêu mới.",
      ctaLabel: "Khám phá Bộ Sưu Tập Xuân",
      ctaUrl: "/products?sort=newest",
      displayScope: "HOME_ONLY",
      displayFrequency: "ONCE_PER_SESSION",
    },
  },
  {
    key: "LE_30_4",
    label: "Lễ 30/4 - 1/5",
    values: {
      name: "Chào Mừng Đại Lễ 30/4 - 1/5",
      renderMode: "TEMPLATE",
      popupSize: "LARGE",
      themePreset: "NATIONAL_DAY",
      effectType: "STARS",
      badgeText: "ĐẠI LỄ 30/04 — 01/05",
      title: "Tự Hào Việt Nam — Mừng Ngày Thống Nhất",
      subtitle: "Kính chúc Quý Khách kỳ nghỉ lễ trọn vẹn niềm vui bên gia đình & bạn bè",
      message:
        "Hệ thống cửa hàng và giao hàng toàn quốc của StyleStore vẫn hoạt động xuyên lễ.\nĐừng bỏ lỡ những trang bị thể thao thoáng mát cho chuyến du lịch và rèn luyện của bạn!",
      ctaLabel: "Mua sắm kỳ nghỉ lễ",
      ctaUrl: "/products",
      displayScope: "HOME_ONLY",
      displayFrequency: "ONCE_PER_SESSION",
    },
  },
  {
    key: "QUOC_KHANH",
    label: "Quốc Khánh 2/9",
    values: {
      name: "Chào Mừng Quốc Khánh 2/9",
      renderMode: "TEMPLATE",
      popupSize: "LARGE",
      themePreset: "NATIONAL_DAY",
      effectType: "STARS",
      badgeText: "QUỐC KHÁNH NƯỚC CHXHCN VIỆT NAM · 02/09",
      title: "Rạng Rỡ Sắc Cờ — Tự Hào Dân Tộc",
      subtitle: "Hoàng Sa, Trường Sa là của Việt Nam",
      message:
        "StyleStore trân trọng gửi lời chúc tốt đẹp nhất đến Quý Khách nhân dịp Quốc Khánh 2/9.\nChúc bạn có những ngày nghỉ lễ bình an, ý nghĩa và tràn ngập năng lượng tích cực.",
      ctaLabel: "Xem bộ sưu tập mới",
      ctaUrl: "/products?sort=newest",
      displayScope: "HOME_ONLY",
      displayFrequency: "ONCE_PER_SESSION",
    },
  },
  {
    key: "MID_AUTUMN",
    label: "Tết Trung Thu",
    values: {
      name: "Chúc Mừng Tết Trung Thu Đoàn Viên",
      renderMode: "TEMPLATE",
      popupSize: "LARGE",
      themePreset: "MID_AUTUMN",
      effectType: "STARS",
      badgeText: "TẾT ĐOÀN VIÊN · TRĂNG RẰM THÁNG 8",
      title: "Trung Thu Ấm Áp — Tròn Đầy Yêu Thương",
      subtitle: "Chúc Quý Khách và gia đình đêm hội Trăng Rằm an nhiên, hạnh phúc",
      message:
        "Cùng StyleStore tận hưởng không khí thu dịu mát và nâng cấp tủ đồ thể thao năng động cho mùa mới.",
      ctaLabel: "Khám phá BST Mùa Thu",
      ctaUrl: "/products",
      displayScope: "HOME_ONLY",
      displayFrequency: "ONCE_PER_SESSION",
    },
  },
  {
    key: "CHRISTMAS",
    label: "Giáng Sinh / Noel",
    values: {
      name: "Chúc Mừng Giáng Sinh An Lành",
      renderMode: "TEMPLATE",
      popupSize: "LARGE",
      themePreset: "CHRISTMAS",
      effectType: "SNOW",
      badgeText: "MERRY CHRISTMAS · SEASON OF JOY",
      title: "Giáng Sinh An Lành — Hạnh Phúc Trọn Vẹn",
      subtitle: "StyleStore gửi tặng hơi ấm mùa lễ hội đến mọi bước chạy của bạn",
      message:
        "Chúc bạn một mùa Noel tràn ngập tiếng cười, sức khỏe dồi dào và những món quà thể thao ý nghĩa dành cho người thân yêu.",
      ctaLabel: "Chọn quà Giáng Sinh",
      ctaUrl: "/products?sort=bestseller",
      displayScope: "HOME_ONLY",
      displayFrequency: "ONCE_PER_SESSION",
    },
  },
  {
    key: "BLACK_FRIDAY",
    label: "Black Friday",
    values: {
      name: "Black Friday — Bùng Nổ Ưu Đãi",
      renderMode: "TEMPLATE",
      popupSize: "LARGE",
      themePreset: "BLACK_FRIDAY",
      effectType: "CONFETTI",
      badgeText: "BLACK FRIDAY · LIMITED EDITION",
      title: "Bứt Phá Giới Hạn — Săn Deal Đỉnh Cao",
      subtitle: "Cơ hội sở hữu giày chạy bộ & trang phục chính hãng với mức giá tốt nhất năm",
      message:
        "Số lượng size đẹp có hạn — đừng bỏ lỡ các dòng Nike, Adidas, Puma, Garmin chính hãng sẵn kho giao nhanh toàn quốc.",
      ctaLabel: "Săn ưu đãi OUTLET ngay",
      ctaUrl: "/products?sort=price-asc",
      displayScope: "HOME_ONLY",
      displayFrequency: "ONCE_PER_SESSION",
    },
  },
];

export const CUSTOM_CODE_PRESETS = [
  {
    key: "TET_LIXI_FIREWORKS",
    label: "Code JS: Thiệp Tết + Mở Lì Xì + Pháo Hoa",
    name: "Thiệp Tết Lì Xì & Pháo Hoa (HTML + CSS + JS)",
    popupSize: "LARGE",
    customHtml: `<div class="tet-stage">
  <canvas id="fwCanvas" class="fw-canvas"></canvas>
  <div class="card">
    <div class="corner tl"></div><div class="corner tr"></div>
    <div class="corner bl"></div><div class="corner br"></div>
    <div class="eyebrow">XUÂN MỚI · STYLESTORE</div>
    <h1>Chúc Mừng Năm Mới</h1>
    <p class="sub">AN KHANG THỊNH VƯỢNG · VẠN SỰ NHƯ Ý</p>
    <p class="desc">
      Kính chúc Quý Khách cùng gia đình một năm mới bình an, dồi dào sức khỏe,
      tài lộc sung túc và luôn rạng rỡ phong cách trong từng khoảnh khắc đầu xuân.
    </p>
    <button id="lixiBtn" type="button" class="lixi-btn">Mở lì xì &amp; hái lộc đầu xuân</button>
    <div id="fortuneBox" class="fortune">Quẻ đầu xuân: Khai xuân thuận lợi — Rạng rỡ cả năm!</div>
    <div class="cta-row">
      <a href="/products?sort=newest" class="shop-link">Khám phá Bộ Sưu Tập Xuân →</a>
    </div>
  </div>
</div>`,
    customCss: `.tet-stage {
  position: relative;
  min-height: 560px;
  padding: 32px 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at 50% 0%, #9b111e 0%, #5a070f 60%, #340308 100%);
  color: #fffbeb;
  overflow: hidden;
}
.fw-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.card {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 680px;
  padding: 40px 32px 34px;
  border-radius: 18px;
  border: 1.5px solid rgba(245, 208, 118, 0.58);
  background: rgba(58, 6, 12, 0.68);
  backdrop-filter: blur(6px);
  box-shadow: inset 0 0 0 6px rgba(245, 208, 118, 0.12), 0 24px 60px rgba(0,0,0,0.45);
  text-align: center;
}
.corner {
  position: absolute;
  width: 18px;
  height: 18px;
  border-color: #f5d076;
  border-style: solid;
}
.tl { top: 12px; left: 12px; border-width: 2px 0 0 2px; }
.tr { top: 12px; right: 12px; border-width: 2px 2px 0 0; }
.bl { bottom: 12px; left: 12px; border-width: 0 0 2px 2px; }
.br { bottom: 12px; right: 12px; border-width: 0 2px 2px 0; }
.eyebrow {
  display: inline-block;
  padding: 6px 18px;
  border-radius: 999px;
  border: 1px solid rgba(245, 208, 118, 0.55);
  background: rgba(245, 208, 118, 0.14);
  color: #fde68a;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.18em;
  margin-bottom: 16px;
}
h1 {
  font-size: clamp(30px, 5vw, 44px);
  font-weight: 800;
  margin: 0;
  background: linear-gradient(90deg, #fef08a 0%, #f5c35b 50%, #fef08a 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}
.sub {
  margin: 10px 0 18px;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.18em;
  color: #fde68a;
}
.desc {
  max-width: 520px;
  margin: 0 auto 26px;
  font-size: 15px;
  line-height: 1.72;
  color: rgba(255, 251, 235, 0.9);
}
.lixi-btn {
  width: 100%;
  max-width: 420px;
  padding: 15px 26px;
  border-radius: 12px;
  border: 1.5px solid #f5d076;
  background: linear-gradient(135deg, #b91c1c 0%, #7f1018 100%);
  color: #fffbeb;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 10px 26px rgba(0,0,0,0.3);
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}
.lixi-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 14px 32px rgba(245, 208, 118, 0.25);
}
.fortune {
  margin: 18px auto 0;
  padding: 12px 18px;
  max-width: 480px;
  border-radius: 10px;
  background: rgba(245, 208, 118, 0.12);
  border: 1px dashed rgba(245, 208, 118, 0.5);
  color: #fef08a;
  font-size: 14px;
  font-weight: 600;
  transition: transform 0.2s ease;
}
.cta-row { margin-top: 22px; }
.shop-link {
  display: inline-block;
  padding: 11px 24px;
  border-radius: 999px;
  background: linear-gradient(135deg, #fde68a 0%, #d99b26 100%);
  color: #340308;
  font-size: 13.5px;
  font-weight: 800;
  text-decoration: none;
}`,
    customJs: `const fortunes = [
  "Quẻ Đại Cát: Khai xuân bứt phá — Vạn sự hanh thông, tài lộc dồi dào!",
  "Quẻ Như Ý: Sức khỏe sung mãn — Mọi hành trình đều vững bước thành công!",
  "Quẻ Phú Quý: Gặp nhiều may mắn — Công danh thăng tiến, gia đạo bình an!",
  "Quẻ An Khang: Năng lượng tràn đầy — Chinh phục mọi cột mốc mới năm nay!",
];
const btn = document.getElementById("lixiBtn");
const box = document.getElementById("fortuneBox");
const canvas = document.getElementById("fwCanvas");
const ctx = canvas.getContext("2d");
const particles = [];

function resize() {
  canvas.width = canvas.offsetWidth || 800;
  canvas.height = canvas.offsetHeight || 560;
}
resize();
window.addEventListener("resize", resize);

function burst(x, y, count) {
  const colors = ["#fde047", "#f59e0b", "#fb7185", "#fffbeb", "#facc15"];
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
    const speed = 1.6 + Math.random() * 4.4;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.2,
      life: 1,
      size: 2.2 + Math.random() * 2.5,
      color: colors[i % colors.length],
    });
  }
}

function tick() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.05;
    p.life -= 0.016;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(tick);
}
tick();
setInterval(() => {
  burst(80 + Math.random() * (canvas.width - 160), 60 + Math.random() * 180, 26);
}, 1800);

btn?.addEventListener("click", () => {
  const pick = fortunes[Math.floor(Math.random() * fortunes.length)];
  box.textContent = pick;
  box.style.transform = "scale(1.04)";
  setTimeout(() => { box.style.transform = "scale(1)"; }, 220);
  burst(canvas.width * 0.3, canvas.height * 0.32, 36);
  burst(canvas.width * 0.7, canvas.height * 0.32, 36);
});`,
  },
  {
    key: "NATIONAL_PRIDE_JS",
    label: "Code JS: Quốc Khánh 2/9 + Pháo Hoa",
    name: "Đại Lễ Quốc Khánh 2/9 — Pháo Hoa (HTML + CSS + JS)",
    popupSize: "LARGE",
    customHtml: `<div class="vn-stage">
  <canvas id="vnCanvas" class="bg-canvas"></canvas>
  <div class="vn-content">
    <span class="pill">QUỐC KHÁNH 02/09 · STYLESTORE</span>
    <h1>Tự Hào Việt Nam<br/>Vững Bước Tương Lai</h1>
    <p class="desc">Hoàng Sa, Trường Sa là của Việt Nam. Chúc Quý Khách kỳ nghỉ lễ bình an, hạnh phúc và tràn đầy năng lượng!</p>
    <a class="cta" href="/products">Khám phá sản phẩm ngay →</a>
  </div>
</div>`,
    customCss: `.vn-stage {
  position: relative;
  min-height: 520px;
  padding: 48px 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  background: linear-gradient(145deg, #c8102e 0%, #8a0c1e 65%, #550712 100%);
  color: #ffffff;
  overflow: hidden;
}
.bg-canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.vn-content { position: relative; z-index: 2; max-width: 600px; }
.pill {
  display: inline-block;
  padding: 6px 18px;
  border-radius: 999px;
  background: rgba(253, 224, 71, 0.2);
  border: 1px solid rgba(253, 224, 71, 0.65);
  color: #fef08a;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.16em;
  margin-bottom: 18px;
}
h1 { font-size: clamp(30px, 5vw, 44px); font-weight: 800; line-height: 1.2; margin: 0 0 16px; }
.desc { font-size: 15.5px; line-height: 1.72; color: rgba(255,255,255,0.92); margin: 0 0 28px; }
.cta {
  display: inline-block;
  padding: 14px 30px;
  border-radius: 999px;
  background: #facc15;
  color: #450a0a;
  font-weight: 800;
  font-size: 14px;
  text-decoration: none;
  box-shadow: 0 12px 28px rgba(0,0,0,0.28);
}`,
    customJs: `const c = document.getElementById("vnCanvas");
const ctx = c.getContext("2d");
const sparks = [];
function fit() { c.width = c.offsetWidth || 800; c.height = c.offsetHeight || 520; }
fit(); window.addEventListener("resize", fit);
function boom(x, y) {
  for (let i = 0; i < 30; i++) {
    const a = (Math.PI * 2 * i) / 30;
    const sp = 1.5 + Math.random() * 3.5;
    sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1 });
  }
}
function loop() {
  ctx.clearRect(0, 0, c.width, c.height);
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.x += s.vx; s.y += s.vy; s.vy += 0.04; s.life -= 0.015;
    if (s.life <= 0) { sparks.splice(i, 1); continue; }
    ctx.globalAlpha = s.life;
    ctx.fillStyle = "#fde047";
    ctx.beginPath(); ctx.arc(s.x, s.y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(loop);
}
loop();
boom(c.width * 0.25, 130); boom(c.width * 0.75, 130);
setInterval(() => boom(90 + Math.random() * (c.width - 180), 70 + Math.random() * 180), 1600);`,
  },
  {
    key: "NOEL_CANVAS_SNOW",
    label: "Code JS: Giáng Sinh Tuyết Rơi Canvas",
    name: "Thiệp Giáng Sinh Tuyết Rơi (HTML + CSS + JS)",
    popupSize: "LARGE",
    customHtml: `<div class="noel-stage">
  <canvas id="snowCanvas" class="snow-canvas"></canvas>
  <div class="card">
    <span class="tag">MERRY CHRISTMAS · STYLESTORE</span>
    <h1>Giáng Sinh An Lành<br/>&amp; Năm Mới Hạnh Phúc</h1>
    <p class="text">
      Cảm ơn bạn đã tin chọn StyleStore. Chúc bạn mùa lễ hội ngập tràn yêu thương,
      sức khỏe dồi dào và những bước chạy thật hứng khởi!
    </p>
    <a class="btn" href="/products?sort=bestseller">Khám Phá Quà Tặng Thể Thao →</a>
  </div>
</div>`,
    customCss: `.noel-stage {
  position: relative;
  min-height: 520px;
  padding: 40px 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(155deg, #0d3b2e 0%, #08241c 60%, #051612 100%);
  overflow: hidden;
  color: #fff;
}
.snow-canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.card {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 620px;
  padding: 42px 32px;
  border-radius: 18px;
  border: 1px solid rgba(243, 211, 140, 0.45);
  background: rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(6px);
  text-align: center;
}
.tag {
  display: inline-block;
  padding: 6px 16px;
  border-radius: 999px;
  background: rgba(225, 29, 46, 0.3);
  border: 1px solid rgba(254, 205, 211, 0.45);
  color: #fecdd3;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.16em;
  margin-bottom: 16px;
}
h1 { font-size: clamp(28px, 4.8vw, 40px); font-weight: 800; line-height: 1.24; margin: 0 0 16px; color: #fefce8; }
.text { max-width: 480px; margin: 0 auto 28px; font-size: 15px; line-height: 1.72; color: rgba(236, 253, 245, 0.9); }
.btn {
  display: inline-block;
  padding: 14px 28px;
  border-radius: 999px;
  background: #e11d2e;
  color: #ffffff;
  font-weight: 700;
  font-size: 14px;
  text-decoration: none;
  box-shadow: 0 10px 24px rgba(225, 29, 46, 0.38);
}`,
    customJs: `const c = document.getElementById("snowCanvas");
const ctx = c.getContext("2d");
function fit() { c.width = c.offsetWidth || 800; c.height = c.offsetHeight || 520; }
fit(); window.addEventListener("resize", fit);
const flakes = Array.from({ length: 65 }, () => ({
  x: Math.random() * c.width,
  y: Math.random() * c.height,
  r: 1.2 + Math.random() * 3.2,
  vy: 0.6 + Math.random() * 1.4,
  vx: -0.4 + Math.random() * 0.8,
}));
function draw() {
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  flakes.forEach((f) => {
    f.y += f.vy; f.x += f.vx;
    if (f.y > c.height) { f.y = -6; f.x = Math.random() * c.width; }
    if (f.x > c.width) f.x = 0; if (f.x < 0) f.x = c.width;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
  });
  requestAnimationFrame(draw);
}
draw();`,
  },
];

/**
 * Parses an imported single-file .html document into separated { customHtml, customCss, customJs }
 * so Admin can drop in complete HTML+CSS+JS holiday designs cleanly.
 */
export const parseImportedHtmlDocument = (rawText = "") => {
  const source = String(rawText || "");
  const cssChunks = [];
  const jsChunks = [];

  const withoutScripts = source.replace(
    /<\s*script\b([^>]*)>([\s\S]*?)<\s*\/\s*script\s*>/gi,
    (_, attrs, jsBody) => {
      // Only capture inline JS blocks (skip external src= script tags)
      if (!/\bsrc\s*=/i.test(attrs || "") && jsBody && jsBody.trim()) {
        jsChunks.push(jsBody.trim());
      }
      return "";
    }
  );

  const withoutStyles = withoutScripts.replace(
    /<\s*style\b[^>]*>([\s\S]*?)<\s*\/\s*style\s*>/gi,
    (_, cssBody) => {
      if (cssBody && cssBody.trim()) {
        cssChunks.push(cssBody.trim());
      }
      return "";
    }
  );

  const bodyMatch = withoutStyles.match(/<\s*body\b[^>]*>([\s\S]*?)<\s*\/\s*body\s*>/i);
  const htmlContent = (bodyMatch ? bodyMatch[1] : withoutStyles)
    .replace(/<!DOCTYPE[^>]*>/gi, "")
    .replace(/<\/?(html|head|meta|title|link|base)\b[^>]*>/gi, "")
    .trim();

  const customCss = cssChunks.join("\n\n").trim();
  const isFullViewport =
    /position\s*:\s*fixed[\s\S]{0,160}(inset\s*:\s*0|width\s*:\s*100vw|height\s*:\s*100vh)/i.test(
      customCss
    );

  return {
    customHtml: htmlContent,
    customCss,
    customJs: jsChunks.join("\n\n").trim(),
    suggestedPopupSize: isFullViewport ? "FULLSCREEN" : "LARGE",
  };
};
