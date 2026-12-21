import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { ROUTES } from "constants/routeConstants";
import { BrandLogo } from "components/ui";
import { SovereigntyMark } from "components/User/Auth/AuthShared";
import { useShop } from "context/ShopContext";

const PAYMENT_BADGES = ["COD", "VNPay QR", "Visa", "Mastercard", "MoMo"];

const TRUST_ITEMS = [
  {
    Icon: Truck,
    title: "Freeship",
    desc: "Đơn từ 500K",
    desktopLabel: "Freeship đơn từ 500K",
  },
  {
    Icon: RotateCcw,
    title: "Đổi size",
    desc: "Trong 30 ngày",
    desktopLabel: "Đổi size miễn phí 30 ngày",
  },
  {
    Icon: ShieldCheck,
    title: "Chính hãng",
    desc: "Cam kết 100%",
    desktopLabel: "Sản phẩm chính hãng 100%",
  },
];

const FooterColumn = ({ id, title, links, openId, setOpenId }) => {
  const isOpen = openId === id;
  const panelId = `footer-panel-${id}`;

  return (
    <div className="md:border-0">
      <button
        type="button"
        onClick={() => setOpenId(isOpen ? null : id)}
        aria-expanded={isOpen}
        aria-controls={panelId}
        className="w-full md:pointer-events-none flex items-center justify-between min-h-[56px] md:min-h-0 px-4 md:px-0 py-3.5 md:py-0 md:mb-4 bg-transparent hover:bg-[#FAFAFA] active:bg-[#F2F2F2] md:hover:bg-transparent md:active:bg-transparent border-0 text-left cursor-pointer md:cursor-default transition-colors"
      >
        <span className="flex items-center gap-2 min-w-0">
          <h3 className="text-[13px] md:text-[13.5px] font-extrabold uppercase tracking-[0.1em] text-[#0A0A0A] m-0">
            {title}
          </h3>
          <span className="md:hidden inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-[2px] bg-[#F2F2F2] text-[11px] font-mono font-semibold text-[#52525B]">
            {links.length}
          </span>
        </span>
        <span
          className={`md:hidden w-7 h-7 rounded-[2px] inline-flex items-center justify-center shrink-0 transition-colors ${
            isOpen
              ? "bg-[#0A0A0A] text-white"
              : "bg-[#F4F4F5] text-[#27272A]"
          }`}
          aria-hidden="true"
        >
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </span>
      </button>

      <div
        id={panelId}
        role="region"
        aria-label={title}
        className={`ss-footer-accordion-panel ${isOpen ? "is-open" : ""}`}
      >
        <div className="ss-footer-accordion-inner">
          <ul className="flex flex-col border-t border-[#F0F0F0] md:border-t-0 md:gap-2.5 text-[14px] text-[#3F3F46] m-0 p-0 list-none">
            {links.map((item) => (
              <li
                key={item.to + item.label}
                className="border-b border-[#F4F4F5] last:border-b-0 md:border-b-0"
              >
                <Link
                  to={item.to}
                  state={item.state}
                  className="flex items-center justify-between gap-2 min-h-[44px] md:min-h-0 px-4 md:px-0 py-2 md:py-0 text-[#3F3F46] hover:text-[#0A0A0A] active:bg-[#F5F5F5] md:active:bg-transparent font-medium md:font-normal transition-colors no-underline"
                >
                  <span className="truncate">{item.label}</span>
                  <ChevronRight
                    className="w-4 h-4 md:hidden text-[#A1A1AA] shrink-0"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

const Footer = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { categories } = useShop();
  const topCategories = Array.isArray(categories) ? categories.slice(0, 6) : [];
  const isHomePage = location.pathname === ROUTES.HOME;

  const [openCol, setOpenCol] = useState("help");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupError, setSignupError] = useState("");

  const handleFooterLogoClick = () => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: location.pathname === ROUTES.HOME ? "smooth" : "auto",
    });
  };

  const handleClubSignup = (e) => {
    e.preventDefault();
    const trimmed = signupEmail.trim();
    if (trimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setSignupError("Vui lòng nhập đúng định dạng email (VD: ten@gmail.com).");
      return;
    }
    setSignupError("");
    navigate(ROUTES.AUTH.LOGIN, {
      state: {
        activeTab: "register",
        prefillEmail: trimmed,
      },
    });
  };

  const columns = [
    {
      id: "help",
      title: "Hỗ trợ",
      links: [
        { label: "Theo dõi đơn hàng", to: ROUTES.USER.ORDERS },
        { label: "Chính sách vận chuyển", to: "/policy/shipping" },
        { label: "Đổi size & Hoàn trả 30 ngày", to: "/policy/returns" },
        { label: "Chính sách bảo mật", to: "/policy/privacy" },
        { label: "Liên hệ & Hỗ trợ", to: "/contact" },
      ],
    },
    {
      id: "account",
      title: "Tài khoản",
      links: [
        { label: "Đăng nhập", to: ROUTES.AUTH.LOGIN },
        {
          label: "Đăng ký thành viên",
          to: ROUTES.AUTH.LOGIN,
          state: { activeTab: "register" },
        },
        { label: "Hồ sơ & Sổ địa chỉ", to: ROUTES.USER.PROFILE },
        { label: "Sản phẩm yêu thích", to: ROUTES.USER.WISHLIST },
        { label: "Lịch sử mua hàng", to: ROUTES.USER.ORDERHISTORY },
      ],
    },
    {
      id: "shop",
      title: "Khám phá",
      links: [
        { label: "Tất cả sản phẩm", to: ROUTES.SHOP.PRODUCTS },
        { label: "Hàng mới về", to: "/products?sort=newest" },
        { label: "Bán chạy nhất", to: "/products?sort=bestseller" },
        ...topCategories.slice(0, 3).map((cat) => ({
          label: cat.name,
          to: ROUTES.SHOP.BY_CATEGORY(cat.name),
        })),
        { label: "Về StyleStore", to: "/about" },
      ],
    },
  ];

  return (
    <footer className="bg-[#F5F5F5] text-[#0A0A0A] mt-auto border-t border-[#E5E5E5]">
      {/* Mobile Back to Top Bar */}
      <div className="md:hidden bg-white border-b border-[#E5E5E5]">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.12em] text-[#0A0A0A] bg-transparent hover:bg-[#FAFAFA] active:bg-[#F0F0F0] border-0 cursor-pointer transition-colors"
        >
          <ArrowUp className="w-4 h-4" aria-hidden="true" />
          <span>Về đầu trang</span>
        </button>
      </div>

      {/* Value Guarantees Strip */}
      <div className="bg-white border-b border-[#E5E5E5]">
        <div className="ss-container">
          <div className="grid grid-cols-3 divide-x divide-[#EAEAEA] md:hidden py-3.5">
            {TRUST_ITEMS.map(({ Icon, title, desc }) => (
              <div
                key={title}
                className="flex flex-col items-center text-center px-1.5 gap-1"
              >
                <span className="w-8 h-8 rounded-[2px] bg-[#F4F4F5] text-[#0A0A0A] inline-flex items-center justify-center mb-0.5">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="text-[12px] font-bold text-[#0A0A0A] leading-tight">
                  {title}
                </span>
                <span className="text-[11px] font-medium text-[#52525B] leading-tight">
                  {desc}
                </span>
              </div>
            ))}
          </div>

          <div className="hidden md:flex items-center justify-center gap-10 lg:gap-14 py-4 text-[13px] font-semibold text-[#27272A]">
            {TRUST_ITEMS.map(({ Icon, desktopLabel }) => (
              <span key={desktopLabel} className="inline-flex items-center gap-2">
                <Icon className="w-4 h-4 text-[#0A0A0A]" aria-hidden="true" />
                {desktopLabel}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Main Directory + Flagship Club Signup (CTA prioritized on mobile) */}
      <div className="ss-container py-7 md:py-14">
        <div className="flex flex-col-reverse lg:grid lg:grid-cols-12 gap-6 lg:gap-12">
          {/* 3 Structured Columns — Framed Accordion on Mobile, Open Grid on Tablet/Desktop */}
          <div className="lg:col-span-7 bg-white border border-[#E5E5E5] rounded-[2px] divide-y divide-[#E5E5E5] md:bg-transparent md:border-0 md:divide-y-0 md:grid md:grid-cols-3 md:gap-8">
            {columns.map((col) => (
              <FooterColumn
                key={col.id}
                id={col.id}
                title={col.title}
                links={col.links}
                openId={openCol}
                setOpenId={setOpenCol}
              />
            ))}
          </div>

          {/* StyleStore Club Dark Editorial Card + Quick Contact Grid */}
          <div className="lg:col-span-5 flex flex-col gap-3.5">
            <div className="bg-[#0A0A0A] text-white p-5 sm:p-6 rounded-[2px] border border-[#0A0A0A]">
              <p className="inline-flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#FF5A67] m-0">
                <span className="w-4 h-[2px] bg-[#FF5A67] inline-block" aria-hidden="true" />
                StyleStore Club
              </p>
              <h2 className="font-display font-extrabold text-[20px] sm:text-[23px] text-white mt-2 m-0 leading-[1.24] tracking-[-0.02em]">
                Nhận ưu đãi &amp; drop hàng mới sớm nhất
              </h2>
              <p className="text-[13.5px] text-white/80 mt-2 leading-relaxed m-0">
                Đăng ký miễn phí bằng Email OTP hoặc Google để lưu kích cỡ và nhận mã giảm giá độc quyền.
              </p>

              <form
                onSubmit={handleClubSignup}
                noValidate
                className="mt-4 flex flex-col sm:flex-row sm:items-stretch gap-2.5"
              >
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={signupEmail}
                  onChange={(e) => {
                    setSignupEmail(e.target.value);
                    if (signupError) setSignupError("");
                  }}
                  placeholder="Nhập email của bạn..."
                  aria-label="Email đăng ký thành viên"
                  aria-invalid={Boolean(signupError)}
                  className="w-full sm:flex-1 sm:w-auto min-w-0 h-[48px] shrink-0 sm:shrink box-border appearance-none px-4 rounded-[2px] bg-white text-[16px] sm:text-[14px] text-[#0A0A0A] placeholder:text-[#52525B] border border-transparent focus:outline-none focus:ring-2 focus:ring-white/60 transition-shadow"
                />
                <button
                  type="submit"
                  className="w-full sm:w-auto h-[48px] shrink-0 px-5 rounded-[2px] bg-[#C8102E] hover:bg-[#A80D26] active:scale-[0.99] text-white text-[12.5px] font-extrabold uppercase tracking-[0.1em] inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer border-0"
                >
                  <span>Tham gia</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>
              {signupError && (
                <p
                  role="alert"
                  className="mt-2 text-[12.5px] font-medium text-[#FCA5A5] m-0"
                >
                  {signupError}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href="tel:19006868"
                className="flex items-center justify-between gap-3 min-h-[60px] p-3.5 bg-white border border-[#D4D4D8] hover:border-[#0A0A0A] active:scale-[0.99] transition-all rounded-[2px] no-underline"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-[2px] bg-[#0A0A0A] text-white flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] uppercase tracking-[0.06em] text-[#52525B] font-semibold leading-tight whitespace-nowrap">
                      Hotline · 08:00–21:00
                    </span>
                    <span className="block text-[14.5px] font-mono font-bold text-[#0A0A0A] mt-0.5 leading-tight">
                      1900 6868
                    </span>
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 sm:hidden text-[#A1A1AA] shrink-0" aria-hidden="true" />
              </a>
              <a
                href="mailto:support@stylestore.vn"
                className="flex items-center justify-between gap-3 min-h-[60px] p-3.5 bg-white border border-[#D4D4D8] hover:border-[#0A0A0A] active:scale-[0.99] transition-all rounded-[2px] no-underline"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-[2px] bg-[#0A0A0A] text-white flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] uppercase tracking-[0.06em] text-[#52525B] font-semibold leading-tight whitespace-nowrap">
                      Hỗ trợ Email
                    </span>
                    <span className="block text-[13.5px] font-bold text-[#0A0A0A] mt-0.5 leading-tight truncate">
                      support@stylestore.vn
                    </span>
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 sm:hidden text-[#A1A1AA] shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Brand, Payments, Address & Sovereignty Bar */}
      <div className="border-t border-[#E5E5E5] bg-white">
        <div
          className={`ss-container pt-6 md:pt-7 flex flex-col gap-5 ${
            isHomePage
              ? "pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] lg:pb-6"
              : "pb-[calc(1.75rem+env(safe-area-inset-bottom,0px))] md:pb-6"
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
            <div className="flex flex-col items-center md:items-start text-center md:text-left gap-2">
              <Link
                to={ROUTES.HOME}
                onClick={handleFooterLogoClick}
                aria-label="StyleStore - Về trang chủ"
                className="inline-flex items-center group"
              >
                <BrandLogo size="sm" variant="light" monochrome />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center justify-center md:justify-start gap-1.5 min-h-[36px] text-[12.5px] font-medium text-[#52525B] hover:text-[#0A0A0A] transition-colors no-underline"
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>128 Nguyễn Huệ, Q.1, TP. Hồ Chí Minh</span>
              </Link>
            </div>

            <div className="flex flex-col items-center md:items-end gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#52525B]">
                Thanh toán an toàn
              </span>
              <div className="flex flex-wrap items-center justify-center md:justify-end gap-1.5">
                {PAYMENT_BADGES.map((method) => (
                  <span
                    key={method}
                    className="h-7 px-2.5 inline-flex items-center rounded-[2px] border border-[#D4D4D8] bg-[#FAFAFA] text-[11.5px] font-mono font-semibold text-[#27272A]"
                  >
                    {method}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#EAEAEA] flex flex-col md:flex-row items-center justify-between gap-3 md:pr-14 text-[12px] text-[#52525B]">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-center sm:text-left">
              <p className="m-0 font-medium">
                © {new Date().getFullYear()} StyleStore Vietnam. Bảo lưu mọi quyền.
              </p>
              <nav
                aria-label="Liên kết chính sách"
                className="flex items-center gap-3 text-[12px]"
              >
                <Link
                  to="/policy/shipping"
                  className="text-[#52525B] hover:text-[#0A0A0A] transition-colors no-underline"
                >
                  Vận chuyển
                </Link>
                <span className="text-[#D4D4D8]" aria-hidden="true">
                  •
                </span>
                <Link
                  to="/policy/returns"
                  className="text-[#52525B] hover:text-[#0A0A0A] transition-colors no-underline"
                >
                  Đổi trả
                </Link>
                <span className="text-[#D4D4D8]" aria-hidden="true">
                  •
                </span>
                <Link
                  to="/policy/privacy"
                  className="text-[#52525B] hover:text-[#0A0A0A] transition-colors no-underline"
                >
                  Bảo mật
                </Link>
              </nav>
            </div>
            <SovereigntyMark variant="light" className="!py-1 !px-3 !text-[12px]" />
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
