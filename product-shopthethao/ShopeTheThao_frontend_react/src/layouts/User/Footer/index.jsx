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
  { Icon: Truck, label: "Freeship đơn từ 500K" },
  { Icon: RotateCcw, label: "Đổi size tận nhà 30 ngày" },
  { Icon: ShieldCheck, label: "Chính hãng 100%" },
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
        className="w-full md:pointer-events-none flex items-center justify-between min-h-[56px] md:min-h-0 px-4 md:px-0 py-3.5 md:py-0 md:mb-4 bg-transparent hover:bg-white/[0.04] active:bg-white/[0.07] md:hover:bg-transparent md:active:bg-transparent border-0 text-left cursor-pointer md:cursor-default transition-colors"
      >
        <span className="flex items-center gap-2 min-w-0">
          <h3 className="text-[12px] font-mono font-bold uppercase tracking-[0.14em] text-white/95 m-0">
            {title}
          </h3>
          <span className="md:hidden inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-white/10 text-[10.5px] font-mono font-semibold text-white/75">
            {links.length}
          </span>
        </span>
        <span
          className={`md:hidden w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0 border transition-colors ${
            isOpen
              ? "bg-white text-[#0C0D10] border-white"
              : "bg-white/[0.06] text-white/85 border-white/15"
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
          <ul className="flex flex-col border-t border-white/10 md:border-t-0 md:gap-2.5 text-[14px] text-white/70 m-0 p-0 list-none">
            {links.map((item) => (
              <li
                key={item.to + item.label}
                className="border-b border-white/[0.06] last:border-b-0 md:border-b-0"
              >
                <Link
                  to={item.to}
                  state={item.state}
                  className="flex items-center justify-between gap-2 min-h-[44px] md:min-h-0 px-4 md:px-0 py-2 md:py-0 text-white/70 hover:text-white active:bg-white/[0.05] md:active:bg-transparent font-medium md:font-normal transition-colors no-underline"
                >
                  <span className="truncate">{item.label}</span>
                  <ChevronRight
                    className="w-4 h-4 md:hidden text-white/35 shrink-0"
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
    <footer className="ss-obsidian-ambient relative text-[#F5F5F7] mt-auto border-t border-white/10 overflow-hidden">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#E07A2F]/60 to-transparent"
        aria-hidden="true"
      />
      {/* Mobile Back to Top Strip */}
      <div className="md:hidden border-b border-white/10">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 text-[11.5px] font-mono font-bold uppercase tracking-[0.14em] text-white/90 bg-transparent hover:bg-white/[0.04] active:bg-white/[0.08] border-0 cursor-pointer transition-colors"
        >
          <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Về đầu trang</span>
        </button>
      </div>

      {/* Top Editorial Call-to-Action & Club Signup */}
      <div className="ss-container pt-10 md:pt-16 pb-8 md:pb-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-8 md:pb-12">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2.5 text-[11.5px] font-mono font-bold uppercase tracking-[0.18em] text-[#E07A2F] m-0">
              <span className="w-5 h-[1px] bg-[#E07A2F]" aria-hidden="true" />
              StyleStore Club · Membership
            </p>
            <h2 className="font-display font-extrabold text-[1.85rem] sm:text-[2.5rem] lg:text-[3.1rem] text-white mt-3 m-0 leading-[1.08] tracking-[-0.03em]">
              Nâng tầm từng buổi tập cùng bộ sưu tập mới nhất.
            </h2>
            <p className="text-[14px] sm:text-[15px] text-white/70 mt-3 leading-relaxed m-0 max-w-xl">
              Đăng ký miễn phí bằng Email OTP hoặc Google để lưu kích cỡ, theo dõi đơn nhanh và nhận ưu đãi độc quyền.
            </p>
          </div>

          <div className="w-full lg:max-w-md flex flex-col gap-2">
            <form
              onSubmit={handleClubSignup}
              noValidate
              className="flex flex-col sm:flex-row sm:items-stretch gap-2.5"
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
                className="w-full sm:flex-1 sm:w-auto min-w-0 h-[48px] shrink-0 sm:shrink box-border appearance-none px-4 rounded-full bg-white/[0.08] text-[16px] md:text-[14px] text-white placeholder:text-white/50 border border-white/20 focus:bg-white/[0.12] focus:border-white/70 focus:outline-none transition-colors"
              />
              <button
                type="submit"
                className="w-full sm:w-auto h-[48px] shrink-0 px-6 rounded-full bg-white hover:bg-[#E07A2F] active:scale-[0.99] text-[#0C0D10] hover:text-white text-[12px] font-extrabold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer border-0"
              >
                <span>Tham gia</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
            {signupError && (
              <p role="alert" className="text-[12.5px] font-medium text-[#FCA5A5] m-0 px-2">
                {signupError}
              </p>
            )}
          </div>
        </div>

        {/* Signature TRIONN "+" Crosshair Hairline Divider */}
        <div className="ss-trionn-divider is-dark mb-8 md:mb-12" aria-hidden="true">
          <span className="ss-trionn-divider-tick">+</span>
        </div>

        {/* Main Directory + Contact Grid */}
        <div className="flex flex-col-reverse lg:grid lg:grid-cols-12 gap-8 lg:gap-12">
          <div className="lg:col-span-7 bg-white/[0.03] border border-white/15 rounded-2xl divide-y divide-white/10 md:bg-transparent md:border-0 md:rounded-none md:divide-y-0 md:grid md:grid-cols-3 md:gap-8">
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

          <div className="lg:col-span-5 flex flex-col gap-3">
            <p className="text-[11px] font-mono font-bold uppercase tracking-[0.16em] text-white/55 m-0">
              Liên hệ trực tiếp
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              <a
                href="tel:19006868"
                className="flex items-center justify-between gap-3 min-h-[60px] p-3.5 bg-white/[0.04] hover:bg-white/[0.08] border border-white/15 hover:border-white/30 active:scale-[0.99] transition-all rounded-2xl no-underline"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-white text-[#0C0D10] flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[10.5px] font-mono uppercase tracking-[0.08em] text-white/55 leading-tight">
                      Hotline · 08:00–21:00
                    </span>
                    <span className="block text-[15px] font-mono font-bold text-white mt-0.5 leading-tight">
                      1900 6868
                    </span>
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-white/40 shrink-0" aria-hidden="true" />
              </a>

              <a
                href="mailto:support@stylestore.vn"
                className="flex items-center justify-between gap-3 min-h-[60px] p-3.5 bg-white/[0.04] hover:bg-white/[0.08] border border-white/15 hover:border-white/30 active:scale-[0.99] transition-all rounded-2xl no-underline"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-white/15 border border-white/20 text-white flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[10.5px] font-mono uppercase tracking-[0.08em] text-white/55 leading-tight whitespace-nowrap">
                      Hỗ trợ Email
                    </span>
                    <span className="block text-[13.5px] font-semibold text-white mt-0.5 leading-tight truncate">
                      support@stylestore.vn
                    </span>
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-white/40 shrink-0" aria-hidden="true" />
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-[12px] text-white/60">
              {TRUST_ITEMS.map(({ Icon, label }) => (
                <span key={label} className="inline-flex items-center gap-1.5">
                  <Icon className="w-3.5 h-3.5 text-[#E07A2F]" aria-hidden="true" />
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Meta Row: Brand, Payments, Address, Legal & Sovereignty */}
        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col gap-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex flex-col items-center md:items-start gap-2">
              <Link
                to={ROUTES.HOME}
                onClick={handleFooterLogoClick}
                aria-label="StyleStore - Về trang chủ"
                className="inline-flex items-center group"
              >
                <BrandLogo size="sm" variant="dark" monochrome />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-1.5 text-[12.5px] text-white/60 hover:text-white transition-colors no-underline"
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>128 Nguyễn Huệ, Q.1, TP. Hồ Chí Minh</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-center md:justify-end gap-1.5">
              {PAYMENT_BADGES.map((method) => (
                <span
                  key={method}
                  className="h-7 px-2.5 inline-flex items-center rounded-full border border-white/15 bg-white/[0.04] text-[11px] font-mono font-semibold text-white/80"
                >
                  {method}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-center justify-between gap-3 md:pr-14 text-[12px] text-white/55">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-center sm:text-left">
              <p className="m-0">
                © {new Date().getFullYear()} StyleStore Vietnam. Bảo lưu mọi quyền.
              </p>
              <nav aria-label="Liên kết chính sách" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                <Link to="/policy/shipping" className="py-1.5 text-white/55 hover:text-white no-underline transition-colors">
                  Vận chuyển
                </Link>
                <span className="text-white/25" aria-hidden="true">•</span>
                <Link to="/policy/returns" className="py-1.5 text-white/55 hover:text-white no-underline transition-colors">
                  Đổi trả
                </Link>
                <span className="text-white/25" aria-hidden="true">•</span>
                <Link to="/policy/privacy" className="py-1.5 text-white/55 hover:text-white no-underline transition-colors">
                  Bảo mật
                </Link>
              </nav>
            </div>
            <SovereigntyMark variant="dark" className="!py-1 !px-3 !text-[11.5px]" />
          </div>
        </div>
      </div>

      {/* Monumental TRIONN Louvered Striped Wordmark */}
      <div
        className={`ss-container pt-2 overflow-hidden ${
          isHomePage
            ? "pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:pb-4"
            : "pb-[calc(1rem+env(safe-area-inset-bottom,0px))] md:pb-4"
        }`}
        aria-hidden="true"
      >
        <span className="ss-louvered-wordmark">STYLESTORE</span>
      </div>
    </footer>
  );
};

export default Footer;
