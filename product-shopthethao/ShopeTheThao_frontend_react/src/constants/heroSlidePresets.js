import { getUploadImageUrl } from "config/env";

export const resolveHeroImageUrl = (rawSrc) => {
  if (!rawSrc || typeof rawSrc !== "string") return "";
  const trimmed = rawSrc.trim();
  if (!trimmed) return "";
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("/images/")
  ) {
    return trimmed;
  }
  return getUploadImageUrl(trimmed);
};

export const BUILTIN_HERO_IMAGES = [
  {
    label: "Chiến dịch Flagship Studio",
    url: "/images/hero-flagship.jpg",
  },
  {
    label: "Athletic Editorial Dark",
    url: "/images/auth-editorial.jpg",
  },
  {
    label: "Urban Running Sunset",
    url: "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fm=webp&fit=crop&w=1600&q=85",
  },
  {
    label: "Training Gym Studio",
    url: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fm=webp&fit=crop&w=1600&q=85",
  },
  {
    label: "Strength & Performance",
    url: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fm=webp&fit=crop&w=1600&q=85",
  },
];

export const FOCAL_POINT_OPTIONS = [
  { value: "CENTER", label: "Giữa ảnh (Center)" },
  { value: "TOP", label: "Ưu tiên phía trên (Top)" },
  { value: "BOTTOM", label: "Ưu tiên phía dưới (Bottom)" },
  { value: "LEFT", label: "Lệch trái (Left)" },
  { value: "RIGHT", label: "Lệch phải (Right)" },
];

export const FOCAL_OBJECT_POSITION = {
  CENTER: "center center",
  TOP: "center top",
  BOTTOM: "center bottom",
  LEFT: "left center",
  RIGHT: "right center",
};

export const TEXT_ALIGN_OPTIONS = [
  { value: "LEFT", label: "Căn trái" },
  { value: "CENTER", label: "Căn giữa" },
  { value: "RIGHT", label: "Căn phải" },
];

export const TEXT_THEME_OPTIONS = [
  { value: "LIGHT", label: "Chữ sáng (nền tối)" },
  { value: "DARK", label: "Chữ tối (nền sáng)" },
];

export const OVERLAY_STYLE_OPTIONS = [
  { value: "DARK_GRADIENT", label: "Gradient Obsidian tối" },
  { value: "CRIMSON_GLOW", label: "Ánh đỏ Flagship" },
  { value: "NAVY_BLUE", label: "Xanh Navy sâu" },
  { value: "SOFT_LIGHT", label: "Phủ sáng sương mờ" },
  { value: "NONE", label: "Không phủ lớp màu" },
];

export const TRANSITION_EFFECT_OPTIONS = [
  { value: "KEN_BURNS", label: "Ken Burns (Zoom điện ảnh)" },
  { value: "FADE", label: "Mờ dần mượt (Fade)" },
  { value: "SLIDE_LEFT", label: "Trượt ngang (Slide)" },
  { value: "ZOOM_OUT", label: "Thu phóng nhẹ (Zoom Out)" },
];

export const ACCENT_COLOR_SWATCHES = [
  { label: "Đỏ Flagship", value: "#E12D39" },
  { label: "Hồng San hô", value: "#FB7185" },
  { label: "Xanh Điện", value: "#60A5FA" },
  { label: "Vàng Năng lượng", value: "#FBBF24" },
  { label: "Xanh Ngọc", value: "#34D399" },
  { label: "Trắng Bạc", value: "#E2E8F0" },
];

export const CTA_URL_SUGGESTIONS = [
  { label: "Tất cả sản phẩm", value: "/products" },
  { label: "Hàng mới về", value: "/products?sort=newest" },
  { label: "Bán chạy nhất", value: "/products?sort=bestseller" },
  { label: "OUTLET · Giá tốt", value: "/products?sort=price-asc" },
  { label: "Về StyleStore", value: "/about" },
  { label: "Liên hệ & Hỗ trợ", value: "/contact" },
];

export const buildOverlayBackground = (overlayStyle = "DARK_GRADIENT", opacityPct = 72) => {
  const alpha = Math.max(0, Math.min(0.95, Number(opacityPct ?? 72) / 100));
  const soft = (alpha * 0.58).toFixed(3);
  const edge = (alpha * 0.16).toFixed(3);
  const main = alpha.toFixed(3);

  switch (String(overlayStyle || "DARK_GRADIENT").toUpperCase()) {
    case "CRIMSON_GLOW":
      return `radial-gradient(circle at 82% 24%, rgba(200, 30, 43, ${(alpha * 0.48).toFixed(3)}) 0%, transparent 56%), linear-gradient(95deg, rgba(11, 13, 24, ${main}) 0%, rgba(16, 12, 24, ${soft}) 52%, rgba(6, 11, 21, ${edge}) 100%)`;
    case "NAVY_BLUE":
      return `radial-gradient(circle at 85% 22%, rgba(37, 99, 235, ${(alpha * 0.42).toFixed(3)}) 0%, transparent 55%), linear-gradient(95deg, rgba(6, 14, 34, ${main}) 0%, rgba(10, 22, 48, ${soft}) 52%, rgba(6, 11, 21, ${edge}) 100%)`;
    case "SOFT_LIGHT":
      return `linear-gradient(95deg, rgba(248, 250, 252, ${main}) 0%, rgba(241, 245, 249, ${soft}) 55%, rgba(255, 255, 255, ${edge}) 100%)`;
    case "NONE":
      return "none";
    case "DARK_GRADIENT":
    default:
      return `linear-gradient(95deg, rgba(6, 11, 21, ${main}) 0%, rgba(6, 11, 21, ${soft}) 52%, rgba(6, 11, 21, ${edge}) 100%)`;
  }
};

export const DEFAULT_HERO_SLIDES = [
  {
    id: "default-athletic-2026",
    name: "Flagship Hiệu Suất 2026",
    eyebrow: "BỘ SƯU TẬP HIỆU SUẤT 2026",
    headline: "Chuyển động chuẩn xác.",
    accentLine: "Phong cách bền bỉ.",
    subtitle:
      "Trang bị chạy bộ, tập luyện và thời trang thể thao tối giản — chất liệu thoáng khí, form chuẩn, sẵn sàng giao nhanh toàn quốc.",
    imageUrl: "/images/hero-flagship.jpg",
    mobileImageUrl: "",
    imageAlt: "Vận động viên trong bộ sưu tập thể thao StyleStore 2026",
    focalPoint: "CENTER",
    textAlign: "LEFT",
    overlayStyle: "DARK_GRADIENT",
    overlayOpacity: 74,
    accentColor: "#E12D39",
    textTheme: "LIGHT",
    primaryCtaLabel: "Mua sắm bộ sưu tập",
    primaryCtaUrl: "/products",
    secondaryCtaLabel: "Hàng mới về",
    secondaryCtaUrl: "/products?sort=newest",
    showSpotlight: true,
    spotlightProductId: null,
    transitionEffect: "KEN_BURNS",
    autoplayDurationMs: 6500,
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "default-urban-running",
    name: "Urban Running Studio",
    eyebrow: "URBAN RUNNING · STUDIO DROP",
    headline: "Tối ưu từng bước chạy.",
    accentLine: "Nhẹ nhàng & bứt tốc.",
    subtitle:
      "Tuyển chọn giày chạy bộ đệm khí, áo Dri-FIT thấm hút tức thì và phụ kiện đồng hành từ phòng tập ra đường phố.",
    imageUrl:
      "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fm=webp&fit=crop&w=1600&q=85",
    mobileImageUrl: "",
    imageAlt: "Chạy bộ đường phố cùng trang bị hiệu suất StyleStore",
    focalPoint: "CENTER",
    textAlign: "LEFT",
    overlayStyle: "CRIMSON_GLOW",
    overlayOpacity: 72,
    accentColor: "#FB7185",
    textTheme: "LIGHT",
    primaryCtaLabel: "Khám phá ngay",
    primaryCtaUrl: "/products?sort=newest",
    secondaryCtaLabel: "Xem ưu đãi",
    secondaryCtaUrl: "/products?sort=price-asc",
    showSpotlight: true,
    spotlightProductId: null,
    transitionEffect: "SLIDE_LEFT",
    autoplayDurationMs: 6500,
    sortOrder: 2,
    isActive: true,
  },
  {
    id: "default-training-essentials",
    name: "Training Essentials",
    eyebrow: "TRAINING ESSENTIALS",
    headline: "Tinh gọn trong thiết kế.",
    accentLine: "Mạnh mẽ khi vận động.",
    subtitle:
      "Phom dáng hiện đại chuẩn thể hình người Việt — dễ phối đồ hàng ngày, bền màu sau hàng trăm buổi tập.",
    imageUrl:
      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fm=webp&fit=crop&w=1600&q=85",
    mobileImageUrl: "",
    imageAlt: "Không gian tập luyện chuyên nghiệp StyleStore Athletic",
    focalPoint: "CENTER",
    textAlign: "LEFT",
    overlayStyle: "NAVY_BLUE",
    overlayOpacity: 74,
    accentColor: "#60A5FA",
    textTheme: "LIGHT",
    primaryCtaLabel: "Xem toàn bộ sản phẩm",
    primaryCtaUrl: "/products",
    secondaryCtaLabel: "Về StyleStore",
    secondaryCtaUrl: "/about",
    showSpotlight: true,
    spotlightProductId: null,
    transitionEffect: "ZOOM_OUT",
    autoplayDurationMs: 6500,
    sortOrder: 3,
    isActive: true,
  },
];

export const HERO_CAMPAIGN_TEMPLATES = [
  {
    key: "flagship",
    label: "Flagship 2026",
    desc: "Tông tối sang trọng · Ken Burns",
    values: {
      eyebrow: "BỘ SƯU TẬP HIỆU SUẤT 2026",
      headline: "Chuyển động chuẩn xác.",
      accentLine: "Phong cách bền bỉ.",
      subtitle:
        "Trang bị chạy bộ, tập luyện và thời trang thể thao tối giản — chất liệu thoáng khí, form chuẩn, giao nhanh toàn quốc.",
      imageUrl: "/images/hero-flagship.jpg",
      focalPoint: "CENTER",
      textAlign: "LEFT",
      overlayStyle: "DARK_GRADIENT",
      overlayOpacity: 74,
      accentColor: "#E12D39",
      textTheme: "LIGHT",
      primaryCtaLabel: "Mua sắm bộ sưu tập",
      primaryCtaUrl: "/products",
      secondaryCtaLabel: "Hàng mới về",
      secondaryCtaUrl: "/products?sort=newest",
      transitionEffect: "KEN_BURNS",
      autoplayDurationMs: 6500,
      showSpotlight: true,
    },
  },
  {
    key: "flash-sale",
    label: "Siêu Ưu Đãi Đỏ",
    desc: "Ánh đỏ nổi bật · Căn giữa",
    values: {
      eyebrow: "FLASH SALE CUỐI TUẦN",
      headline: "Giảm đến 40% toàn sàn.",
      accentLine: "Số lượng có hạn.",
      subtitle:
        "Săn ngay giày chạy, áo tập Dri-FIT và phụ kiện chính hãng kèm mã giảm giá độc quyền chỉ áp dụng cuối tuần này.",
      imageUrl: "/images/auth-editorial.jpg",
      focalPoint: "CENTER",
      textAlign: "CENTER",
      overlayStyle: "CRIMSON_GLOW",
      overlayOpacity: 78,
      accentColor: "#FBBF24",
      textTheme: "LIGHT",
      primaryCtaLabel: "Săn ưu đãi ngay",
      primaryCtaUrl: "/products?sort=price-asc",
      secondaryCtaLabel: "Xem hàng mới",
      secondaryCtaUrl: "/products?sort=newest",
      transitionEffect: "ZOOM_OUT",
      autoplayDurationMs: 5500,
      showSpotlight: false,
    },
  },
  {
    key: "urban-run",
    label: "Chạy Bộ Urban",
    desc: "Trượt ngang mượt · Năng động",
    values: {
      eyebrow: "URBAN RUNNING · NEW DROP",
      headline: "Bứt tốc trên mọi cung đường.",
      accentLine: "Êm ái từng sải chân.",
      subtitle:
        "Bộ sưu tập chạy bộ siêu nhẹ với đế hoàn trả năng lượng và vải dệt thoáng khí vượt trội.",
      imageUrl:
        "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fm=webp&fit=crop&w=1600&q=85",
      focalPoint: "CENTER",
      textAlign: "LEFT",
      overlayStyle: "NAVY_BLUE",
      overlayOpacity: 72,
      accentColor: "#60A5FA",
      textTheme: "LIGHT",
      primaryCtaLabel: "Khám phá dòng chạy bộ",
      primaryCtaUrl: "/products?sort=newest",
      secondaryCtaLabel: "Bán chạy nhất",
      secondaryCtaUrl: "/products?sort=bestseller",
      transitionEffect: "SLIDE_LEFT",
      autoplayDurationMs: 6500,
      showSpotlight: true,
    },
  },
  {
    key: "minimal-light",
    label: "Tối Giản Sáng",
    desc: "Phủ sáng hiện đại · Chữ đen",
    values: {
      eyebrow: "MINIMAL STUDIO COLLECTION",
      headline: "Tinh tế từ phòng tập.",
      accentLine: "Cuốn hút xuống phố.",
      subtitle:
        "Gam màu trung tính hiện đại, phom dáng gọn gàng dễ phối cùng mọi trang phục thường ngày.",
      imageUrl:
        "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fm=webp&fit=crop&w=1600&q=85",
      focalPoint: "CENTER",
      textAlign: "LEFT",
      overlayStyle: "SOFT_LIGHT",
      overlayOpacity: 82,
      accentColor: "#C81E2B",
      textTheme: "DARK",
      primaryCtaLabel: "Xem bộ sưu tập",
      primaryCtaUrl: "/products",
      secondaryCtaLabel: "Về StyleStore",
      secondaryCtaUrl: "/about",
      transitionEffect: "FADE",
      autoplayDurationMs: 7000,
      showSpotlight: true,
    },
  },
];
