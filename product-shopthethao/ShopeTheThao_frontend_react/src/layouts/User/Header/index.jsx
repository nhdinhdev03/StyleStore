import React, { useEffect, useState, useMemo, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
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
import { Drawer, Dropdown, SearchBar, Button, Avatar, ProductImage, BrandLogo } from "components/ui";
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

  const handleBrandLogoClick = () => {
    setMobileNavOpen(false);
    setSearchOverlayOpen(false);
    setMegaMenuOpen(false);
    setBrandMenuOpen(false);
    if (location.pathname === ROUTES.HOME) {
      window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0, left: 0 });
    }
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

  // Mutually exclusive active navigation key — guarantees at most ONE header underline at any time
  const activeNavKey = useMemo(() => {
    const path = location.pathname;
    const params = new URLSearchParams(location.search);
    const sort = params.get("sort") || "";
    const hasBrand =
      params.getAll("brand").filter(Boolean).length > 0 || path.startsWith("/brand/");

    if (path === "/about") return "about";
    if (
      path.startsWith("/products") ||
      path.startsWith("/product/") ||
      path.startsWith("/category/") ||
      path.startsWith("/brand/")
    ) {
      if (sort === "newest") return "newest";
      if (sort === "bestseller") return "bestseller";
      if (sort === "price-asc") return "outlet";
      if (hasBrand) return "brands";
      return "products";
    }
    return null;
  }, [location.pathname, location.search]);

  const getNavItemClass = (key, { accent = false, isButton = false } = {}) => {
    const isActive = activeNavKey === key;
    return [
      "relative inline-flex items-center gap-1 px-1 h-[64px] text-[13px] uppercase transition-colors duration-fast whitespace-nowrap",
      accent
        ? "font-bold tracking-[0.05em]"
        : "font-semibold tracking-[0.04em]",
      isButton ? "bg-transparent border-0 cursor-pointer" : "",
      "after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:origin-center after:transition-transform after:duration-base",
      accent ? "after:bg-accent" : "after:bg-brand",
      isActive
        ? `${accent ? "text-accent" : "text-ink"} after:scale-x-100`
        : `${
            accent
              ? "text-accent/90 hover:text-accent-hover"
              : "text-ink-secondary hover:text-ink"
          } after:scale-x-0`,
    ]
      .filter(Boolean)
      .join(" ");
  };

  return (
    <header
      className={`sticky top-0 z-header w-full bg-white/90 backdrop-blur-lg transition-[box-shadow,border-color,background-color] duration-base ${
        scrolled
          ? "border-b border-[#0B1324]/[0.09] shadow-[0_8px_28px_-14px_rgba(11,19,36,0.14)]"
          : "border-b border-[#0B1324]/[0.06]"
      }`}
    >
      {/* Single-Row Flagship Header (64px Desktop / 58px Mobile) */}
      <div className="ss-container !px-2.5 sm:!px-6 h-[58px] sm:h-[64px] flex items-center justify-between gap-1.5 sm:gap-3">
        {/* Left: Mobile Drawer Trigger + Brand Lockup */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Mở menu điều hướng"
            aria-expanded={mobileNavOpen}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 -ml-1 rounded-sm text-ink hover:bg-surface-subtle bg-transparent border-0 shrink-0 cursor-pointer"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>

          <Link
            to={ROUTES.HOME}
            onClick={handleBrandLogoClick}
            aria-label="StyleStore - Về trang chủ"
            className="inline-flex items-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-xs min-w-0"
          >
            <BrandLogo size="md" variant="light" subtitle="Athletic Studio" compactMobile />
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
              className={getNavItemClass("products", { isButton: true })}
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
              <div className="ss-dropdown-enter absolute left-0 right-0 top-full z-dropdown bg-white/95 backdrop-blur-xl border-t border-b border-line shadow-[0_24px_56px_-18px_rgba(11,19,36,0.18)]">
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
                          className="group flex items-center gap-3.5 p-2.5 rounded-xl border border-line bg-[#F8FAFC] hover:border-brand hover:bg-white hover:shadow-ss-sm transition-all"
                        >
                          <div className="w-16 h-20 rounded-lg overflow-hidden bg-surface-subtle shrink-0">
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
            className={getNavItemClass("newest")}
          >
            <span>Hàng Mới</span>
            <span className="px-1.5 py-0.5 -mt-3 rounded-xs bg-accent text-white text-[9px] font-mono font-bold leading-none">
              NEW
            </span>
          </Link>

          <Link
            to="/products?sort=bestseller"
            className={getNavItemClass("bestseller")}
          >
            Bán Chạy
          </Link>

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
              className={getNavItemClass("brands", { isButton: true })}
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
              <div className="ss-dropdown-enter absolute left-0 top-full pt-1.5 z-dropdown">
                <div className="w-60 bg-white/95 backdrop-blur-xl border border-line rounded-2xl shadow-[0_20px_48px_-14px_rgba(11,19,36,0.18)] p-2.5">
                  <ul className="flex flex-col gap-0.5 m-0 p-0 list-none">
                    {featuredBrands.map((brandName) => (
                      <li key={brandName}>
                        <Link
                          to={`/products?brand=${encodeURIComponent(brandName)}`}
                          onClick={() => setBrandMenuOpen(false)}
                          className="flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-ink hover:bg-surface-subtle transition-colors"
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
            className={getNavItemClass("outlet", { accent: true })}
          >
            <Flame className="w-3.5 h-3.5" aria-hidden="true" />
            <span>OUTLET</span>
          </Link>

          <Link to="/about" className={getNavItemClass("about")}>
            Về StyleStore
          </Link>
        </nav>

        {/* Right: Clean Monochrome Utility Cluster */}
        <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
          {/* Search Overlay Trigger */}
          <button
            type="button"
            onClick={() => setSearchOverlayOpen((v) => !v)}
            aria-label={searchOverlayOpen ? "Đóng tìm kiếm" : "Mở tìm kiếm sản phẩm"}
            aria-expanded={searchOverlayOpen}
            className="inline-flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 rounded-full text-ink hover:bg-surface-subtle bg-transparent border-0 transition-colors cursor-pointer"
          >
            {searchOverlayOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Search className="w-5 h-5" aria-hidden="true" />
            )}
          </button>

          {/* Wishlist (shown directly on >= 640px; always available inside Account Menu & Mobile Drawer on small phones) */}
          <Link
            to={ROUTES.USER.WISHLIST}
            aria-label={`Danh sách yêu thích (${wishlistCount} sản phẩm)`}
            className="hidden sm:inline-flex relative items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full text-ink hover:bg-surface-subtle transition-colors"
          >
            <Heart className="w-5 h-5" aria-hidden="true" />
            {wishlistCount > 0 && (
              <span
                aria-hidden="true"
                className={`absolute top-1.5 right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-brand text-ink-inverse text-[10px] font-mono font-bold inline-flex items-center justify-center tabular-nums ring-2 ring-white ${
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
              widthClass="w-64 max-w-[calc(100vw-24px)]"
              trigger={({ open, toggle }) => (
                <button
                  type="button"
                  onClick={toggle}
                  aria-expanded={open}
                  aria-label="Menu tài khoản"
                  className="inline-flex items-center justify-center sm:justify-start gap-2 w-9 h-9 p-0 sm:w-auto sm:h-auto sm:min-h-[40px] sm:pl-1.5 sm:pr-2.5 rounded-full border border-line hover:border-brand bg-surface text-ink transition-colors cursor-pointer"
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
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        close();
                        if (location.pathname === ROUTES.USER.CART) return;
                        setCartDrawerOpen(true);
                      }}
                      className="w-full flex items-center justify-between gap-2.5 px-4 py-2 text-sm font-medium text-ink hover:bg-surface-subtle bg-transparent border-0 text-left transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <ShoppingBag className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                        <span className="truncate">Giỏ hàng của tôi</span>
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold tabular-nums shrink-0 ${
                          cartCount > 0
                            ? "bg-accent text-white"
                            : "bg-surface-subtle text-ink-muted"
                        }`}
                      >
                        {cartCount > 99 ? "99+" : cartCount} SP
                      </span>
                    </button>
                    <Link
                      to={ROUTES.USER.WISHLIST}
                      onClick={close}
                      role="menuitem"
                      className="flex items-center justify-between gap-2.5 px-4 py-2 text-sm text-ink hover:bg-surface-subtle transition-colors"
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <Heart className="w-4 h-4 text-ink-secondary shrink-0" aria-hidden="true" />
                        <span className="truncate">Sản phẩm yêu thích</span>
                      </span>
                      {wishlistCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-surface-subtle text-ink text-[11px] font-mono font-bold tabular-nums shrink-0">
                          {wishlistCount > 99 ? "99+" : wishlistCount}
                        </span>
                      )}
                    </Link>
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
              className="inline-flex items-center justify-center gap-1.5 w-9 h-9 sm:w-auto sm:min-h-[40px] sm:px-5 rounded-full text-xs font-bold bg-[#0B1324] text-white shadow-[0_4px_12px_-4px_rgba(11,19,36,0.45)] hover:bg-[#1B2A4A] transition-all whitespace-nowrap"
            >
              <User className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Đăng nhập</span>
            </Link>
          )}

          {/* Cart Drawer Trigger — always visible on every viewport including 320px/360px phones */}
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label={`Giỏ hàng (${cartCount} sản phẩm)`}
            className="relative inline-flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 rounded-full text-ink hover:bg-surface-subtle active:scale-95 bg-transparent border-0 transition-all cursor-pointer shrink-0"
          >
            <ShoppingBag className={`w-5 h-5 ${cartPop ? "ss-pop-badge" : ""}`} aria-hidden="true" />
            <span
              aria-hidden="true"
              className={`absolute top-0.5 right-0 sm:top-1 sm:right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-mono font-bold inline-flex items-center justify-center tabular-nums ring-2 ring-white transition-colors ${
                cartCount > 0
                  ? "bg-accent text-white shadow-ss-xs"
                  : "bg-[#E2E8F0] text-[#475569]"
              } ${cartPop ? "ss-pop-badge" : ""}`}
            >
              {cartCount > 99 ? "99+" : cartCount}
            </span>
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
              { label: "Bán chạy", to: "/products?sort=bestseller" },
              { label: "OUTLET · Giá tốt", to: "/products?sort=price-asc", accent: true },
              { label: "Giỏ hàng", to: ROUTES.USER.CART, badge: cartCount, alwaysShowBadge: true, highlightBadge: true },
              { label: "Danh sách yêu thích", to: ROUTES.USER.WISHLIST, badge: wishlistCount },
              { label: "Theo dõi đơn hàng", to: ROUTES.USER.ORDERS },
              { label: "Về StyleStore", to: "/about" },
              { label: "Liên hệ & Hỗ trợ", to: "/contact" },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => {
                  setMobileNavOpen(false);
                  if (item.to === location.pathname) {
                    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
                  }
                }}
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
                  {(item.badge > 0 || item.alwaysShowBadge) && (
                    <span
                      className={`px-2 py-0.5 text-xs font-mono font-bold rounded-full tabular-nums ${
                        item.highlightBadge && item.badge > 0
                          ? "bg-accent text-white"
                          : "bg-surface-subtle text-ink-secondary"
                      }`}
                    >
                      {item.badge > 99 ? "99+" : item.badge}
                      {item.alwaysShowBadge ? " SP" : ""}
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
