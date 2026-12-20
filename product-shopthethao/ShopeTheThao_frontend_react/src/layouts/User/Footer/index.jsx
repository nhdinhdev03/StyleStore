import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowUp,
  ChevronDown,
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

const FooterColumn = ({ id, title, links, openId, setOpenId }) => {
  const isOpen = openId === id;
  return (
    <div className="border-b border-[#E5E5E5] md:border-b-0">
      <button
        type="button"
        onClick={() => setOpenId(isOpen ? null : id)}
        aria-expanded={isOpen}
        className="w-full md:pointer-events-none flex items-center justify-between py-4 md:py-0 md:mb-4 bg-transparent border-0 text-left cursor-pointer md:cursor-default"
      >
        <h3 className="text-[13.5px] font-bold uppercase tracking-[0.1em] text-[#0A0A0A] m-0">
          {title}
        </h3>
        <ChevronDown
          className={`w-4 h-4 md:hidden text-ink-secondary transition-transform duration-fast ${
            isOpen ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>
      <ul
        className={`${
          isOpen ? "flex pb-4" : "hidden md:flex"
        } flex-col gap-2.5 text-[14px] text-[#525252] m-0 p-0 list-none`}
      >
        {links.map((item) => (
          <li key={item.to + item.label}>
            <Link
              to={item.to}
              className="hover:text-[#0A0A0A] transition-colors no-underline"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};

const Footer = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { categories } = useShop();
  const topCategories = categories.slice(0, 6);

  const [openCol, setOpenCol] = useState(null);
  const [signupEmail, setSignupEmail] = useState("");

  const handleFooterLogoClick = () => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: location.pathname === ROUTES.HOME ? "smooth" : "auto",
    });
  };

  const handleClubSignup = (e) => {
    e.preventDefault();
    navigate(ROUTES.AUTH.LOGIN, {
      state: {
        activeTab: "register",
        prefillEmail: signupEmail.trim(),
      },
    });
  };

  return (
    <footer className="bg-[#F7F7F7] text-[#0A0A0A] mt-auto border-t border-[#E5E5E5]">
      {/* Mobile Back to Top Strip (Gymshark signature utility) */}
      <div className="md:hidden border-b border-[#E5E5E5]">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="w-full py-3.5 inline-flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-[0.08em] text-[#0A0A0A] bg-transparent border-0 cursor-pointer"
        >
          <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Về đầu trang</span>
        </button>
      </div>

      {/* Main Directory + Inline StyleStore Club Signup */}
      <div className="ss-container py-10 md:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Left: 3 Structured Columns (Accordion on Mobile) */}
          <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-3 md:gap-8">
            <FooterColumn
              id="help"
              title="Hỗ trợ"
              openId={openCol}
              setOpenId={setOpenCol}
              links={[
                { label: "Theo dõi đơn hàng", to: ROUTES.USER.ORDERS },
                { label: "Chính sách vận chuyển", to: "/policy/shipping" },
                { label: "Đổi size & Hoàn trả 30 ngày", to: "/policy/returns" },
                { label: "Chính sách bảo mật", to: "/policy/privacy" },
                { label: "Liên hệ & Hỗ trợ", to: "/contact" },
              ]}
            />
            <FooterColumn
              id="account"
              title="Tài khoản"
              openId={openCol}
              setOpenId={setOpenCol}
              links={[
                { label: "Đăng nhập", to: ROUTES.AUTH.LOGIN },
                { label: "Đăng ký thành viên", to: ROUTES.AUTH.LOGIN },
                { label: "Hồ sơ & Sổ địa chỉ", to: ROUTES.USER.PROFILE },
                { label: "Sản phẩm yêu thích", to: ROUTES.USER.WISHLIST },
                { label: "Lịch sử mua hàng", to: ROUTES.USER.ORDERHISTORY },
              ]}
            />
            <FooterColumn
              id="shop"
              title="Khám phá"
              openId={openCol}
              setOpenId={setOpenCol}
              links={[
                { label: "Tất cả sản phẩm", to: "/products" },
                { label: "Hàng mới về", to: "/products?sort=newest" },
                { label: "Bán chạy nhất", to: "/products?sort=bestseller" },
                ...topCategories.slice(0, 3).map((cat) => ({
                  label: cat.name,
                  to: `/products?category=${encodeURIComponent(cat.name)}`,
                })),
                { label: "Về StyleStore", to: "/about" },
              ]}
            />
          </div>

          {/* Right: StyleStore Club Inline Signup + Contact Utility */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div>
              <p className="text-[12.5px] font-bold uppercase tracking-[0.14em] text-accent m-0">
                StyleStore Club
              </p>
              <h2 className="ss-athletic-heading text-2xl sm:text-3xl text-[#0A0A0A] mt-1 m-0">
                Nhận ưu đãi & drop hàng mới sớm nhất
              </h2>
              <p className="text-xs sm:text-[14px] text-[#525252] mt-1.5 leading-relaxed">
                Đăng ký tài khoản miễn phí bằng Email OTP hoặc Google để lưu kích cỡ và nhận mã giảm giá độc quyền.
              </p>
            </div>

            <form onSubmit={handleClubSignup} className="flex gap-2">
              <input
                type="email"
                value={signupEmail}
                onChange={(e) => setSignupEmail(e.target.value)}
                placeholder="Nhập email của bạn..."
                aria-label="Email đăng ký thành viên"
                className="flex-1 min-w-0 h-11 px-3.5 rounded-[2px] bg-white border border-[#D4D4D4] text-sm text-[#0A0A0A] placeholder:text-[#71717A] focus:outline-none focus:border-[#0A0A0A] transition-colors"
              />
              <button
                type="submit"
                className="h-11 px-5 rounded-[2px] bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.08em] hover:bg-[#262626] transition-colors shrink-0 cursor-pointer border-0"
              >
                Tham gia
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <a
                href="tel:19006868"
                className="flex items-center gap-2.5 p-3 bg-white border border-[#E5E5E5] hover:border-[#0A0A0A] transition-colors rounded-[2px]"
              >
                <Phone className="w-4 h-4 text-[#0A0A0A] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <span className="block text-[11.5px] uppercase tracking-[0.08em] text-[#71717A] font-semibold">
                    Hotline 08:00 – 21:00
                  </span>
                  <span className="block text-xs font-mono font-bold text-[#0A0A0A]">
                    1900 6868
                  </span>
                </div>
              </a>
              <a
                href="mailto:support@stylestore.vn"
                className="flex items-center gap-2.5 p-3 bg-white border border-[#E5E5E5] hover:border-[#0A0A0A] transition-colors rounded-[2px]"
              >
                <Mail className="w-4 h-4 text-[#0A0A0A] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <span className="block text-[11.5px] uppercase tracking-[0.08em] text-[#71717A] font-semibold">
                    Hỗ trợ Email
                  </span>
                  <span className="block text-xs font-semibold text-[#0A0A0A] truncate">
                    support@stylestore.vn
                  </span>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legal, Brand, Payments & Sovereignty Row */}
      <div className="border-t border-[#E5E5E5] bg-white">
        <div className="ss-container py-6 flex flex-col gap-5">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
              <Link
                to={ROUTES.HOME}
                onClick={handleFooterLogoClick}
                aria-label="StyleStore - Về trang chủ"
                className="inline-flex items-center group"
              >
                <BrandLogo size="sm" variant="light" monochrome />
              </Link>
              <span className="hidden sm:inline-block w-px h-4 bg-[#E5E5E5]" aria-hidden="true" />
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {PAYMENT_BADGES.map((method) => (
                  <span
                    key={method}
                    className="px-2 py-1 rounded-[2px] border border-[#E5E5E5] bg-[#F7F7F7] text-[11.5px] font-mono font-semibold text-[#525252]"
                  >
                    {method}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 text-[12.5px] font-semibold text-[#525252]">
              <span className="inline-flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-[#0A0A0A]" aria-hidden="true" />
                Freeship đơn từ 500K
              </span>
              <span className="inline-flex items-center gap-1">
                <RotateCcw className="w-3.5 h-3.5 text-[#0A0A0A]" aria-hidden="true" />
                Đổi size 30 ngày
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0A0A0A]" aria-hidden="true" />
                Chính hãng 100%
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-[#F0F0F0] flex flex-col md:flex-row items-center justify-between gap-3 md:pr-14 text-xs text-[#71717A]">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
              <p className="m-0">
                © {new Date().getFullYear()} StyleStore Vietnam. Bảo lưu mọi quyền.
              </p>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                128 Nguyễn Huệ, TP. Hồ Chí Minh
              </span>
            </div>
            <SovereigntyMark variant="light" className="!py-1 !px-3 !text-[12.5px]" />
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
