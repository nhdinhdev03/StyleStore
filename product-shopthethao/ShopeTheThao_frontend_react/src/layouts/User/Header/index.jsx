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
  ChevronLeft,
  ChevronRight,
  LogOut,
  Package,
  History,
  ShieldCheck,
  UserCircle,
  ArrowRight,
  MapPin,
  Pause,
  Play,
  TrendingUp,
} from "lucide-react";
import { useShop, formatVND, getDiscountedPrice } from "context/ShopContext";
import { useAuth } from "hooks/useAuth";
import { ROUTES, ADMIN_ROUTES } from "constants/routeConstants";
import { matchesVietnamese } from "utils/vietnameseSearch";
import {
  Drawer,
  Dropdown,
  SearchBar,
  Button,
  Avatar,
  ProductImage,
  BrandLogo,
} from "components/ui";
import { isAdminOrStaff } from "utils/roleManager";
import announcementsApi from "api/Admin/Announcements/announcementsApi";
import { getContrastText } from "components/common/AnnouncementTopBarPreview";

const FALLBACK_TOP_BAR_ANNOUNCEMENTS = [
  {
    id: "fallback-freeship",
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
  {
    id: "fallback-returns",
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
  {
    id: "fallback-new",
    badgeText: "MỚI",
    title: "Hàng mới về mùa giải 2026 — Khám phá bộ sưu tập ngay",
    ctaLabel: "Khám phá",
    ctaUrl: "/products?sort=newest",
    tickerBgColor: "#0F172A",
    tickerTextColor: "#FFFFFF",
    tickerAccentColor: "#38BDF8",
    tickerAnimation: "SLIDE",
    tickerSpeedMs: 4800,
    displayScope: "ALL_STOREFRONT",
  },
];

const PRICE_QUICK_LINKS = [
  { label: "Dưới 500.000₫", to: "/products?maxPrice=500000" },
  {
    label: "500.000₫ – 1.500.000₫",
    to: "/products?minPrice=500000&maxPrice=1500000",
  },
  {
    label: "1.500.000₫ – 3.000.000₫",
    to: "/products?minPrice=1500000&maxPrice=3000000",
  },
  { label: "Trên 3.000.000₫", to: "/products?minPrice=3000000" },
];

const TRENDING_SEARCHES = [
  "Giày chạy bộ",
  "Áo thể thao",
  "Quần tập gym",
  "Vớ cổ cao",
  "Nike",
  "Adidas",
];

const Header = ({ onMobileMenuToggle }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    products,
    categories,
    brands,
    cartCount,
    wishlistCount,
    setCartDrawerOpen,
  } = useShop();
  const { user, roles, isAuthenticated, logout } = useAuth();

  const [scrolled, setScrolled] = useState(false);
  const [heroTheme, setHeroTheme] = useState("none"); // "dark" | "light" | "none"
  const [topBarItems, setTopBarItems] = useState(FALLBACK_TOP_BAR_ANNOUNCEMENTS);
  const [tickerOpen, setTickerOpen] = useState(true);
  const [tickerIdx, setTickerIdx] = useState(0);
  const [tickerPaused, setTickerPaused] = useState(false);
  const [tickerHovered, setTickerHovered] = useState(false);

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchOverlayOpen, setSearchOverlayOpen] = useState(false);
  const [overlayQuery, setOverlayQuery] = useState("");
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [brandMenuOpen, setBrandMenuOpen] = useState(false);
  const [cartPop, setCartPop] = useState(false);
  const [wishlistPop, setWishlistPop] = useState(false);

  const prevCartCountRef = useRef(cartCount);
  const prevWishlistCountRef = useRef(wishlistCount);
  const searchInputRef = useRef(null);

  // Sync hero overlay theme from Home page (zero mid-scroll unreadable state)
  useEffect(() => {
    const syncHeroTheme = () => {
      if (location.pathname !== ROUTES.HOME) {
        setHeroTheme("none");
        return;
      }
      const attr = document.documentElement.dataset.storeHero || "none";
      setHeroTheme(attr);
    };
    syncHeroTheme();
    const observer = new MutationObserver(syncHeroTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-store-hero"],
    });
    return () => observer.disconnect();
  }, [location.pathname]);

  // Fetch customizable top-bar announcements from DB (fallback gracefully if API unreachable)
  useEffect(() => {
    let activeController = null;
    const loadTopBars = async () => {
      if (activeController) activeController.abort();
      const controller = new AbortController();
      activeController = controller;
      try {
        const list = await announcementsApi.getActiveTopBars({
          signal: controller.signal,
        });
        if (!controller.signal.aborted && Array.isArray(list)) {
          setTopBarItems(list);
          setTickerIdx(0);
        }
      } catch {
        // Keep current/fallback announcements silently if aborted or backend not yet updated
      }
    };

    loadTopBars();
    const onUpdated = () => loadTopBars();
    window.addEventListener("announcements-updated", onUpdated);
    window.addEventListener("focus", onUpdated);
    return () => {
      window.removeEventListener("announcements-updated", onUpdated);
      window.removeEventListener("focus", onUpdated);
      if (activeController) activeController.abort();
    };
  }, []);

  const visibleTopBars = useMemo(() => {
    const isHome = location.pathname === ROUTES.HOME;
    return (topBarItems || []).filter((item) => {
      const scope = String(item?.displayScope || "ALL_STOREFRONT").toUpperCase();
      return scope === "ALL_STOREFRONT" || isHome;
    });
  }, [topBarItems, location.pathname]);

  const safeTickerIdx =
    visibleTopBars.length > 0 ? tickerIdx % visibleTopBars.length : 0;
  const activeTicker = visibleTopBars[safeTickerIdx] || null;
  const showTickerBar = tickerOpen && Boolean(activeTicker);

  // Rotate top announcement bar respecting item speed & pause/hover state
  useEffect(() => {
    if (!showTickerBar || tickerPaused || tickerHovered || visibleTopBars.length <= 1) {
      return undefined;
    }
    const delayMs = Math.max(
      2000,
      Math.min(15000, Number(activeTicker?.tickerSpeedMs) || 4500),
    );
    const timer = setTimeout(() => {
      setTickerIdx((prev) => (prev + 1) % visibleTopBars.length);
    }, delayMs);
    return () => clearTimeout(timer);
  }, [showTickerBar, tickerPaused, tickerHovered, visibleTopBars.length, safeTickerIdx, activeTicker?.tickerSpeedMs]);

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
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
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
    if (!searchOverlayOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = setTimeout(() => searchInputRef.current?.focus(), 60);
    const onKey = (e) => {
      if (e.key === "Escape") setSearchOverlayOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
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
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: location.pathname === ROUTES.HOME ? "smooth" : "auto",
    });
  };

  const featuredCategories = useMemo(
    () => categories.slice(0, 8),
    [categories],
  );

  const featuredBrands = useMemo(() => {
    if (brands.length > 0)
      return brands
        .map((b) => b.name)
        .filter(Boolean)
        .slice(0, 8);
    return Array.from(
      new Set(
        products.map((p) => p.brand).filter((b) => b && b !== "StyleStore"),
      ),
    ).slice(0, 8);
  }, [brands, products]);

  const megaMenuSpotlights = useMemo(
    () => products.filter((p) => p.status !== false && p.inStock).slice(0, 2),
    [products],
  );

  const searchPreviewProducts = useMemo(() => {
    const active = products.filter((p) => p.status !== false);
    const q = overlayQuery.trim();
    if (!q) return active.slice(0, 4);
    return active
      .filter((p) =>
        matchesVietnamese(q, p.name, p.category, p.brand, p.description),
      )
      .slice(0, 4);
  }, [products, overlayQuery]);

  const handleOverlaySearchSubmit = (e) => {
    e?.preventDefault?.();
    const clean = overlayQuery.trim();
    if (!clean) return;
    setSearchOverlayOpen(false);
    navigate(ROUTES.SHOP.SEARCH(clean));
  };

  const isOverlayDark =
    location.pathname === ROUTES.HOME &&
    heroTheme === "dark" &&
    !scrolled &&
    !megaMenuOpen &&
    !brandMenuOpen &&
    !searchOverlayOpen;

  const activeNavKey = useMemo(() => {
    const path = location.pathname;
    const params = new URLSearchParams(location.search);
    const sort = params.get("sort") || "";
    const hasBrand =
      params.getAll("brand").filter(Boolean).length > 0 ||
      path.startsWith("/brand/");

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

  const openMenuKey = megaMenuOpen
    ? "products"
    : brandMenuOpen
      ? "brands"
      : null;

  const getNavItemClass = (key, { accent = false, isButton = false } = {}) => {
    // Only show 1 active underline at a time: while a dropdown menu is open, highlight that menu trigger exclusively
    const isActive = openMenuKey ? openMenuKey === key : activeNavKey === key;
    const baseText = isOverlayDark
      ? isActive
        ? "text-white"
        : accent
          ? "text-[#FF5A6E] hover:text-white"
          : "text-white/85 hover:text-white"
      : isActive
        ? accent
          ? "text-accent"
          : "text-ink"
        : accent
          ? "text-accent hover:text-accent-hover"
          : "text-ink-secondary hover:text-ink";

    const barColor = isOverlayDark
      ? "after:bg-white"
      : accent
        ? "after:bg-accent"
        : "after:bg-ink";

    return [
      "relative inline-flex items-center gap-1 h-[64px] text-[13.5px] uppercase tracking-[0.08em] font-bold transition-colors duration-fast whitespace-nowrap",
      isButton ? "bg-transparent border-0 cursor-pointer p-0" : "",
      "after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:origin-center after:transition-transform after:duration-base",
      barColor,
      baseText,
      isActive
        ? "after:scale-x-100"
        : openMenuKey
          ? "after:scale-x-0"
          : "after:scale-x-0 hover:after:scale-x-100",
    ]
      .filter(Boolean)
      .join(" ");
  };

  const iconBtnClass = isOverlayDark
    ? "text-white hover:bg-white/15"
    : "text-ink hover:bg-surface-subtle";

  const handleStepTicker = (dir) => {
    if (visibleTopBars.length <= 1) return;
    setTickerIdx(
      (prev) => (prev + dir + visibleTopBars.length) % visibleTopBars.length,
    );
  };

  const tickerBg = activeTicker?.tickerBgColor || "#0A0A0A";
  const tickerText = activeTicker?.tickerTextColor || "#FFFFFF";
  const tickerAccent = activeTicker?.tickerAccentColor || "#FACC15";
  const tickerBadgeInk = getContrastText(tickerAccent);
  const tickerAnim = String(activeTicker?.tickerAnimation || "FADE").toUpperCase();
  const isTickerMarquee = tickerAnim === "MARQUEE";
  const tickerMessage = activeTicker?.title || activeTicker?.text || "";
  const tickerTarget = activeTicker?.ctaUrl || activeTicker?.to || "";
  const isExternalTickerUrl = /^https?:\/\//i.test(tickerTarget);
  const marqueeSeconds = Math.max(
    12,
    Math.min(30, Math.round(tickerMessage.length * 0.28 + 6)),
  );

  const renderTickerContent = ({ allowTruncate = true } = {}) => {
    const inner = (
      <span
        className={`inline-flex items-center gap-1.5 sm:gap-2 ${
          allowTruncate ? "max-w-full" : "whitespace-nowrap"
        }`}
      >
        {activeTicker?.badgeText && (
          <span
            className="px-1.5 py-[1px] rounded-[3px] text-[10px] font-extrabold uppercase tracking-[0.06em] leading-[1.35] shrink-0"
            style={{ backgroundColor: tickerAccent, color: tickerBadgeInk }}
          >
            {activeTicker.badgeText}
          </span>
        )}
        <span
          className={`text-[12px] sm:text-[13px] font-medium tracking-[0.015em] ${
            allowTruncate ? "truncate" : ""
          }`}
        >
          {tickerMessage}
        </span>
        {activeTicker?.ctaLabel && (
          <span
            className={`${
              allowTruncate ? "hidden sm:inline" : "inline"
            } text-[12px] font-bold underline underline-offset-2 shrink-0`}
            style={{ color: tickerAccent }}
          >
            {activeTicker.ctaLabel} →
          </span>
        )}
      </span>
    );

    if (!tickerTarget) {
      return inner;
    }
    if (isExternalTickerUrl) {
      return (
        <a
          href={tickerTarget}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center max-w-full no-underline text-inherit hover:opacity-85 transition-opacity"
        >
          {inner}
        </a>
      );
    }
    return (
      <Link
        to={tickerTarget}
        className="inline-flex items-center max-w-full no-underline text-inherit hover:opacity-85 transition-opacity"
      >
        {inner}
      </Link>
    );
  };

  return (
    <div
      className={
        location.pathname === ROUTES.HOME && heroTheme === "dark"
          ? "relative z-header"
          : "sticky top-0 z-header"
      }
    >
      {/* 1. Customizable Rotating / Marquee Announcement Strip */}
      {showTickerBar && (
        <div
          className="h-[34px] border-b border-black/15 relative z-20 transition-colors duration-300"
          style={{ backgroundColor: tickerBg, color: tickerText }}
          onMouseEnter={() => setTickerHovered(true)}
          onMouseLeave={() => setTickerHovered(false)}
        >
          <div className="w-full h-full px-2.5 sm:px-5 grid grid-cols-[1fr_auto] sm:grid-cols-[auto_1fr_auto] items-center gap-2">
            {/* Prev / Next arrows on tablet+ */}
            <div className="hidden sm:flex items-center gap-0.5 shrink-0 opacity-75">
              {visibleTopBars.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleStepTicker(-1)}
                    aria-label="Thông báo trước"
                    className="w-6 h-6 inline-flex items-center justify-center rounded-full text-current hover:bg-white/15 bg-transparent border-0 cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepTicker(1)}
                    aria-label="Thông báo tiếp theo"
                    className="w-6 h-6 inline-flex items-center justify-center rounded-full text-current hover:bg-white/15 bg-transparent border-0 cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </>
              ) : (
                <span className="w-12" aria-hidden="true" />
              )}
            </div>

            {/* Message area */}
            <div className="min-w-0 overflow-hidden flex items-center sm:justify-center">
              {isTickerMarquee ? (
                <div className="ss-ticker-marquee-viewport w-full overflow-hidden">
                  <div
                    className={`ss-ticker-marquee-track ${
                      tickerPaused ? "is-paused" : ""
                    }`}
                    style={{ "--ss-marquee-duration": `${marqueeSeconds}s` }}
                  >
                    <span className="pr-12 inline-flex items-center">
                      {renderTickerContent({ allowTruncate: false })}
                    </span>
                    <span
                      className="pr-12 inline-flex items-center"
                      aria-hidden="true"
                    >
                      {renderTickerContent({ allowTruncate: false })}
                    </span>
                  </div>
                </div>
              ) : (
                <div
                  key={`${activeTicker.id || safeTickerIdx}-${tickerAnim}`}
                  className={`min-w-0 max-w-full flex items-center ${
                    tickerAnim === "SLIDE"
                      ? "ss-ticker-slide"
                      : "ss-ticker-fade"
                  }`}
                >
                  {renderTickerContent({ allowTruncate: true })}
                </div>
              )}
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-0.5 sm:gap-1 justify-self-end shrink-0 opacity-85">
              {visibleTopBars.length > 1 && (
                <span className="hidden md:inline-block text-[10.5px] font-mono tabular-nums mr-1 opacity-75">
                  {safeTickerIdx + 1}/{visibleTopBars.length}
                </span>
              )}
              <button
                type="button"
                onClick={() => setTickerPaused((p) => !p)}
                aria-label={
                  tickerPaused ? "Tiếp tục thông báo" : "Tạm dừng thông báo"
                }
                className="w-6 h-6 inline-flex items-center justify-center rounded-full text-current hover:bg-white/15 bg-transparent border-0 cursor-pointer transition-colors"
              >
                {tickerPaused ? (
                  <Play className="w-3 h-3" aria-hidden="true" />
                ) : (
                  <Pause className="w-3 h-3" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setTickerOpen(false)}
                aria-label="Đóng thanh thông báo"
                className="w-6 h-6 inline-flex items-center justify-center rounded-full text-current hover:bg-white/15 bg-transparent border-0 cursor-pointer transition-colors"
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Balanced 3-Zone Header (Transparent over dark Hero → Crisp Solid White without hiding ticker or jumping) */}
      <header
        className={`w-full transition-[background-color,border-color,color] duration-200 ${
          location.pathname === ROUTES.HOME && heroTheme === "dark"
            ? scrolled
              ? "fixed top-0 inset-x-0 z-header bg-white border-b border-[#E5E5E5] text-[#0A0A0A]"
              : megaMenuOpen || brandMenuOpen || searchOverlayOpen
                ? `absolute ${showTickerBar ? "top-[34px]" : "top-0"} inset-x-0 z-header bg-white border-b border-[#E5E5E5] text-[#0A0A0A]`
                : `absolute ${showTickerBar ? "top-[34px]" : "top-0"} inset-x-0 z-header bg-gradient-to-b from-black/55 via-black/25 to-transparent text-white border-b border-transparent`
            : scrolled
              ? "relative bg-white border-b border-[#E5E5E5] text-[#0A0A0A]"
              : "relative bg-white border-b border-[#EFEFEF] text-[#0A0A0A]"
        }`}
      >
        <div className="ss-container !px-2.5 sm:!px-6 h-[56px] lg:h-[64px] grid grid-cols-[auto_1fr_auto] lg:grid-cols-[1fr_auto_1fr] items-center gap-1 sm:gap-4 lg:gap-6">
          {/* NAV ZONE (Mobile Hamburger + Search on left / Desktop Nav strictly dead-center) */}
          <div className="flex items-center lg:justify-center gap-1 lg:gap-6 min-w-0 lg:order-2">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Mở menu điều hướng"
              aria-expanded={mobileNavOpen}
              className={`lg:hidden inline-flex items-center justify-center w-9 h-9 -ml-1 rounded-full bg-transparent border-0 shrink-0 cursor-pointer transition-colors ${iconBtnClass}`}
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOverlayOpen((v) => !v)}
              aria-label={
                searchOverlayOpen ? "Đóng tìm kiếm" : "Mở tìm kiếm sản phẩm"
              }
              className={`lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-transparent border-0 shrink-0 cursor-pointer transition-colors ${iconBtnClass}`}
            >
              {searchOverlayOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Search className="w-5 h-5" aria-hidden="true" />
              )}
            </button>

            <nav
              aria-label="Điều hướng chính"
              className="hidden lg:flex items-center gap-5 xl:gap-6"
            >
              {/* Mega Menu Trigger */}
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

                {megaMenuOpen && (
                  <div className="ss-dropdown-enter absolute left-0 right-0 top-full z-dropdown bg-white text-ink border-b border-[#E5E5E5] shadow-[0_24px_48px_-20px_rgba(0,0,0,0.16)]">
                    <div className="ss-container py-8">
                      <div className="grid grid-cols-12 gap-8">
                        <div className="col-span-8 grid grid-cols-3 gap-8">
                          <div>
                            <p className="text-[12.5px] font-bold uppercase tracking-[0.12em] text-ink pb-2.5 mb-3 border-b border-[#EFEFEF]">
                              Danh mục
                            </p>
                            <ul className="flex flex-col gap-1.5 m-0 p-0 list-none">
                              <li>
                                <Link
                                  to="/products"
                                  onClick={() => setMegaMenuOpen(false)}
                                  className="inline-flex items-center gap-1.5 py-1 text-sm font-bold text-ink hover:text-accent transition-colors"
                                >
                                  Tất cả sản phẩm
                                  <ArrowRight
                                    className="w-3.5 h-3.5"
                                    aria-hidden="true"
                                  />
                                </Link>
                              </li>
                              {featuredCategories.map((cat) => (
                                <li key={cat.id}>
                                  <Link
                                    to={`/products?category=${encodeURIComponent(cat.name)}`}
                                    onClick={() => setMegaMenuOpen(false)}
                                    className="block py-1 text-sm text-ink-secondary hover:text-ink transition-colors"
                                  >
                                    {cat.name}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div>
                            <p className="text-[12.5px] font-bold uppercase tracking-[0.12em] text-ink pb-2.5 mb-3 border-b border-[#EFEFEF]">
                              Thương hiệu
                            </p>
                            <ul className="flex flex-col gap-1.5 m-0 p-0 list-none">
                              {featuredBrands.map((brandName) => (
                                <li key={brandName}>
                                  <Link
                                    to={`/products?brand=${encodeURIComponent(brandName)}`}
                                    onClick={() => setMegaMenuOpen(false)}
                                    className="block py-1 text-sm text-ink-secondary hover:text-ink transition-colors"
                                  >
                                    {brandName}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div>
                            <p className="text-[12.5px] font-bold uppercase tracking-[0.12em] text-ink pb-2.5 mb-3 border-b border-[#EFEFEF]">
                              Ngân sách & Lọc nhanh
                            </p>
                            <ul className="flex flex-col gap-1.5 m-0 p-0 list-none">
                              {PRICE_QUICK_LINKS.map((item) => (
                                <li key={item.to}>
                                  <Link
                                    to={item.to}
                                    onClick={() => setMegaMenuOpen(false)}
                                    className="block py-1 text-sm text-ink-secondary hover:text-ink transition-colors"
                                  >
                                    {item.label}
                                  </Link>
                                </li>
                              ))}
                              <li className="pt-2">
                                <Link
                                  to="/products?inStock=1"
                                  onClick={() => setMegaMenuOpen(false)}
                                  className="inline-flex items-center px-2.5 py-1 bg-[#F5F5F5] text-ink text-xs font-semibold rounded-[2px] border border-[#E5E5E5] hover:bg-ink hover:text-white transition-colors"
                                >
                                  Chỉ xem hàng sẵn kho
                                </Link>
                              </li>
                            </ul>
                          </div>
                        </div>

                        <div className="col-span-4 grid grid-cols-2 gap-4">
                          {megaMenuSpotlights.map((item) => (
                            <Link
                              key={item.id}
                              to={ROUTES.SHOP.DETAILS(item.id)}
                              onClick={() => setMegaMenuOpen(false)}
                              className="group flex flex-col gap-2"
                            >
                              <div className="aspect-[4/5] w-full bg-[#F4F2EE] overflow-hidden">
                                <ProductImage
                                  src={item.thumbnail}
                                  alt={item.name}
                                  className="w-full h-full object-cover object-top group-hover:scale-[1.04] transition-transform duration-slow"
                                />
                              </div>
                              <div>
                                <p className="text-xs font-semibold text-ink line-clamp-1 group-hover:text-[#525252] transition-colors">
                                  {item.name}
                                </p>
                                <p className="text-xs font-mono font-bold text-ink-secondary mt-0.5 tabular-nums">
                                  {formatVND(getDiscountedPrice(item))}
                                </p>
                              </div>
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
                Hàng Mới
              </Link>

              <Link
                to="/products?sort=bestseller"
                className={getNavItemClass("bestseller")}
              >
                Bán Chạy
              </Link>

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
                  <div className="ss-dropdown-enter absolute left-0 top-full pt-0 z-dropdown">
                    <div className="w-56 bg-white text-ink border-x border-b border-[#E5E5E5] shadow-[0_18px_36px_-16px_rgba(0,0,0,0.16)] py-1.5">
                      <ul className="flex flex-col m-0 p-0 list-none">
                        {featuredBrands.map((brandName) => (
                          <li key={brandName}>
                            <Link
                              to={`/products?brand=${encodeURIComponent(brandName)}`}
                              onClick={() => setBrandMenuOpen(false)}
                              className="flex items-center justify-between px-4 py-2 text-sm font-medium text-ink hover:bg-[#F5F5F5] transition-colors"
                            >
                              <span>{brandName}</span>
                              <ChevronRight
                                className="w-3.5 h-3.5 text-ink-muted"
                                aria-hidden="true"
                              />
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
                Outlet
              </Link>
            </nav>
          </div>

          {/* BRAND LOGO (Left-aligned on Desktop, Centered on Mobile) */}
          <div className="flex items-center justify-center lg:justify-self-start lg:order-1 shrink-0">
            <Link
              to={ROUTES.HOME}
              onClick={handleBrandLogoClick}
              aria-label="StyleStore - Về trang chủ"
              className="inline-flex items-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current rounded-[2px]"
            >
              <BrandLogo
                size="md"
                variant={isOverlayDark ? "dark" : "light"}
                monochrome
                compactMobile
              />
            </Link>
          </div>

          {/* RIGHT ZONE: Search Pill (Desktop Solid) + Wishlist + Account + Bag */}
          <div className="flex items-center justify-end lg:justify-self-end gap-0.5 sm:gap-1.5 min-w-0 lg:order-3 shrink-0">
            {/* Desktop Inline Search Pill (Gymshark collection/scrolled feel) */}
            {!isOverlayDark && !scrolled && (
              <button
                type="button"
                onClick={() => setSearchOverlayOpen(true)}
                aria-label="Tìm kiếm sản phẩm"
                className="hidden xl:inline-flex items-center gap-2 h-9 px-3.5 mr-1 w-48 rounded-[2px] bg-[#F5F5F5] hover:bg-[#ECECEC] text-ink-muted text-xs border border-transparent hover:border-[#D4D4D4] transition-colors cursor-pointer"
              >
                <Search
                  className="w-3.5 h-3.5 shrink-0 text-ink"
                  aria-hidden="true"
                />
                <span className="truncate">Bạn đang tìm gì?</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSearchOverlayOpen((v) => !v)}
              aria-label={
                searchOverlayOpen ? "Đóng tìm kiếm" : "Mở tìm kiếm sản phẩm"
              }
              className={`${
                !isOverlayDark && !scrolled
                  ? "hidden lg:inline-flex xl:hidden"
                  : "hidden lg:inline-flex"
              } items-center justify-center w-10 h-10 rounded-full bg-transparent border-0 transition-colors cursor-pointer ${iconBtnClass}`}
            >
              {searchOverlayOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Search className="w-5 h-5" aria-hidden="true" />
              )}
            </button>

            <Link
              to={ROUTES.USER.WISHLIST}
              aria-label={`Danh sách yêu thích (${wishlistCount} sản phẩm)`}
              className={`hidden sm:inline-flex relative items-center justify-center w-10 h-10 rounded-full transition-colors ${iconBtnClass}`}
            >
              <Heart className="w-5 h-5 stroke-[1.75]" aria-hidden="true" />
              {wishlistCount > 0 && (
                <span
                  aria-hidden="true"
                  className={`absolute top-1 right-1 min-w-[16px] h-[16px] px-1 rounded-full text-[11px] font-mono font-bold inline-flex items-center justify-center tabular-nums ${
                    isOverlayDark
                      ? "bg-white text-[#0A0A0A]"
                      : "bg-[#0A0A0A] text-white"
                  } ${wishlistPop ? "ss-pop-badge" : ""}`}
                >
                  {wishlistCount > 99 ? "99+" : wishlistCount}
                </span>
              )}
            </Link>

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
                    className={`inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-transparent border-0 transition-colors cursor-pointer ${iconBtnClass}`}
                  >
                    <Avatar
                      src={user?.image}
                      name={user?.fullname || user?.id || "U"}
                      size="xs"
                      className={
                        isOverlayDark
                          ? "bg-white text-[#0A0A0A] border border-white/40"
                          : "bg-[#0A0A0A] text-white border-0"
                      }
                    />
                  </button>
                )}
              >
                {({ close }) => (
                  <div className="py-1 text-ink">
                    <div className="px-4 py-3 border-b border-[#EFEFEF] flex items-center gap-3">
                      <Avatar
                        src={user?.image}
                        name={user?.fullname || user?.id || "U"}
                        size="sm"
                        className="bg-[#0A0A0A] text-white border-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-ink truncate">
                          {user?.fullname || user?.id}
                        </p>
                        <p className="text-xs text-ink-muted truncate mt-0.5">
                          {user?.email}
                        </p>
                      </div>
                    </div>
                    <div className="p-1.5 flex flex-col gap-0.5">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          close();
                          if (location.pathname === ROUTES.USER.CART) return;
                          setCartDrawerOpen(true);
                        }}
                        className={`w-full flex items-center justify-between gap-2.5 px-3 min-h-[40px] rounded-[2px] text-[13.5px] font-medium bg-transparent border-0 text-left transition-colors cursor-pointer ${
                          location.pathname === ROUTES.USER.CART
                            ? "bg-[#F5F5F5] text-[#0A0A0A] font-semibold"
                            : "text-[#0A0A0A] hover:bg-[#F5F5F5]"
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5 min-w-0">
                          <ShoppingBag
                            className="w-4 h-4 text-[#525252] shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">Giỏ hàng của tôi</span>
                        </span>
                        <span
                          className={`px-1.5 py-0.5 text-[11px] font-mono font-bold tabular-nums rounded-[2px] shrink-0 ${
                            cartCount > 0
                              ? "bg-[#0A0A0A] text-white"
                              : "bg-[#F5F5F5] border border-[#E5E5E5] text-[#71717A]"
                          }`}
                        >
                          {cartCount > 99 ? "99+" : cartCount} SP
                        </span>
                      </button>
                      <Link
                        to={ROUTES.USER.WISHLIST}
                        onClick={close}
                        role="menuitem"
                        className={`flex items-center justify-between gap-2.5 px-3 min-h-[40px] rounded-[2px] text-[13.5px] transition-colors ${
                          location.pathname === ROUTES.USER.WISHLIST
                            ? "bg-[#F5F5F5] text-[#0A0A0A] font-semibold"
                            : "text-[#0A0A0A] font-medium hover:bg-[#F5F5F5]"
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5 min-w-0">
                          <Heart
                            className="w-4 h-4 text-[#525252] shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">Sản phẩm yêu thích</span>
                        </span>
                        {wishlistCount > 0 && (
                          <span className="px-1.5 py-0.5 text-[11px] font-mono font-bold tabular-nums rounded-[2px] bg-[#C8102E] text-white shrink-0">
                            {wishlistCount > 99 ? "99+" : wishlistCount}
                          </span>
                        )}
                      </Link>
                      <Link
                        to={ROUTES.USER.PROFILE}
                        onClick={close}
                        role="menuitem"
                        className={`flex items-center gap-2.5 px-3 min-h-[40px] rounded-[2px] text-[13.5px] transition-colors ${
                          location.pathname === ROUTES.USER.PROFILE
                            ? "bg-[#F5F5F5] text-[#0A0A0A] font-semibold"
                            : "text-[#0A0A0A] font-medium hover:bg-[#F5F5F5]"
                        }`}
                      >
                        <UserCircle
                          className="w-4 h-4 text-[#525252] shrink-0"
                          aria-hidden="true"
                        />
                        <span className="truncate">Hồ sơ & Sổ địa chỉ</span>
                      </Link>
                      <Link
                        to={ROUTES.USER.ORDERS}
                        onClick={close}
                        role="menuitem"
                        className={`flex items-center gap-2.5 px-3 min-h-[40px] rounded-[2px] text-[13.5px] transition-colors ${
                          location.pathname === ROUTES.USER.ORDERS
                            ? "bg-[#F5F5F5] text-[#0A0A0A] font-semibold"
                            : "text-[#0A0A0A] font-medium hover:bg-[#F5F5F5]"
                        }`}
                      >
                        <Package
                          className="w-4 h-4 text-[#525252] shrink-0"
                          aria-hidden="true"
                        />
                        <span className="truncate">Theo dõi đơn hàng</span>
                      </Link>
                      <Link
                        to={ROUTES.USER.ORDERHISTORY}
                        onClick={close}
                        role="menuitem"
                        className={`flex items-center gap-2.5 px-3 min-h-[40px] rounded-[2px] text-[13.5px] transition-colors ${
                          location.pathname === ROUTES.USER.ORDERHISTORY
                            ? "bg-[#F5F5F5] text-[#0A0A0A] font-semibold"
                            : "text-[#0A0A0A] font-medium hover:bg-[#F5F5F5]"
                        }`}
                      >
                        <History
                          className="w-4 h-4 text-[#525252] shrink-0"
                          aria-hidden="true"
                        />
                        <span className="truncate">Lịch sử mua hàng</span>
                      </Link>
                      {canAccessAdmin && (
                        <Link
                          to={ADMIN_ROUTES.PORTAL}
                          onClick={close}
                          role="menuitem"
                          className="flex items-center gap-2.5 px-3 min-h-[40px] mt-1 rounded-[2px] text-[13.5px] font-semibold text-[#C8102E] bg-[#FDF2F4]/60 hover:bg-[#FDF2F4] transition-colors"
                        >
                          <ShieldCheck
                            className="w-4 h-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">Trang quản trị Admin</span>
                        </Link>
                      )}
                    </div>
                    <div className="pt-1 mt-1 border-t border-[#EFEFEF]">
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
                className={`inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full transition-colors ${iconBtnClass}`}
              >
                <User className="w-5 h-5 stroke-[1.75]" aria-hidden="true" />
              </Link>
            )}

            {/* Bag Trigger — always visible on every viewport */}
            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label={`Giỏ hàng (${cartCount} sản phẩm)`}
              className={`relative inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full active:scale-95 bg-transparent border-0 transition-all cursor-pointer shrink-0 ${iconBtnClass}`}
            >
              <ShoppingBag
                className={`w-5 h-5 stroke-[1.75] ${cartPop ? "ss-pop-badge" : ""}`}
                aria-hidden="true"
              />
              <span
                aria-hidden="true"
                className={`absolute top-0.5 right-0 sm:top-1 sm:right-1 min-w-[17px] h-[17px] px-1 rounded-full text-[11px] font-mono font-bold inline-flex items-center justify-center tabular-nums transition-colors ${
                  cartCount > 0
                    ? "bg-accent text-white"
                    : isOverlayDark
                      ? "bg-white/25 text-white"
                      : "bg-[#EAEAEA] text-ink"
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

        {/* 3. Full-Width Gymshark-Style Top Search Drawer (anchored flush below header) */}
        {searchOverlayOpen && (
          <>
            <div
              className="absolute left-0 right-0 top-full h-[100dvh] z-dropdown bg-black/45 backdrop-blur-[2px]"
              onClick={() => setSearchOverlayOpen(false)}
              aria-hidden="true"
            />
            <div className="ss-dropdown-enter absolute left-0 right-0 top-full z-dropdown bg-white text-[#0A0A0A] border-t border-b border-[#E5E5E5] shadow-[0_24px_56px_-18px_rgba(0,0,0,0.22)] max-h-[calc(100dvh-98px)] overflow-y-auto overscroll-contain ss-scrollbar">
              <div className="ss-container py-5 sm:py-7">
                <form
                  onSubmit={handleOverlaySearchSubmit}
                  className="max-w-2xl mx-auto"
                >
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 min-w-0 flex items-center">
                      <Search
                        className="w-4 h-4 text-[#0A0A0A] absolute left-3.5 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        ref={searchInputRef}
                        type="search"
                        value={overlayQuery}
                        onChange={(e) => setOverlayQuery(e.target.value)}
                        placeholder="Bạn đang tìm gì? (VD: giày nike, áo tập, vớ cổ cao...)"
                        aria-label="Tìm kiếm sản phẩm"
                        className="w-full h-12 pl-10 pr-10 rounded-[2px] bg-[#F5F5F5] border border-[#E5E5E5] text-[16px] sm:text-sm text-[#0A0A0A] placeholder:text-[#71717A] focus:bg-white focus:border-[#0A0A0A] focus:outline-none transition-colors"
                      />
                      {overlayQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setOverlayQuery("");
                            searchInputRef.current?.focus();
                          }}
                          aria-label="Xóa từ khóa"
                          className="absolute right-2.5 w-7 h-7 inline-flex items-center justify-center rounded-[2px] text-[#71717A] hover:text-[#0A0A0A] bg-transparent border-0 cursor-pointer"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    <button
                      type="submit"
                      className="h-12 px-4 sm:px-5 rounded-[2px] bg-[#0A0A0A] text-white text-[12px] font-bold uppercase tracking-[0.08em] hover:bg-[#262626] border border-[#0A0A0A] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      Tìm
                    </button>
                    <button
                      type="button"
                      onClick={() => setSearchOverlayOpen(false)}
                      aria-label="Đóng tìm kiếm"
                      className="h-12 px-3 rounded-[2px] bg-white text-[#525252] text-[12px] font-bold uppercase tracking-[0.06em] border border-[#D4D4D4] hover:border-[#0A0A0A] hover:text-[#0A0A0A] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      Đóng
                    </button>
                  </div>
                  <p className="hidden sm:block text-[11.5px] text-[#71717A] mt-2 text-center m-0">
                    Nhấn{" "}
                    <kbd className="px-1.5 py-0.5 rounded-[2px] border border-[#E5E5E5] bg-[#FAFAFA] font-mono text-[10.5px] text-[#0A0A0A]">
                      Enter
                    </kbd>{" "}
                    để tìm kiếm ·{" "}
                    <kbd className="px-1.5 py-0.5 rounded-[2px] border border-[#E5E5E5] bg-[#FAFAFA] font-mono text-[10.5px] text-[#0A0A0A]">
                      Esc
                    </kbd>{" "}
                    để đóng
                  </p>
                </form>

                <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
                  <div className="lg:col-span-3">
                    <p className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.12em] text-[#0A0A0A] mb-3 m-0">
                      <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                      Xu hướng tìm kiếm
                    </p>
                    <ul className="flex flex-wrap lg:flex-col gap-1.5 m-0 p-0 list-none">
                      {TRENDING_SEARCHES.map((term) => (
                        <li key={term}>
                          <button
                            type="button"
                            onClick={() => {
                              setSearchOverlayOpen(false);
                              navigate(ROUTES.SHOP.SEARCH(term));
                            }}
                            className="inline-flex lg:w-full items-center justify-between gap-2 px-3 py-2 lg:px-2.5 lg:py-2 rounded-[2px] bg-[#F5F5F5] lg:bg-transparent border border-[#E5E5E5] lg:border-transparent hover:bg-[#0A0A0A] hover:border-[#0A0A0A] hover:text-white text-left text-[13px] font-medium text-[#0A0A0A] transition-colors cursor-pointer"
                          >
                            <span>{term}</span>
                            <ArrowRight
                              className="hidden lg:inline-block w-3.5 h-3.5 opacity-40"
                              aria-hidden="true"
                            />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="lg:col-span-9">
                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#EFEFEF]">
                      <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#0A0A0A] m-0">
                        {overlayQuery.trim()
                          ? `Kết quả nhanh cho "${overlayQuery.trim()}"`
                          : "Sản phẩm nổi bật"}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchOverlayOpen(false);
                          navigate(
                            overlayQuery.trim()
                              ? ROUTES.SHOP.SEARCH(overlayQuery.trim())
                              : "/products",
                          );
                        }}
                        className="inline-flex items-center gap-1 text-[12px] font-bold uppercase tracking-[0.06em] text-[#0A0A0A] hover:text-[#C8102E] transition-colors bg-transparent border-0 p-0 cursor-pointer"
                      >
                        <span>Xem tất cả</span>
                        <ArrowRight
                          className="w-3.5 h-3.5"
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    {searchPreviewProducts.length === 0 ? (
                      <div className="py-8 text-center bg-[#FAFAFA] border border-[#E5E5E5]">
                        <p className="text-sm text-[#525252] m-0">
                          Không tìm thấy sản phẩm khớp với “
                          <strong className="text-[#0A0A0A]">
                            {overlayQuery.trim()}
                          </strong>
                          ”.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                        {searchPreviewProducts.map((p) => (
                          <Link
                            key={p.id}
                            to={ROUTES.SHOP.DETAILS(p.id)}
                            onClick={() => setSearchOverlayOpen(false)}
                            className="group flex flex-col gap-1.5"
                          >
                            <div className="aspect-[4/5] w-full bg-[#F5F5F5] border border-transparent group-hover:border-[#0A0A0A]/25 overflow-hidden transition-colors">
                              <ProductImage
                                src={p.thumbnail || p.images?.[0]}
                                alt={p.name}
                                className="w-full h-full object-cover object-top group-hover:scale-[1.04] transition-transform duration-slow"
                              />
                            </div>
                            <p className="text-[11px] font-mono uppercase tracking-[0.05em] text-[#71717A] truncate m-0 mt-0.5">
                              {p.brand || "StyleStore"}
                            </p>
                            <p className="text-[13px] font-semibold text-[#0A0A0A] line-clamp-1 group-hover:text-[#C8102E] transition-colors m-0">
                              {p.name}
                            </p>
                            <p className="text-[13px] font-mono font-bold text-[#0A0A0A] m-0 tabular-nums">
                              {formatVND(getDiscountedPrice(p))}
                            </p>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </header>

      {/* Mobile Navigation Drawer */}
      <Drawer
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        placement="left"
        title="STYLESTORE"
        subtitle="Thời trang & Trang bị thể thao chính hãng"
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
                  navigate(ROUTES.AUTH.LOGIN, {
                    state: { activeTab: "register" },
                  });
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

          <nav
            aria-label="Menu di động"
            className="flex flex-col divide-y divide-[#EFEFEF]"
          >
            {[
              { label: "Trang chủ", to: ROUTES.HOME },
              { label: "Tất cả sản phẩm", to: "/products" },
              { label: "Hàng mới về", to: "/products?sort=newest" },
              { label: "Bán chạy nhất", to: "/products?sort=bestseller" },
              {
                label: "OUTLET · Ưu đãi",
                to: "/products?sort=price-asc",
                accent: true,
              },
              {
                label: "Giỏ hàng",
                to: ROUTES.USER.CART,
                badge: cartCount,
                alwaysShowBadge: true,
                highlightBadge: true,
              },
              {
                label: "Danh sách yêu thích",
                to: ROUTES.USER.WISHLIST,
                badge: wishlistCount,
              },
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
                className={`flex items-center justify-between min-h-[48px] px-1 text-sm font-bold uppercase tracking-[0.04em] transition-colors ${
                  item.accent ? "text-accent" : "text-ink hover:text-accent"
                }`}
              >
                <span>{item.label}</span>
                <span className="flex items-center gap-1.5">
                  {(item.badge > 0 || item.alwaysShowBadge) && (
                    <span
                      className={`px-2 py-0.5 text-[12.5px] font-mono font-bold rounded-[2px] tabular-nums ${
                        item.highlightBadge && item.badge > 0
                          ? "bg-accent text-white"
                          : "bg-[#F5F5F5] text-ink-secondary"
                      }`}
                    >
                      {item.badge > 99 ? "99+" : item.badge}
                      {item.alwaysShowBadge ? " SP" : ""}
                    </span>
                  )}
                  <ChevronRight
                    className="w-4 h-4 text-ink-muted"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            ))}

            {canAccessAdmin && (
              <Link
                to={ADMIN_ROUTES.PORTAL}
                onClick={() => setMobileNavOpen(false)}
                className="flex items-center justify-between min-h-[48px] px-1 text-sm font-bold uppercase tracking-[0.04em] text-accent"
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
              <p className="text-[12.5px] font-bold uppercase tracking-[0.12em] text-ink-muted mb-2.5">
                Danh mục nổi bật
              </p>
              <div className="flex flex-wrap gap-1.5">
                {featuredCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/products?category=${encodeURIComponent(cat.name)}`}
                    onClick={() => setMobileNavOpen(false)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-[2px] border border-[#E5E5E5] bg-[#F5F5F5] text-ink hover:border-[#0A0A0A] transition-colors"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="p-3 bg-[#F5F5F5] border border-[#E5E5E5] flex items-start gap-2.5 text-xs text-ink-secondary">
            <MapPin
              className="w-4 h-4 text-ink shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>128 Nguyễn Huệ, Phường Sài Gòn, TP. Hồ Chí Minh</span>
          </div>
        </div>
      </Drawer>
    </div>
  );
};

export default Header;
