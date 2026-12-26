import React, { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import {
  SlidersHorizontal,
  LayoutGrid,
  List,
  X,
  Search as SearchIcon,
} from "lucide-react";
import {
  useShop,
  getDiscountedPrice,
  formatVND,
  compareByStockFirst,
} from "context/ShopContext";
import { ROUTES } from "constants/routeConstants";
import { matchesVietnamese } from "utils/vietnameseSearch";
import {
  Breadcrumb,
  ProductCard,
  ProductGridSkeleton,
  FilterPanel,
  Drawer,
  Pagination,
  EmptyState,
  ErrorState,
  Button,
} from "components/ui";
import QuickView from "components/User/Products/QuickView";

const PAGE_SIZE = 12;
const SCROLL_KEY = "stylestore_products_scroll_y";

const ALPHA_SIZE_ORDER = {
  XS: 1,
  S: 2,
  M: 3,
  MEDIUM: 3,
  L: 4,
  XL: 5,
  XXL: 6,
  "2XL": 6,
  "3XL": 7,
  "4XL": 8,
};

const extractBaseSize = (raw) => {
  const base = String(raw || "").split(/\s*·\s*/)[0].trim();
  return base.toUpperCase() === "MEDIUM" ? "M" : base;
};

const getSizeSortRank = (size) => {
  const upper = size.toUpperCase();
  if (ALPHA_SIZE_ORDER[upper] != null) return [0, ALPHA_SIZE_ORDER[upper], upper];
  if (/^\d+(\.\d+)?$/.test(size)) return [1, Number(size), upper];
  const usMatch = upper.match(/^US\s*(\d+(?:\.\d+)?)/);
  if (usMatch) return [2, Number(usMatch[1]), upper];
  const ukMatch = upper.match(/^UK\s*(\d+(?:\.\d+)?)/);
  if (ukMatch) return [3, Number(ukMatch[1]), upper];
  if (upper === "FREESIZE" || upper === "ONE SIZE") return [5, 0, upper];
  return [4, 0, upper];
};

const compareSizes = (a, b) => {
  const ra = getSizeSortRank(a);
  const rb = getSizeSortRank(b);
  if (ra[0] !== rb[0]) return ra[0] - rb[0];
  if (ra[1] !== rb[1]) return ra[1] - rb[1];
  return ra[2].localeCompare(rb[2], "vi");
};

const Products = () => {
  const { categorySlug, brandSlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { products, catalogLoading, catalogError, refreshCatalog } = useShop();

  const [viewMode, setViewMode] = useState("grid");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  // Restore scroll position when navigating back from product details
  useEffect(() => {
    const savedY = sessionStorage.getItem(SCROLL_KEY);
    if (savedY) {
      const y = Number(savedY);
      if (Number.isFinite(y) && y > 0) {
        requestAnimationFrame(() => window.scrollTo(0, y));
      }
      sessionStorage.removeItem(SCROLL_KEY);
    }
    return () => {
      sessionStorage.setItem(SCROLL_KEY, String(window.scrollY));
    };
  }, []);

  // Derive active filter state directly from URL query params & route slugs
  const queryText = (searchParams.get("q") || searchParams.get("query") || "").trim();
  const deferredQueryText = useDeferredValue(queryText);
  const selectedCategories = useMemo(() => {
    const fromParam = searchParams.getAll("category").filter(Boolean);
    if (fromParam.length > 0) return fromParam;
    if (categorySlug) return [decodeURIComponent(categorySlug)];
    return [];
  }, [searchParams, categorySlug]);

  const selectedBrands = useMemo(() => {
    const fromParam = searchParams.getAll("brand").filter(Boolean);
    if (fromParam.length > 0) return fromParam;
    if (brandSlug) return [decodeURIComponent(brandSlug)];
    return [];
  }, [searchParams, brandSlug]);

  const selectedSizes = useMemo(
    () => searchParams.getAll("size").filter(Boolean),
    [searchParams]
  );

  const sortOption = searchParams.get("sort") || "default";
  const onlyInStock = searchParams.get("inStock") === "1";
  const currentPage = Math.max(1, Number(searchParams.get("page")) || 1);

  const activeProducts = useMemo(
    () => products.filter((p) => p.status !== false),
    [products]
  );

  const maxPriceLimit = useMemo(() => {
    if (activeProducts.length === 0) return 10000000;
    const highest = Math.max(...activeProducts.map((p) => Number(p.price) || 0));
    return Math.max(1000000, Math.ceil(highest / 500000) * 500000);
  }, [activeProducts]);

  const minPrice = Math.max(0, Number(searchParams.get("minPrice")) || 0);
  const maxPrice = Number(searchParams.get("maxPrice")) || maxPriceLimit;

  // Compute filter facets from live catalog (sorted by count descending)
  const categoryFacets = useMemo(() => {
    const map = {};
    activeProducts.forEach((p) => {
      if (p.category) map[p.category] = (map[p.category] || 0) + 1;
    });
    return Object.entries(map)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "vi"));
  }, [activeProducts]);

  const brandFacets = useMemo(() => {
    const map = {};
    activeProducts.forEach((p) => {
      if (p.brand) map[p.brand] = (map[p.brand] || 0) + 1;
    });
    return Object.entries(map)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "vi"));
  }, [activeProducts]);

  const sizeFacets = useMemo(() => {
    const scope = activeProducts.filter((p) => {
      const catOk =
        selectedCategories.length === 0 ||
        selectedCategories.some((cat) => matchesVietnamese(cat, p.category));
      const brandOk =
        selectedBrands.length === 0 ||
        selectedBrands.some(
          (b) => (p.brand || "").toLowerCase() === b.toLowerCase()
        );
      return catOk && brandOk;
    });
    const set = new Set();
    scope.forEach((p) =>
      (p.sizes || []).forEach((s) => {
        const base = extractBaseSize(s);
        if (base) set.add(base);
      })
    );
    return Array.from(set).sort(compareSizes);
  }, [activeProducts, selectedCategories, selectedBrands]);

  // URL update helper
  const updateParams = (mutator) => {
    const next = new URLSearchParams(searchParams);
    mutator(next);
    next.delete("page");
    setSearchParams(next, { replace: false });
  };

  const toggleMultiParam = (key, value) => {
    updateParams((next) => {
      const existing = next.getAll(key);
      next.delete(key);
      const updated = existing.includes(value)
        ? existing.filter((v) => v !== value)
        : [...existing, value];
      updated.forEach((v) => next.append(key, v));
    });
  };

  const setPriceRange = ([min, max]) => {
    updateParams((next) => {
      if (min > 0) next.set("minPrice", String(min));
      else next.delete("minPrice");
      if (max < maxPriceLimit) next.set("maxPrice", String(max));
      else next.delete("maxPrice");
    });
  };

  const handleSortChange = (value) => {
    updateParams((next) => {
      if (value && value !== "default") next.set("sort", value);
      else next.delete("sort");
    });
  };

  const handleToggleInStock = (checked) => {
    updateParams((next) => {
      if (checked) next.set("inStock", "1");
      else next.delete("inStock");
    });
  };

  const clearQuery = () => {
    updateParams((next) => {
      next.delete("q");
      next.delete("query");
    });
  };

  const resetAllFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: false });
  };

  const handlePageChange = (page) => {
    const next = new URLSearchParams(searchParams);
    if (page > 1) next.set("page", String(page));
    else next.delete("page");
    setSearchParams(next, { replace: false });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Filtered & sorted list
  const filteredProducts = useMemo(() => {
    let list = [...activeProducts];

    if (deferredQueryText) {
      list = list.filter((p) =>
        matchesVietnamese(deferredQueryText, p.name, p.description, p.category, p.brand)
      );
    }

    if (selectedCategories.length > 0) {
      list = list.filter((p) =>
        selectedCategories.some((cat) => matchesVietnamese(cat, p.category))
      );
    }

    if (selectedBrands.length > 0) {
      list = list.filter((p) =>
        selectedBrands.some(
          (b) => (p.brand || "").toLowerCase() === b.toLowerCase()
        )
      );
    }

    if (selectedSizes.length > 0) {
      list = list.filter((p) =>
        (p.sizes || []).some(
          (s) =>
            selectedSizes.includes(s) ||
            selectedSizes.includes(extractBaseSize(s))
        )
      );
    }

    list = list.filter((p) => {
      const effective = getDiscountedPrice(p);
      return effective >= minPrice && effective <= maxPrice;
    });

    if (onlyInStock) {
      list = list.filter((p) => p.inStock && p.stock > 0);
    }

    switch (sortOption) {
      case "price-asc":
        list.sort(
          (a, b) =>
            compareByStockFirst(a, b) ||
            getDiscountedPrice(a) - getDiscountedPrice(b)
        );
        break;
      case "price-desc":
        list.sort(
          (a, b) =>
            compareByStockFirst(a, b) ||
            getDiscountedPrice(b) - getDiscountedPrice(a)
        );
        break;
      case "name-asc":
        list.sort(
          (a, b) =>
            compareByStockFirst(a, b) ||
            (a.name || "").localeCompare(b.name || "", "vi")
        );
        break;
      case "newest":
        list.sort(
          (a, b) => compareByStockFirst(a, b) || Number(b.id) - Number(a.id)
        );
        break;
      case "bestseller":
        list.sort(
          (a, b) =>
            compareByStockFirst(a, b) ||
            (Number(b.reviews) || 0) - (Number(a.reviews) || 0) ||
            (Number(b.rating) || 0) - (Number(a.rating) || 0) ||
            Number(a.id) - Number(b.id)
        );
        break;
      default:
        list.sort((a, b) => compareByStockFirst(a, b));
        break;
    }

    return list;
  }, [
    activeProducts,
    deferredQueryText,
    selectedCategories,
    selectedBrands,
    selectedSizes,
    minPrice,
    maxPrice,
    onlyInStock,
    sortOption,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, safePage]);

  const activeFilterChips = [
    ...(queryText
      ? [{ key: "q", label: `Từ khóa: "${queryText}"`, onRemove: clearQuery }]
      : []),
    ...selectedCategories.map((cat) => ({
      key: `cat-${cat}`,
      label: cat,
      onRemove: () => toggleMultiParam("category", cat),
    })),
    ...selectedBrands.map((b) => ({
      key: `brand-${b}`,
      label: b,
      onRemove: () => toggleMultiParam("brand", b),
    })),
    ...selectedSizes.map((s) => ({
      key: `size-${s}`,
      label: `Size ${s}`,
      onRemove: () => toggleMultiParam("size", s),
    })),
    ...(minPrice > 0 || maxPrice < maxPriceLimit
      ? [
          {
            key: "price",
            label: `${formatVND(minPrice)} – ${formatVND(maxPrice)}`,
            onRemove: () => setPriceRange([0, maxPriceLimit]),
          },
        ]
      : []),
    ...(onlyInStock
      ? [
          {
            key: "inStock",
            label: "Còn hàng",
            onRemove: () => handleToggleInStock(false),
          },
        ]
      : []),
  ];

  const pageHeading = queryText
    ? `Kết quả tìm kiếm: “${queryText}”`
    : selectedCategories.length === 1
    ? selectedCategories[0]
    : selectedBrands.length === 1
    ? `Thương hiệu ${selectedBrands[0]}`
    : sortOption === "newest"
    ? "Hàng mới về"
    : sortOption === "bestseller"
    ? "Sản phẩm bán chạy"
    : sortOption === "price-asc"
    ? "OUTLET · Ưu đãi giá tốt"
    : "Tất cả sản phẩm";

  const filterPanelProps = {
    categories: categoryFacets,
    brands: brandFacets,
    sizes: sizeFacets,
    selectedCategories,
    selectedBrands,
    selectedSizes,
    priceRange: [minPrice, Math.min(maxPrice, maxPriceLimit)],
    maxPriceLimit,
    onlyInStock,
    onToggleCategory: (val) => toggleMultiParam("category", val),
    onToggleBrand: (val) => toggleMultiParam("brand", val),
    onToggleSize: (val) => toggleMultiParam("size", val),
    onPriceChange: setPriceRange,
    onToggleInStock: handleToggleInStock,
    onReset: resetAllFilters,
    hasActiveFilters: activeFilterChips.length > 0,
  };

  return (
    <div className="bg-white min-h-[70dvh] pb-16">
      {/* TRIONN Gallery Light Collection Intro */}
      <div className="bg-[#EFEFF2] border-b border-[#0C0D10]/[0.08]">
        <div className="ss-container py-7 sm:py-10">
          <Breadcrumb
            items={[
              { label: "Trang chủ", to: ROUTES.HOME },
              { label: "Sản phẩm", to: selectedCategories.length ? "/products" : null },
              ...(selectedCategories.length === 1
                ? [{ label: selectedCategories[0] }]
                : []),
            ]}
            className="pt-0 pb-3"
          />
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-[2rem] sm:text-[2.9rem] font-extrabold text-[#0C0D10] leading-[1.06] tracking-[-0.03em] m-0">
                {pageHeading}
              </h1>
              <p className="text-[12.5px] font-mono font-semibold text-[#4A4D55] mt-2 tabular-nums uppercase tracking-[0.08em] m-0">
                {catalogLoading
                  ? "Đang tải danh mục..."
                  : `${filteredProducts.length} sản phẩm`}
              </p>
            </div>

            {/* Sculptural Pill Toolbar Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setMobileFilterOpen(true)}
                leftIcon={<SlidersHorizontal className="w-4 h-4" />}
                className="lg:hidden !rounded-full"
              >
                Bộ lọc
                {activeFilterChips.length > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 text-[11px] font-mono rounded-full bg-[#0C0D10] text-white">
                    {activeFilterChips.length}
                  </span>
                )}
              </Button>

              <div className="inline-flex items-center rounded-full border border-[#0C0D10]/15 bg-white p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-label="Hiển thị dạng lưới"
                  aria-pressed={viewMode === "grid"}
                  className={`w-9 h-9 inline-flex items-center justify-center rounded-full border-0 transition-colors cursor-pointer ${
                    viewMode === "grid"
                      ? "bg-[#0C0D10] text-white"
                      : "bg-transparent text-[#4A4D55] hover:text-[#0C0D10]"
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  aria-label="Hiển thị dạng danh sách"
                  aria-pressed={viewMode === "list"}
                  className={`w-9 h-9 inline-flex items-center justify-center rounded-full border-0 transition-colors cursor-pointer ${
                    viewMode === "list"
                      ? "bg-[#0C0D10] text-white"
                      : "bg-transparent text-[#4A4D55] hover:text-[#0C0D10]"
                  }`}
                >
                  <List className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <label className="relative inline-flex items-center max-w-full">
                <span className="sr-only">Sắp xếp sản phẩm</span>
                <select
                  aria-label="Sắp xếp sản phẩm"
                  value={sortOption}
                  onChange={(e) => handleSortChange(e.target.value)}
                  className="h-[44px] px-3.5 rounded-none border border-[#0C0D10]/15 bg-white text-[16px] md:text-[13px] font-bold leading-normal tracking-[0.02em] text-[#0C0D10] focus:border-[#0C0D10] focus:outline-none cursor-pointer transition-colors"
                >
                  <option value="default">Sắp xếp: Mặc định</option>
                  <option value="newest">Mới nhất</option>
                  <option value="bestseller">Bán chạy nhất</option>
                  <option value="price-asc">Giá: Thấp đến cao</option>
                  <option value="price-desc">Giá: Cao đến thấp</option>
                  <option value="name-asc">Tên: A → Z</option>
                </select>
              </label>
            </div>
          </div>

          {/* Sharp Horizontal Category Quick-Filter Chips */}
          {categoryFacets.length > 0 && (
            <div
              role="navigation"
              aria-label="Lọc nhanh theo danh mục"
              className="flex items-center gap-1.5 overflow-x-auto ss-no-scrollbar ss-scroll-fade-r pr-8 pt-5 mt-5 border-t border-[#E5E5E5]"
            >
              <button
                type="button"
                onClick={() =>
                  updateParams((next) => {
                    next.delete("category");
                  })
                }
                className={`inline-flex items-center gap-1.5 px-3.5 min-h-[40px] sm:min-h-[36px] rounded-[2px] text-[12.5px] font-bold uppercase tracking-[0.06em] whitespace-nowrap border transition-colors cursor-pointer ${
                  selectedCategories.length === 0
                    ? "bg-[#0A0A0A] text-white border-[#0A0A0A]"
                    : "bg-white text-[#525252] border-[#D4D4D4] hover:border-[#0A0A0A] hover:text-[#0A0A0A]"
                }`}
              >
                <span>Tất cả</span>
                <span
                  className={`text-[11.5px] font-mono tabular-nums ${
                    selectedCategories.length === 0
                      ? "text-white/75"
                      : "text-[#71717A]"
                  }`}
                >
                  ({activeProducts.length})
                </span>
              </button>
              {categoryFacets.map((cat) => {
                const isSelected = selectedCategories.some((c) =>
                  matchesVietnamese(c, cat.name)
                );
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() =>
                      updateParams((next) => {
                        next.delete("category");
                        if (!isSelected) next.append("category", cat.name);
                      })
                    }
                    className={`inline-flex items-center gap-1.5 px-3.5 min-h-[36px] rounded-[2px] text-[12.5px] font-bold uppercase tracking-[0.06em] whitespace-nowrap border transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-[#0A0A0A] text-white border-[#0A0A0A]"
                        : "bg-white text-[#525252] border-[#D4D4D4] hover:border-[#0A0A0A] hover:text-[#0A0A0A]"
                    }`}
                  >
                    <span>{cat.name}</span>
                    <span
                      className={`text-[11.5px] font-mono tabular-nums ${
                        isSelected ? "text-white/75" : "text-[#71717A]"
                      }`}
                    >
                      ({cat.count})
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Active Filter Chips */}
          {activeFilterChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-3.5 mt-3.5 border-t border-[#E5E5E5]">
              <span className="text-[12.5px] font-mono uppercase tracking-[0.06em] text-[#71717A] mr-1">
                Đang lọc:
              </span>
              {activeFilterChips.map((chip) => (
                <span
                  key={chip.key}
                  className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-[2px] bg-[#F5F5F5] border border-[#E5E5E5] text-[12.5px] font-semibold text-[#0A0A0A]"
                >
                  <span>{chip.label}</span>
                  <button
                    type="button"
                    onClick={chip.onRemove}
                    aria-label={`Bỏ bộ lọc ${chip.label}`}
                    className="w-7 h-7 sm:w-5 sm:h-5 inline-flex items-center justify-center rounded-[2px] text-[#525252] hover:text-[#0A0A0A] hover:bg-[#E5E5E5] bg-transparent border-0 cursor-pointer"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-[12.5px] font-bold uppercase tracking-[0.06em] text-[#C8102E] hover:opacity-75 ml-1 bg-transparent border-0 cursor-pointer"
              >
                Xóa tất cả
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="ss-container pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Desktop Flat Architectural Filter Sidebar */}
          <aside
            aria-label="Bộ lọc sản phẩm"
            className="hidden lg:block lg:col-span-3 xl:col-span-2 sticky top-[calc(var(--ss-topbar-height,0px)+var(--ss-header-height,65px)+20px)] max-h-[calc(100dvh-var(--ss-topbar-height,0px)-var(--ss-header-height,65px)-36px)] overflow-y-auto overscroll-contain ss-scrollbar pr-2"
          >
            <FilterPanel {...filterPanelProps} />
          </aside>

          {/* Product Results */}
          <div className="lg:col-span-9 xl:col-span-10 min-w-0">
            {catalogLoading ? (
              <ProductGridSkeleton
                count={12}
                colsClass="grid-cols-2 md:grid-cols-3 xl:grid-cols-4"
              />
            ) : catalogError ? (
              <ErrorState
                title="Không thể tải danh mục sản phẩm"
                description={catalogError}
                onRetry={refreshCatalog}
              />
            ) : paginatedProducts.length === 0 ? (
              <EmptyState
                icon={<SearchIcon className="w-6 h-6" />}
                title="Không tìm thấy sản phẩm phù hợp"
                description="Thử nới lỏng khoảng giá, đổi từ khóa hoặc xóa bớt bộ lọc đang áp dụng."
                action={
                  <Button variant="primary" onClick={resetAllFilters}>
                    Xem tất cả sản phẩm
                  </Button>
                }
              />
            ) : (
              <>
                {viewMode === "grid" ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                    {paginatedProducts.map((product, idx) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        priority={idx < 4}
                        onQuickView={setQuickViewProduct}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {paginatedProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        layout="list"
                        onQuickView={setQuickViewProduct}
                      />
                    ))}
                  </div>
                )}

                <Pagination
                  currentPage={safePage}
                  totalPages={totalPages}
                  totalItems={filteredProducts.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={handlePageChange}
                  className="mt-10 border-t border-[#E5E5E5]"
                />
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      <Drawer
        open={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        placement="left"
        title="Bộ lọc sản phẩm"
        subtitle={`${filteredProducts.length} sản phẩm phù hợp`}
        footer={
          <Button
            variant="primary"
            fullWidth
            onClick={() => setMobileFilterOpen(false)}
          >
            Xem {filteredProducts.length} kết quả
          </Button>
        }
      >
        <FilterPanel {...filterPanelProps} />
      </Drawer>

      <QuickView
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
};

export default Products;
