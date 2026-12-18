import React, { useEffect, useState, useMemo } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Menu,
  X,
  ChevronDown,
  LogOut,
  Package,
  History,
  ShieldCheck,
  UserCircle,
  ArrowRight,
} from "lucide-react";
import { useShop } from "context/ShopContext";
import { useAuth } from "hooks/useAuth";
import { ROUTES, ADMIN_ROUTES } from "constants/routeConstants";
import { Drawer, Dropdown, SearchBar, Button, Avatar } from "components/ui";
import { isAdminOrStaff } from "utils/roleManager";

const Header = ({ onMobileMenuToggle }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { categories, cartCount, wishlistCount, setCartDrawerOpen } = useShop();
  const { user, roles, isAuthenticated, logout } = useAuth();

  const [scrolled, setScrolled] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);

  const canAccessAdmin = useMemo(() => isAdminOrStaff(roles), [roles]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileNavOpen(false);
    setMobileSearchOpen(false);
    setCategoryMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    onMobileMenuToggle?.(mobileNavOpen);
  }, [mobileNavOpen, onMobileMenuToggle]);

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.HOME);
  };

  const featuredCategories = useMemo(() => categories.slice(0, 8), [categories]);

  const navLinkClass = ({ isActive }) =>
    [
      "relative inline-flex items-center gap-1 px-1 py-2 text-sm font-medium transition-colors duration-fast whitespace-nowrap",
      "after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:rounded-full after:bg-brand after:origin-left after:transition-transform after:duration-base",
      isActive
        ? "text-ink font-semibold after:scale-x-100"
        : "text-ink-secondary hover:text-ink after:scale-x-0 hover:after:scale-x-100",
    ].join(" ");

  return (
    <header
      className={`sticky top-0 z-header w-full transition-[background-color,box-shadow,border-color] duration-base ${
        scrolled
          ? "bg-canvas/95 backdrop-blur-md border-b border-line shadow-ss-xs"
          : "bg-canvas border-b border-line-subtle"
      }`}
    >
      {/* Announcement Strip */}
      <div className="bg-brand text-ink-inverse text-[11px] sm:text-xs">
        <div className="ss-container min-h-[34px] py-1.5 flex items-center justify-between gap-4">
          <p className="truncate font-medium tracking-[0.01em]">
            Miễn phí vận chuyển toàn quốc cho đơn từ 500.000₫ · Đổi trả linh hoạt 30 ngày
          </p>
          <div className="hidden md:flex items-center gap-4 text-ink-inverse/80 shrink-0">
            <Link to={ROUTES.USER.ORDERS} className="hover:text-white transition-colors">
              Tra cứu đơn hàng
            </Link>
            <span aria-hidden="true" className="opacity-30">|</span>
            <Link to="/contact" className="hover:text-white transition-colors">
              Hỗ trợ 1900 6868
            </Link>
          </div>
        </div>
      </div>

      {/* Main Header Row */}
      <div className="ss-container h-[64px] sm:h-[72px] flex items-center justify-between gap-2 sm:gap-3 lg:gap-6">
        {/* Left: Mobile Menu + Logo */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Mở menu điều hướng"
            aria-expanded={mobileNavOpen}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 -ml-1.5 sm:-ml-2 rounded-sm text-ink hover:bg-surface-subtle bg-transparent border-0 shrink-0"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>

          <Link
            to={ROUTES.HOME}
            aria-label="StyleStore - Trang chủ"
            className="inline-flex items-center gap-2 sm:gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-xs shrink-0"
          >
            <span
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-xs bg-brand text-ink-inverse inline-flex items-center justify-center font-display font-extrabold text-xs sm:text-sm tracking-tighter group-hover:bg-accent transition-colors shrink-0"
              aria-hidden="true"
            >
              SS
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-display font-extrabold text-[15px] sm:text-lg tracking-[-0.03em] text-ink whitespace-nowrap">
                STYLE<span className="text-accent">STORE</span>
              </span>
              <span className="hidden sm:block text-[9px] font-mono uppercase tracking-[0.18em] text-ink-muted mt-0.5">
                Performance Gear
              </span>
            </span>
          </Link>
        </div>

        {/* Center: Primary Navigation (Desktop) */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden lg:flex items-center gap-6 shrink-0"
        >
          <NavLink to={ROUTES.HOME} end className={navLinkClass}>
            Trang chủ
          </NavLink>

          <NavLink to="/products" end className={navLinkClass}>
            Sản phẩm
          </NavLink>

          {/* Categories Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setCategoryMenuOpen(true)}
            onMouseLeave={() => setCategoryMenuOpen(false)}
          >
            <button
              type="button"
              aria-expanded={categoryMenuOpen}
              aria-haspopup="true"
              onClick={() => setCategoryMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-1 py-2 text-sm font-medium text-ink-secondary hover:text-ink bg-transparent border-0 transition-colors"
            >
              <span>Danh mục</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-fast ${
                  categoryMenuOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {categoryMenuOpen && (
              <div className="absolute left-0 top-full pt-2 z-dropdown">
                <div className="w-[440px] bg-surface border border-line rounded-md shadow-ss-lg p-5">
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-line-subtle">
                    <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                      Danh mục thể thao
                    </span>
                    <Link
                      to="/products"
                      onClick={() => setCategoryMenuOpen(false)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                    >
                      Xem tất cả
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                  {featuredCategories.length > 0 ? (
                    <ul className="grid grid-cols-2 gap-1.5">
                      {featuredCategories.map((cat) => (
                        <li key={cat.id}>
                          <Link
                            to={`/products?category=${encodeURIComponent(cat.name)}`}
                            onClick={() => setCategoryMenuOpen(false)}
                            className="flex flex-col px-3 py-2 rounded-sm hover:bg-surface-subtle transition-colors"
                          >
                            <span className="text-sm font-medium text-ink">
                              {cat.name}
                            </span>
                            {cat.description && (
                              <span className="text-[11px] text-ink-muted line-clamp-1 mt-0.5">
                                {cat.description}
                              </span>
                            )}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-ink-muted py-2">
                      Đang cập nhật danh mục sản phẩm...
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          <NavLink to="/about" className={navLinkClass}>
            Giới thiệu
          </NavLink>

          <NavLink to="/contact" className={navLinkClass}>
            Liên hệ
          </NavLink>
        </nav>

        {/* Desktop Inline Search */}
        <div className="hidden md:block flex-1 max-w-sm xl:max-w-md">
          <SearchBar />
        </div>

        {/* Right Utility Actions — Always Accessible on Mobile & Desktop without Overflow */}
        <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
          {/* Mobile Search Toggle */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            aria-label={mobileSearchOpen ? "Đóng tìm kiếm" : "Mở thanh tìm kiếm"}
            aria-expanded={mobileSearchOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-sm text-ink hover:bg-surface-subtle bg-transparent border-0"
          >
            {mobileSearchOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Search className="w-5 h-5" aria-hidden="true" />
            )}
          </button>

          {/* Wishlist (hidden under 360px since also in Mobile Drawer to keep 320px header crisp) */}
          <Link
            to={ROUTES.USER.WISHLIST}
            aria-label={`Danh sách yêu thích (${wishlistCount} sản phẩm)`}
            className="hidden xs:inline-flex relative items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-sm text-ink hover:bg-surface-subtle transition-colors"
          >
            <Heart className="w-5 h-5" aria-hidden="true" />
            {wishlistCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-brand text-ink-inverse text-[10px] font-mono font-bold inline-flex items-center justify-center tabular-nums"
              >
                {wishlistCount > 99 ? "99+" : wishlistCount}
              </span>
            )}
          </Link>

          {/* Cart Trigger */}
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label={`Giỏ hàng (${cartCount} sản phẩm)`}
            className="relative inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-sm text-ink hover:bg-surface-subtle bg-transparent border-0 transition-colors"
          >
            <ShoppingBag className="w-5 h-5" aria-hidden="true" />
            {cartCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-ink-inverse text-[10px] font-mono font-bold inline-flex items-center justify-center tabular-nums"
              >
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </button>

          {/* Screen reader live region for cart updates */}
          <span className="sr-only" aria-live="polite">
            Giỏ hàng hiện có {cartCount} sản phẩm
          </span>

          {/* Account Menu / Auth CTA */}
          {isAuthenticated ? (
            <Dropdown
              align="right"
              widthClass="w-60"
              trigger={({ open, toggle }) => (
                <button
                  type="button"
                  onClick={toggle}
                  aria-expanded={open}
                  aria-label="Menu tài khoản"
                  className="inline-flex items-center gap-2 min-h-[44px] pl-2 pr-2.5 rounded-sm border border-line hover:border-brand bg-surface text-ink transition-colors"
                >
                  <Avatar
                    src={user?.image}
                    name={user?.fullname || user?.id || "U"}
                    size="xs"
                    className="bg-brand text-ink-inverse border-0"
                  />
                  <span className="hidden xl:block text-xs font-semibold max-w-[100px] truncate">
                    {user?.fullname || user?.id}
                  </span>
                  <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                </button>
              )}
            >
              {({ close }) => (
                <div className="py-1">
                  <div className="px-3.5 py-2.5 border-b border-line-subtle">
                    <p className="text-sm font-semibold text-ink truncate">
                      {user?.fullname || user?.id}
                    </p>
                    <p className="text-xs text-ink-muted truncate">{user?.email}</p>
                  </div>
                  <div className="py-1">
                    <Link
                      to={ROUTES.USER.PROFILE}
                      onClick={close}
                      role="menuitem"
                      className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-ink hover:bg-surface-subtle transition-colors"
                    >
                      <UserCircle className="w-4 h-4 text-ink-secondary" aria-hidden="true" />
                      Hồ sơ cá nhân
                    </Link>
                    <Link
                      to={ROUTES.USER.ORDERS}
                      onClick={close}
                      role="menuitem"
                      className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-ink hover:bg-surface-subtle transition-colors"
                    >
                      <Package className="w-4 h-4 text-ink-secondary" aria-hidden="true" />
                      Theo dõi đơn hàng
                    </Link>
                    <Link
                      to={ROUTES.USER.ORDERHISTORY}
                      onClick={close}
                      role="menuitem"
                      className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-ink hover:bg-surface-subtle transition-colors"
                    >
                      <History className="w-4 h-4 text-ink-secondary" aria-hidden="true" />
                      Lịch sử mua hàng
                    </Link>
                    {canAccessAdmin && (
                      <Link
                        to={ADMIN_ROUTES.PORTAL}
                        onClick={close}
                        role="menuitem"
                        className="flex items-center gap-2.5 px-3.5 py-2 text-sm font-semibold text-accent hover:bg-accent-soft/60 transition-colors"
                      >
                        <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                        Trang quản trị
                      </Link>
                    )}
                  </div>
                  <div className="pt-1 mt-1 border-t border-line-subtle">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        close();
                        handleLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-[var(--ss-danger)] hover:bg-[var(--ss-danger-bg)] bg-transparent border-0 text-left transition-colors"
                    >
                      <LogOut className="w-4 h-4" aria-hidden="true" />
                      Đăng xuất
                    </button>
                  </div>
                </div>
              )}
            </Dropdown>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link
                to={ROUTES.AUTH.LOGIN}
                aria-label="Đăng nhập"
                className="inline-flex items-center justify-center gap-1.5 w-10 h-10 sm:w-auto sm:min-h-[40px] sm:px-4 rounded-sm text-sm font-semibold bg-brand text-ink-inverse hover:bg-brand-hover transition-colors whitespace-nowrap"
              >
                <User className="w-4 h-4 sm:hidden" aria-hidden="true" />
                <span className="hidden sm:inline">Đăng nhập</span>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Expandable Mobile Search Bar */}
      {mobileSearchOpen && (
        <div className="md:hidden border-t border-line-subtle bg-surface px-4 py-3">
          <SearchBar autoFocus onSubmitComplete={() => setMobileSearchOpen(false)} />
        </div>
      )}

      {/* Mobile Navigation Drawer — optimized for thumb reach */}
      <Drawer
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        placement="left"
        title="STYLESTORE"
        subtitle="Thời trang & trang bị thể thao chính hãng"
        footer={
          isAuthenticated ? (
            <div className="flex flex-col gap-2">
              <Button
                variant="secondary"
                fullWidth
                onClick={() => {
                  setMobileNavOpen(false);
                  navigate(ROUTES.USER.PROFILE);
                }}
                leftIcon={<UserCircle className="w-4 h-4" />}
              >
                {user?.fullname || "Tài khoản của tôi"}
              </Button>
              <Button
                variant="danger-outline"
                fullWidth
                onClick={() => {
                  setMobileNavOpen(false);
                  handleLogout();
                }}
                leftIcon={<LogOut className="w-4 h-4" />}
              >
                Đăng xuất
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <Button
                variant="primary"
                fullWidth
                onClick={() => {
                  setMobileNavOpen(false);
                  navigate(ROUTES.AUTH.LOGIN);
                }}
              >
                Đăng nhập
              </Button>
              <Button
                variant="secondary"
                fullWidth
                onClick={() => {
                  setMobileNavOpen(false);
                  navigate(ROUTES.AUTH.LOGIN, { state: { activeTab: "register" } });
                }}
              >
                Đăng ký
              </Button>
            </div>
          )
        }
      >
        <div className="flex flex-col gap-6">
          <SearchBar onSubmitComplete={() => setMobileNavOpen(false)} />

          <nav aria-label="Menu di động" className="flex flex-col gap-1">
            {[
              { label: "Trang chủ", to: ROUTES.HOME },
              { label: "Tất cả sản phẩm", to: "/products" },
              { label: "Giỏ hàng", to: ROUTES.USER.CART, badge: cartCount },
              { label: "Danh sách yêu thích", to: ROUTES.USER.WISHLIST, badge: wishlistCount },
              { label: "Theo dõi đơn hàng", to: ROUTES.USER.ORDERS },
              { label: "Lịch sử mua hàng", to: ROUTES.USER.ORDERHISTORY },
              { label: "Giới thiệu StyleStore", to: "/about" },
              { label: "Liên hệ & Hỗ trợ", to: "/contact" },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileNavOpen(false)}
                className="flex items-center justify-between min-h-[44px] px-3 rounded-sm text-sm font-medium text-ink hover:bg-surface-subtle transition-colors"
              >
                <span>{item.label}</span>
                {item.badge > 0 && (
                  <span className="px-2 py-0.5 text-xs font-mono font-bold rounded-full bg-surface-muted text-ink tabular-nums">
                    {item.badge}
                  </span>
                )}
              </Link>
            ))}

            {canAccessAdmin && (
              <Link
                to={ADMIN_ROUTES.PORTAL}
                onClick={() => setMobileNavOpen(false)}
                className="flex items-center gap-2 min-h-[44px] px-3 rounded-sm text-sm font-semibold text-accent hover:bg-accent-soft transition-colors"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Trang Quản trị</span>
              </Link>
            )}
          </nav>

          {featuredCategories.length > 0 && (
            <div className="pt-4 border-t border-line-subtle">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-muted mb-2.5 px-3">
                Danh mục nổi bật
              </p>
              <div className="flex flex-wrap gap-2 px-3">
                {featuredCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/products?category=${encodeURIComponent(cat.name)}`}
                    onClick={() => setMobileNavOpen(false)}
                    className="px-3 py-1.5 text-xs font-medium rounded-xs border border-line bg-canvas text-ink hover:border-brand transition-colors"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </Drawer>
    </header>
  );
};

export default Header;
