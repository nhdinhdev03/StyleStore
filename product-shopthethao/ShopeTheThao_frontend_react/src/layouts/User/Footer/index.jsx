import React from "react";
import { Link } from "react-router-dom";
import { Mail, Phone, MapPin, ArrowUpRight, ShieldCheck, Truck, RotateCcw } from "lucide-react";
import { ROUTES } from "constants/routeConstants";
import { useShop } from "context/ShopContext";

const PAYMENT_BADGES = ["COD", "VNPay QR", "Visa", "Mastercard", "MoMo"];

const Footer = () => {
  const { categories } = useShop();
  const topCategories = categories.slice(0, 6);

  return (
    <footer className="bg-surface-dark text-ink-inverse mt-auto border-t border-white/10">
      {/* Flagship Membership Strip */}
      <div className="border-b border-white/10">
        <div className="ss-container py-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-[var(--ss-accent-bright)]">
              StyleStore Club · Thành viên chính hãng
            </p>
            <h2 className="text-xl sm:text-2xl font-display font-extrabold text-white mt-1.5 tracking-tight">
              Đăng ký nhanh bằng Email OTP hoặc Google để nhận ưu đãi & lưu sổ địa chỉ giao hàng
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to={ROUTES.AUTH.LOGIN}
              state={{ activeTab: "register" }}
              className="inline-flex items-center gap-2 min-h-[46px] px-6 rounded-sm bg-white text-brand text-sm font-bold hover:bg-surface-subtle transition-colors"
            >
              <span>Tham gia miễn phí</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-sm border border-white/25 text-white text-sm font-semibold hover:bg-white/10 transition-colors"
            >
              <span>Mua sắm ngay</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main 4-Column Flagship Directory */}
      <div className="ss-container py-12 lg:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Column 1: Brand & Contact */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <Link to={ROUTES.HOME} className="inline-flex items-center gap-2.5 w-fit">
              <span
                className="w-8 h-8 rounded-xs bg-white text-brand inline-flex items-center justify-center font-display font-extrabold text-xs tracking-tighter"
                aria-hidden="true"
              >
                SS
              </span>
              <span className="font-display font-extrabold text-lg tracking-[-0.03em] text-white">
                STYLE<span className="text-[var(--ss-accent-bright)]">STORE</span>
              </span>
            </Link>
            <p className="text-sm text-[var(--ss-text-inverse-muted)] leading-relaxed max-w-sm">
              Hệ thống thời trang và trang bị thể thao chính hãng dành cho chạy bộ, gym và phong cách sống năng động hiện đại tại Việt Nam.
            </p>
            <ul className="flex flex-col gap-2.5 text-sm text-[var(--ss-text-inverse-muted)] pt-1 m-0 p-0 list-none">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 mt-1 shrink-0 text-white/70" aria-hidden="true" />
                <span>128 Nguyễn Huệ, Phường Sài Gòn, Thành phố Hồ Chí Minh</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 shrink-0 text-white/70" aria-hidden="true" />
                <a href="tel:19006868" className="hover:text-white transition-colors font-mono">
                  1900 6868 (08:00 – 21:00)
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 shrink-0 text-white/70" aria-hidden="true" />
                <a href="mailto:support@stylestore.vn" className="hover:text-white transition-colors">
                  support@stylestore.vn
                </a>
              </li>
            </ul>
          </div>

          {/* Column 2: Categories */}
          <div className="lg:col-span-3">
            <h3 className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-white mb-4">
              Danh mục sản phẩm
            </h3>
            <ul className="flex flex-col gap-2.5 text-sm text-[var(--ss-text-inverse-muted)] m-0 p-0 list-none">
              <li>
                <Link to="/products" className="hover:text-white transition-colors">
                  Tất cả sản phẩm
                </Link>
              </li>
              <li>
                <Link to="/products?sort=newest" className="hover:text-white transition-colors">
                  Hàng mới về
                </Link>
              </li>
              {topCategories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/products?category=${encodeURIComponent(cat.name)}`}
                    className="hover:text-white transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Policies & Support */}
          <div className="lg:col-span-3">
            <h3 className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-white mb-4">
              Hỗ trợ & Chính sách
            </h3>
            <ul className="flex flex-col gap-2.5 text-sm text-[var(--ss-text-inverse-muted)] m-0 p-0 list-none">
              <li>
                <Link to="/policy/shipping" className="hover:text-white transition-colors">
                  Chính sách vận chuyển
                </Link>
              </li>
              <li>
                <Link to="/policy/returns" className="hover:text-white transition-colors">
                  Chính sách đổi trả 30 ngày
                </Link>
              </li>
              <li>
                <Link to="/policy/privacy" className="hover:text-white transition-colors">
                  Chính sách bảo mật thông tin
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  Câu chuyện StyleStore
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Liên hệ & Góp ý
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Customer Account & Payment Badges */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            <div>
              <h3 className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-white mb-4">
                Tài khoản
              </h3>
              <ul className="flex flex-col gap-2.5 text-sm text-[var(--ss-text-inverse-muted)] m-0 p-0 list-none">
                <li>
                  <Link to={ROUTES.USER.PROFILE} className="hover:text-white transition-colors">
                    Hồ sơ & Địa chỉ
                  </Link>
                </li>
                <li>
                  <Link to={ROUTES.USER.CART} className="hover:text-white transition-colors">
                    Giỏ hàng
                  </Link>
                </li>
                <li>
                  <Link to={ROUTES.USER.WISHLIST} className="hover:text-white transition-colors">
                    Sản phẩm yêu thích
                  </Link>
                </li>
                <li>
                  <Link to={ROUTES.USER.ORDERS} className="hover:text-white transition-colors">
                    Theo dõi đơn hàng
                  </Link>
                </li>
                <li>
                  <Link to={ROUTES.USER.ORDERHISTORY} className="hover:text-white transition-colors">
                    Lịch sử mua hàng
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-white/60 mb-2.5">
                Phương thức thanh toán
              </p>
              <div className="flex flex-wrap gap-1.5">
                {PAYMENT_BADGES.map((method) => (
                  <span
                    key={method}
                    className="px-2 py-1 rounded-xs border border-white/15 bg-white/[0.05] text-[10px] font-mono font-semibold text-white/85"
                  >
                    {method}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legal & Trust Strip */}
      <div className="border-t border-white/10">
        <div className="ss-container py-5 flex flex-col sm:flex-row items-center justify-between gap-3 sm:pr-16 text-xs text-[var(--ss-text-inverse-muted)]">
          <p className="m-0">© {new Date().getFullYear()} StyleStore Vietnam. Bảo lưu mọi quyền.</p>
          <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono opacity-85">
            <span className="inline-flex items-center gap-1">
              <Truck className="w-3.5 h-3.5" aria-hidden="true" />
              Freeship đơn từ 500K
            </span>
            <span className="inline-flex items-center gap-1">
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Đổi size 30 ngày
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              100% chính hãng
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
