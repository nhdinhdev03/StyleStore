import React from "react";
import { Link } from "react-router-dom";
import { Mail, Phone, MapPin, ArrowUpRight } from "lucide-react";
import { ROUTES } from "constants/routeConstants";
import { useShop } from "context/ShopContext";

const Footer = () => {
  const { categories } = useShop();
  const topCategories = categories.slice(0, 6);

  return (
    <footer className="bg-surface-dark text-ink-inverse mt-auto border-t border-white/10">
      {/* Editorial Membership Strip */}
      <div className="border-b border-white/10">
        <div className="ss-container py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[var(--ss-accent-bright)]">
              StyleStore Club
            </p>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-white mt-1">
              Đăng ký thành viên để nhận ưu đãi đơn đầu tiên & theo dõi đơn hàng dễ dàng
            </h2>
          </div>
          <Link
            to={ROUTES.AUTH.LOGIN}
            state={{ activeTab: "register" }}
            className="inline-flex items-center gap-2 min-h-[46px] px-6 rounded-sm bg-white text-brand text-sm font-semibold hover:bg-surface-subtle transition-colors shrink-0"
          >
            <span>Tạo tài khoản miễn phí</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Main Columns */}
      <div className="ss-container py-12 lg:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <Link to={ROUTES.HOME} className="inline-flex items-center gap-2.5 w-fit">
              <span
                className="w-8 h-8 rounded-xs bg-white text-brand inline-flex items-center justify-center font-display font-extrabold text-sm"
                aria-hidden="true"
              >
                SS
              </span>
              <span className="font-display font-extrabold text-lg tracking-[-0.03em] text-white">
                STYLE<span className="text-[var(--ss-accent-bright)]">STORE</span>
              </span>
            </Link>
            <p className="text-sm text-[var(--ss-text-inverse-muted)] leading-relaxed max-w-sm">
              Nền tảng thời trang và trang bị thể thao chính hãng dành cho vận động viên và người yêu phong cách năng động tại Việt Nam.
            </p>
            <ul className="flex flex-col gap-2.5 text-sm text-[var(--ss-text-inverse-muted)] pt-1">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 mt-1 shrink-0 text-white/70" aria-hidden="true" />
                <span>128 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh</span>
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

          {/* Categories */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-white mb-4">
              Danh mục sản phẩm
            </h3>
            <ul className="flex flex-col gap-2.5 text-sm text-[var(--ss-text-inverse-muted)]">
              <li>
                <Link to="/products" className="hover:text-white transition-colors">
                  Tất cả sản phẩm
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

          {/* Customer Policies */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-white mb-4">
              Chính sách & Hỗ trợ
            </h3>
            <ul className="flex flex-col gap-2.5 text-sm text-[var(--ss-text-inverse-muted)]">
              <li>
                <Link to="/policy/shipping" className="hover:text-white transition-colors">
                  Chính sách vận chuyển
                </Link>
              </li>
              <li>
                <Link to="/policy/returns" className="hover:text-white transition-colors">
                  Chính sách đổi trả & bảo hành
                </Link>
              </li>
              <li>
                <Link to="/policy/privacy" className="hover:text-white transition-colors">
                  Chính sách bảo mật thông tin
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  Về StyleStore
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Liên hệ & Góp ý
                </Link>
              </li>
            </ul>
          </div>

          {/* Account */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-white mb-4">
              Tài khoản
            </h3>
            <ul className="flex flex-col gap-2.5 text-sm text-[var(--ss-text-inverse-muted)]">
              <li>
                <Link to={ROUTES.USER.PROFILE} className="hover:text-white transition-colors">
                  Hồ sơ cá nhân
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
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-white/10">
        <div className="ss-container py-5 flex flex-col sm:flex-row items-center justify-between gap-3 sm:pr-16 text-xs text-[var(--ss-text-inverse-muted)]">
          <p>© {new Date().getFullYear()} StyleStore Vietnam. Bảo lưu mọi quyền.</p>
          <p className="font-mono text-[11px] opacity-80">
            Thanh toán an toàn · Cam kết 100% chính hãng
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
