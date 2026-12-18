import React, { useEffect, useState, useMemo, useRef } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  LogOut,
  Package,
  History,
  ShieldCheck,
  UserCircle,
  ArrowRight,
  MapPin,
  Flame,
} from "lucide-react";
import { useShop, formatVND, getDiscountedPrice } from "context/ShopContext";
import { useAuth } from "hooks/useAuth";
import { ROUTES, ADMIN_ROUTES } from "constants/routeConstants";
import { Drawer, Dropdown, SearchBar, Button, Avatar, ProductImage } from "components/ui";
import { isAdminOrStaff } from "utils/roleManager";

const PRICE_QUICK_LINKS = [
  { label: "Dưới 500.000₫", to: "/products?maxPrice=500000" },
  { label: "500.000₫ – 1.500.000₫", to: "/products?minPrice=500000&maxPrice=1500000" },
  { label: "1.500.000₫ – 3.000.000₫", to: "/products?minPrice=1500000&maxPrice=3000000" },
  { label: "Trên 3.000.000₫", to: "/products?minPrice=3000000" },
];

const Header = ({ onMobileMenuToggle }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { products, categories, brands, cartCount, wishlistCount, setCartDrawerOpen } =
    useShop();
  const { user, roles, isAuthenticated, logout } = useAuth();

  const [scrolled, setScrolled] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchOverlayOpen, setSearchOverlayOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [brandMenuOpen, setBrandMenuOpen] = useState(false);
  const [cartPop, setCartPop] = useState(false);
  const [wishlistPop, setWishlistPop] = useState(false);
  const prevCartCountRef = useRef(cartCount);
  const prevWishlistCountRef = useRef(wishlistCount);

  useEffect(() => {
    if (cartCount > prevCartCountRef.current) {
      setCartPop(true);
      const t = setTimeout(() => setCartPop(false), 420);
      prevCartCountRef.current = cartCount;
      return () => clearTimeout(t);
    }
    prevCartCountRef.current = cartCount;
  }, [cartCount]);

  useEffect(() => {
    if (wishlistCount > prevWishlistCountRef.current) {
      setWishlistPop(true);
      const t = setTimeout(() => setWishlistPop(false), 420);
      prevWishlistCountRef.current = wishlistCount;
      return () => clearTimeout(t);
    }
    prevWishlistCountRef.current = wishlistCount;
  }, [wishlistCount]);

  const canAccessAdmin = useMemo(() => isAdminOrStaff(roles), [roles]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileNavOpen(false);
    setSearchOverlayOpen(false);
    setMegaMenuOpen(false);
    setBrandMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    onMobileMenuToggle?.(mobileNavOpen);
  }, [mobileNavOpen, onMobileMenuToggle]);

  useEffect(() => {
    if (!searchOverlayOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setSearchOverlayOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchOverlayOpen]);

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.HOME);
  };

  const featuredCategories = useMemo(() => categories.slice(0, 8), [categories]);

  const featuredBrands = useMemo(() => {
    if (brands.length > 0) return brands.map((b) => b.name).filter(Boolean).slice(0, 8);
    return Array.from(
      new Set(products.map((p) => p.brand).filter((b) => b && b !== "StyleStore"))
    ).slice(0, 8);
  }, [brands, products]);

  const megaMenuSpotlights = useMemo(
    () => products.filter((p) => p.status !== false && p.inStock).slice(0, 2),
    [products]
  );

  const navLinkClass = ({ isActive }) =>
    [
      "relative inline-flex items-center gap-1 px-1 h-[64px] text-[13px] font-semibold uppercase tracking-[0.04em] transition-colors duration-fast whitespace-nowrap",
      "after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-brand after:origin-left after:transition-transform after:duration-base",
      isActive
        ? "text-ink after:scale-x-100"
        : "text-ink-secondary hover:text-ink after:scale-x-0 hover:after:scale-x-100",
    ].join(" ");

  return (
    <header
      className={`sticky top-0 z-header w-full bg-surface transition-[box-shadow,border-color] duration-base ${
        scrolled
          ? "border-b border-line shadow-ss-sm"
          : "border-b border-line-subtle"
      }`}
    >
      {/* Single-Row Flagship Header (64px Desktop / 58px Mobile) */}
      <div className="ss-container h-[58px] sm:h-[64px] flex items-center justify-between gap-3">
        {/* Left: Mobile Drawer Trigger + Brand Lockup */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Mở menu điều hướng"
            aria-expanded={mobileNavOpen}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 -ml-1.5 rounded-sm text-ink hover:bg-surface-subtle bg-transparent border-0 shrink-0"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>

          <Link
            to={ROUTES.HOME}
            aria-label="StyleStore - Trang chủ"
            className="inline-flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-xs shrink-0"
          >
            <span
              className="w-8 h-8 rounded-xs bg-brand text-ink-inverse inline-flex items-center justify-center font-display font-extrabold text-xs tracking-tighter group-hover:bg-accent transition-colors shrink-0"
              aria-hidden="true"
            >
              SS
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-display font-extrabold text-base sm:text-[18px] tracking-[-0.03em] text-ink whitespace-nowrap">
                STYLE<span className="text-accent">STORE</span>
              </span>
              <span className="hidden sm:block text-[9px] font-mono uppercase tracking-[0.2em] text-ink-muted mt-0.5">
                Athletic Studio
              </span>
            </span>
          </Link>
        </div>

        {/* Center: Flagship Single-Line Desktop Navigation */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden lg:flex items-center gap-7 shrink-0"
        >
          {/* Full-Width Mega Menu Trigger */}
          <div
            className="static"
            onMouseEnter={() => {
              setMegaMenuOpen(true);
              setBrandMenuOpen(false);
            }}
            onMouseLeave={() => setMegaMenuOpen(false)}
          >
            <button
              type="button"
              aria-expanded={megaMenuOpen}
              aria-haspopup="true"
              onClick={() => setMegaMenuOpen((v) => !v)}
              className={[
                "relative inline-flex items-center gap-1 px-1 h-[64px] text-[13px] font-semibold uppercase tracking-[0.04em] bg-transparent border-0 transition-colors cursor-pointer",
                "after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-brand after:origin-left after:transition-transform after:duration-base",
                megaMenuOpen || location.pathname.startsWith("/products")
                  ? "text-ink after:scale-x-100"
                  : "text-ink-secondary hover:text-ink after:scale-x-0 hover:after:scale-x-100",
              ].join(" ")}
            >
              <span>Sản phẩm</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-fast ${
                  megaMenuOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {/* Full-Width Editorial Mega Menu Panel */}
            {megaMenuOpen && (
              <div className="ss-dropdown-enter absolute left-0 right-0 top-full z-dropdown bg-surface border-t border-b border-line shadow-ss-lg">
                <div className="ss-container py-7">
                  <div className="grid grid-cols-12 gap-8">
                    {/* Left 8 cols: 3 structured link columns */}
                    <div className="col-span-8 grid grid-cols-3 gap-6">
                      <div>
                        <p className="text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-ink pb-2.5 mb-3 border-b border-line-subtle">
                          Danh mục sản phẩm
                        </p>
                        <ul className="flex flex-col gap-1.5 m-0 p-0 list-none">
                          <li>
                            <Link
                              to="/products"
                              onClick={() => setMegaMenuOpen(false)}
                              className="inline-flex items-center gap-1.5 py-1 text-sm font-semibold text-ink hover:text-accent transition-colors"
                            >
                              Tất cả sản phẩm
                              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </Link>
                          </li>
                          {featuredCategories.map((cat) => (
                            <li key={cat.id}>
                              <Link
                                to={`/products?category=${encodeURIComponent(cat.name)}`}
                                onClick={() => setMegaMenuOpen(false)}
                                className="block py-1 text-sm text-ink-secondary hover:text-ink hover:translate-x-0.5 transition-all"
                              >
                                {cat.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <p className="text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-ink pb-2.5 mb-3 border-b border-line-subtle">
                          Thương hiệu chính hãng
                        </p>
                        <ul className="flex flex-col gap-1.5 m-0 p-0 list-none">
                          {featuredBrands.map((brandName) => (
                            <li key={brandName}>
                              <Link
                                to={`/products?brand=${encodeURIComponent(brandName)}`}
                                onClick={() => setMegaMenuOpen(false)}
                                className="block py-1 text-sm text-ink-secondary hover:text-ink hover:translate-x-0.5 transition-all"
                              >
                                {brandName}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <p className="text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-ink pb-2.5 mb-3 border-b border-line-subtle">
                          Chọn nhanh theo ngân sách
                        </p>
                        <ul className="flex flex-col gap-1.5 m-0 p-0 list-none">
                          {PRICE_QUICK_LINKS.map((item) => (
                            <li key={item.to}>
                              <Link
                                to={item.to}
                                onClick={() => setMegaMenuOpen(false)}
                                className="block py-1 text-sm text-ink-secondary hover:text-ink hover:translate-x-0.5 transition-all"
                              >
                                {item.label}
                              </Link>
                            </li>
                          ))}
                          <li className="pt-2">
                            <Link
                              to="/products?inStock=1"
                              onClick={() => setMegaMenuOpen(false)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs bg-[var(--ss-success-bg)] text-[var(--ss-success)] text-xs font-semibold"
                            >
                              Chỉ xem hàng sẵn kho
                            </Link>
                          </li>
                        </ul>
                      </div>
                    </div>

                    {/* Right 4 cols: 2 Stacked Editorial Spotlight Cards */}
                    <div className="col-span-4 flex flex-col gap-3">
                      <p className="text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-ink-muted">
                        Tiêu điểm nổi bật
                      </p>
                      {megaMenuSpotlights.map((item) => (
                        <Link
                          key={item.id}
                          to={ROUTES.SHOP.DETAILS(item.id)}
                          onClick={() => setMegaMenuOpen(false)}
                          className="group flex items-center gap-3.5 p-2.5 rounded-md border border-line bg-surface-subtle/60 hover:border-brand hover:bg-surface transition-all"
                        >
                          <div className="w-16 h-20 rounded-xs overflow-hidden bg-surface-subtle shrink-0">
                            <ProductImage
                              src={item.thumbnail}
                              alt={item.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-slow"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-accent font-semibold">
                              {item.brand || item.category}
                            </span>
                            <p className="text-sm font-display font-bold text-ink line-clamp-1 group-hover:text-accent transition-colors mt-0.5">
                              {item.name}
                            </p>
                            <p className="text-xs font-mono font-bold text-ink-secondary mt-1 tabular-nums">
                              {formatVND(getDiscountedPrice(item))}
                            </p>
                          </div>
                          <ChevronRight
                            className="w-4 h-4 text-ink-muted group-hover:text-ink shrink-0"
                            aria-hidden="true"
                          />
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <Link
            to="/products?sort=newest"
            className="relative inline-flex items-center gap-1 px-1 h-[64px] text-[13px] font-semibold uppercase tracking-[0.04em] text-ink-secondary hover:text-ink transition-colors whitespace-nowrap"
          >
            <span>Hàng Mới</span>
            <span className="px-1.5 py-0.5 -mt-3 rounded-xs bg-accent text-white text-[9px] font-mono font-bold leading-none">
              NEW
            </span>
          </Link>

          <NavLink to="/products" end className={navLinkClass}>
            Bán Chạy
          </NavLink>

          {/* Brands Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => {
              setBrandMenuOpen(true);
              setMegaMenuOpen(false);
            }}
            onMouseLeave={() => setBrandMenuOpen(false)}
          >
            <button
              type="button"
              aria-expanded={brandMenuOpen}
              aria-haspopup="true"
              onClick={() => setBrandMenuOpen((v) => !v)}
              className="relative inline-flex items-center gap-1 px-1 h-[64px] text-[13px] font-semibold uppercase tracking-[0.04em] text-ink-secondary hover:text-ink bg-transparent border-0 transition-colors cursor-pointer"
            >
              <span>Thương Hiệu</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-fast ${
                  brandMenuOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>
            {brandMenuOpen && (
              <div className="ss-dropdown-enter absolute left-0 top-full pt-1 z-dropdown">
                <div className="w-60 bg-surface border border-line rounded-md shadow-ss-lg p-3">
                  <ul className="flex flex-col gap-0.5 m-0 p-0 list-none">
                    {featuredBrands.map((brandName) => (
                      <li key={brandName}>
                        <Link
                          to={`/products?brand=${encodeURIComponent(brandName)}`}
                          onClick={() => setBrandMenuOpen(false)}
                          className="flex items-center justify-between px-3 py-2 rounded-xs text-sm font-medium text-ink hover:bg-surface-subtle transition-colors"
                        >
                          <span>{brandName}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>

          <Link
            to="/products?sort=price-asc"
            className="relative inline-flex items-center gap-1 px-1 h-[64px] text-[13px] font-bold uppercase tracking-[0.05em] text-accent hover:text-accent-hover transition-colors whitespace-nowrap"
          >
            <Flame className="w-3.5 h-3.5" aria-hidden="true" />
            <span>OUTLET</span>
          </Link>

          <NavLink to="/about" className={navLinkClass}>
            Về StyleStore
          </NavLink>
        </nav>

        {/* Right: Clean Monochrome Utility Cluster */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Search Overlay Trigger */}
          <button
            type="button"
            onClick={() => setSearchOverlayOpen((v) => !v)}
            aria-label={searchOverlayOpen ? "Đóng tìm kiếm" : "Mở tìm kiếm sản phẩm"}
            aria-expanded={searchOverlayOpen}
            className="inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full text-ink hover:bg-surface-subtle bg-transparent border-0 transition-colors cursor-pointer"
          >
            {searchOverlayOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Search className="w-5 h-5" aria-hidden="true" />
            )}
          </button>

          {/* Wishlist */}
          <Link
            to={ROUTES.USER.WISHLIST}
            aria-label={`Danh sách yêu thích (${wishlistCount} sản phẩm)`}
            className="hidden xs:inline-flex relative items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full text-ink hover:bg-surface-subtle transition-colors"
          >
            <Heart className="w-5 h-5" aria-hidden="true" />
            {wishlistCount > 0 && (
              <span
                aria-hidden="true"
                className={`absolute top-1.5 right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-brand text-ink-inverse text-[10px] font-mono font-bold inline-flex items-center justify-center tabular-nums ${
                  wishlistPop ? "ss-pop-badge" : ""
                }`}
              >
                {wishlistCount > 99 ? "99+" : wishlistCount}
              </span>
            )}
          </Link>

          {/* Account Menu / Login */}
          {isAuthenticated ? (
            <Dropdown
              align="right"
              widthClass="w-64"
              trigger={({ open, toggle }) => (
                <button
                  type="button"
                  onClick={toggle}
                  aria-expanded={open}
                  aria-label="Menu tài khoản"
                  className="inline-flex items-center gap-2 min-h-[40px] pl-1.5 pr-2.5 rounded-full border border-line hover:border-brand bg-surface text-ink transition-colors cursor-pointer"
                >
                  <Avatar
                    src={user?.image}
                    name={user?.fullname || user?.id || "U"}
                    size="xs"
                    className="bg-brand text-ink-inverse border-0"
                  />
                  <span className="hidden xl:block text-xs font-semibold max-w-[96px] truncate">
                    {user?.fullname || user?.id}
                  </span>
                  <ChevronDown
                    className="hidden sm:block w-3.5 h-3.5 text-ink-muted"
                    aria-hidden="true"
                  />
                </button>
              )}
            >
              {({ close }) => (
                <div className="py-1">
                  <div className="px-4 py-3 border-b border-line-subtle bg-surface-subtle/50 flex items-center gap-3">
                    <Avatar
                      src={user?.image}
                      name={user?.fullname || user?.id || "U"}
                      size="sm"
                      className="bg-brand text-ink-inverse border-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-ink truncate">
                        {user?.fullname || user?.id}
                      </p>
                      <p className="text-xs text-ink-muted truncate mt-0.5">{user?.email}</p>
                    </div>
                  </div>
                  <div className="py-1.5">
                    <Link
                      to={ROUTES.USER.PROFILE}
                      onClick={close}
                      role="menuitem"
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-ink hover:bg-surface-subtle transition-colors"
                    >
                      <UserCircle className="w-4 h-4 text-ink-secondary" aria-hidden="true" />
                      Hồ sơ & Sổ địa chỉ
                    </Link>
                    <Link
                      to={ROUTES.USER.ORDERS}
                      onClick={close}
                      role="menuitem"
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-ink hover:bg-surface-subtle transition-colors"
                    >
                      <Package className="w-4 h-4 text-ink-secondary" aria-hidden="true" />
                      Theo dõi đơn hàng
                    </Link>
                    <Link
                      to={ROUTES.USER.ORDERHISTORY}
                      onClick={close}
                      role="menuitem"
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-ink hover:bg-surface-subtle transition-colors"
                    >
                      <History className="w-4 h-4 text-ink-secondary" aria-hidden="true" />
                      Lịch sử mua hàng
                    </Link>
                    {canAccessAdmin && (
                      <Link
                        to={ADMIN_ROUTES.PORTAL}
                        onClick={close}
                        role="menuitem"
                        className="flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-accent hover:bg-accent-soft/60 transition-colors"
                      >
                        <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                        Trang quản trị Admin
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
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-[var(--ss-danger)] hover:bg-[var(--ss-danger-bg)] bg-transparent border-0 text-left transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" aria-hidden="true" />
                      Đăng xuất
                    </button>
                  </div>
                </div>
              )}
            </Dropdown>
          ) : (
            <Link
              to={ROUTES.AUTH.LOGIN}
              aria-label="Đăng nhập"
              className="inline-flex items-center justify-center gap-1.5 w-10 h-10 sm:w-auto sm:min-h-[40px] sm:px-4 rounded-full text-xs font-semibold bg-brand text-ink-inverse hover:bg-brand-hover transition-colors whitespace-nowrap"
            >
              <User className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Đăng nhập</span>
            </Link>
          )}

          {/* Cart Drawer Trigger */}
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label={`Giỏ hàng (${cartCount} sản phẩm)`}
            className="relative inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full text-ink hover:bg-surface-subtle active:scale-95 bg-transparent border-0 transition-all cursor-pointer"
          >
            <ShoppingBag className={`w-5 h-5 ${cartPop ? "ss-pop-badge" : ""}`} aria-hidden="true" />
            {cartCount > 0 && (
              <span
                aria-hidden="true"
                className={`absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-white text-[10px] font-mono font-bold inline-flex items-center justify-center tabular-nums ${
                  cartPop ? "ss-pop-badge" : ""
                }`}
              >
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </button>

          <span className="sr-only" aria-live="polite">
            Giỏ hàng hiện có {cartCount} sản phẩm
          </span>
        </div>
      </div>

      {/* Full-Width Top Search Overlay Drawer (ICONDENIM Pattern) */}
      {searchOverlayOpen && (
        <>
          <div
            className="fixed inset-0 top-[58px] sm:top-[64px] z-dropdown bg-brand/40 backdrop-blur-[2px]"
            onClick={() => setSearchOverlayOpen(false)}
            aria-hidden="true"
          />
          <div className="ss-dropdown-enter absolute left-0 right-0 top-full z-dropdown bg-surface border-t border-b border-line shadow-ss-lg">
            <div className="ss-container py-6 sm:py-8 max-w-3xl mx-auto">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-ink-muted">
                  Tìm kiếm nhanh sản phẩm & thương hiệu
                </span>
                <button
                  type="button"
                  onClick={() => setSearchOverlayOpen(false)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-ink bg-transparent border-0 cursor-pointer"
                >
                  <span>Đóng (ESC)</span>
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              <SearchBar
                autoFocus
                placeholder="Nhập tên sản phẩm không dấu (VD: giay nike, ao dri-fit, vo co cao)..."
                onSubmitComplete={() => setSearchOverlayOpen(false)}
              />
            </div>
          </div>
        </>
      )}

      {/* Mobile Navigation Drawer */}
      <Drawer
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        placement="left"
        title="STYLESTORE"
        subtitle="Athletic Studio · Thời trang thể thao chính hãng"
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
        <div className="flex flex-col gap-5">
          <SearchBar onSubmitComplete={() => setMobileNavOpen(false)} />

          <nav aria-label="Menu di động" className="flex flex-col divide-y divide-line-subtle">
            {[
              { label: "Trang chủ", to: ROUTES.HOME },
              { label: "Tất cả sản phẩm", to: "/products" },
              { label: "Hàng mới về", to: "/products?sort=newest", tag: "NEW" },
              { label: "OUTLET · Giá tốt", to: "/products?sort=price-asc", accent: true },
              { label: "Giỏ hàng", to: ROUTES.USER.CART, badge: cartCount },
              { label: "Danh sách yêu thích", to: ROUTES.USER.WISHLIST, badge: wishlistCount },
              { label: "Theo dõi đơn hàng", to: ROUTES.USER.ORDERS },
              { label: "Về StyleStore", to: "/about" },
              { label: "Liên hệ & Hỗ trợ", to: "/contact" },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileNavOpen(false)}
                className={`flex items-center justify-between min-h-[46px] px-1 text-sm font-semibold transition-colors ${
                  item.accent ? "text-accent" : "text-ink hover:text-accent"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span>{item.label}</span>
                  {item.tag && (
                    <span className="px-1.5 py-0.5 rounded-xs bg-accent text-white text-[9px] font-mono font-bold">
                      {item.tag}
                    </span>
                  )}
                </span>
                <span className="flex items-center gap-1.5">
                  {item.badge > 0 && (
                    <span className="px-2 py-0.5 text-xs font-mono font-bold rounded-full bg-surface-subtle text-ink tabular-nums">
                      {item.badge}
                    </span>
                  )}
                  <ChevronRight className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                </span>
              </Link>
            ))}

            {canAccessAdmin && (
              <Link
                to={ADMIN_ROUTES.PORTAL}
                onClick={() => setMobileNavOpen(false)}
                className="flex items-center justify-between min-h-[46px] px-1 text-sm font-bold text-accent"
              >
                <span className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Trang Quản trị Admin</span>
                </span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            )}
          </nav>

          {featuredCategories.length > 0 && (
            <div className="pt-2">
              <p className="text-[11px] font-mono font-bold uppercase tracking-[0.1em] text-ink-muted mb-2.5">
                Danh mục nổi bật
              </p>
              <div className="flex flex-wrap gap-2">
                {featuredCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/products?category=${encodeURIComponent(cat.name)}`}
                    onClick={() => setMobileNavOpen(false)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-xs border border-line bg-surface-subtle text-ink hover:border-brand transition-colors"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="p-3 rounded-sm bg-surface-subtle border border-line-subtle flex items-start gap-2.5 text-xs text-ink-secondary">
            <MapPin className="w-4 h-4 text-brand shrink-0 mt-0.5" aria-hidden="true" />
            <span>Flagship Store: 128 Nguyễn Huệ, Phường Sài Gòn, TP. Hồ Chí Minh</span>
          </div>
        </div>
      </Drawer>
    </header>
  );
};

export default Header;
