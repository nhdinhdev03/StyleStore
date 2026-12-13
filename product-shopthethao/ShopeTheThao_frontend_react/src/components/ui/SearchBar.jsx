import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, Clock, ArrowUpRight, TrendingUp } from "lucide-react";
import { useShop, formatVND, getDiscountedPrice } from "context/ShopContext";
import { ROUTES } from "constants/routeConstants";
import ProductImage from "./ProductImage";

const RECENT_KEY = "stylestore_recent_searches_v1";
const POPULAR_TERMS = ["Giày chạy bộ", "Áo thể thao", "Quần thể thao", "Balo", "Nike", "Adidas"];

const readRecent = () => {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const SearchBar = ({
  placeholder = "Tìm giày chạy bộ, áo tập, thương hiệu...",
  onSubmitComplete = null,
  autoFocus = false,
  className = "",
}) => {
  const navigate = useNavigate();
  const { products } = useShop();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [recent, setRecent] = useState(readRecent);
  const rootRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 180);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const onOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setFocused(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setFocused(false);
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const suggestions = useMemo(() => {
    if (!debouncedQuery) return [];
    const needle = debouncedQuery.toLowerCase();
    return products
      .filter(
        (p) =>
          (p.name || "").toLowerCase().includes(needle) ||
          (p.category || "").toLowerCase().includes(needle) ||
          (p.brand || "").toLowerCase().includes(needle)
      )
      .slice(0, 5);
  }, [products, debouncedQuery]);

  const saveRecent = (term) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recent.filter((r) => r.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
    setRecent(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota
    }
  };

  const executeSearch = (term) => {
    const clean = (term ?? query).trim();
    if (!clean) return;
    saveRecent(clean);
    setFocused(false);
    navigate(ROUTES.SHOP.SEARCH(clean));
    onSubmitComplete?.();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    executeSearch(query);
  };

  const handlePickProduct = (product) => {
    saveRecent(product.name);
    setFocused(false);
    setQuery("");
    navigate(ROUTES.SHOP.DETAILS(product.id));
    onSubmitComplete?.();
  };

  const clearRecent = () => {
    setRecent([]);
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <div ref={rootRef} className={`relative w-full ${className}`}>
      <form onSubmit={handleSubmit} role="search" aria-label="Tìm kiếm sản phẩm">
        <div className="relative flex items-center">
          <Search
            className="w-4 h-4 text-ink-muted absolute left-3.5 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            role="combobox"
            value={query}
            autoFocus={autoFocus}
            onFocus={() => setFocused(true)}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            aria-label="Từ khóa tìm kiếm sản phẩm"
            aria-expanded={focused}
            aria-controls="stylestore-search-suggestions"
            aria-autocomplete="list"
            className="w-full min-h-[42px] pl-10 pr-9 text-sm bg-surface-subtle border border-line rounded-sm text-ink placeholder:text-ink-muted focus:bg-surface focus:border-brand focus:outline-none transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Xóa từ khóa"
              className="absolute right-2 w-7 h-7 inline-flex items-center justify-center rounded-xs text-ink-muted hover:text-ink bg-transparent border-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </form>

      {focused && (
        <div
          id="stylestore-search-suggestions"
          role="listbox"
          className="absolute left-0 right-0 top-full mt-2 z-dropdown bg-surface border border-line rounded-md shadow-ss-lg overflow-hidden"
        >
          {debouncedQuery ? (
            suggestions.length > 0 ? (
              <div className="py-2">
                <div className="px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                  Gợi ý sản phẩm ({suggestions.length})
                </div>
                <ul>
                  {suggestions.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => handlePickProduct(p)}
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left hover:bg-surface-subtle bg-transparent border-0 transition-colors"
                      >
                        <ProductImage
                          src={p.thumbnail || p.images?.[0]}
                          alt={p.name}
                          className="w-11 h-11 rounded-xs object-cover bg-surface-subtle shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-ink truncate">{p.name}</p>
                          <p className="text-xs text-ink-muted truncate">
                            {p.category} {p.brand ? `· ${p.brand}` : ""}
                          </p>
                        </div>
                        <span className="text-xs font-mono font-bold text-ink tabular-nums shrink-0">
                          {formatVND(getDiscountedPrice(p))}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => executeSearch(debouncedQuery)}
                  className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-accent hover:bg-accent-soft/60 border-t border-line-subtle bg-transparent transition-colors"
                >
                  <span>Xem tất cả kết quả cho “{debouncedQuery}”</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="p-5 text-center">
                <p className="text-sm text-ink-secondary">
                  Không tìm thấy sản phẩm khớp với “{debouncedQuery}”.
                </p>
                <button
                  type="button"
                  onClick={() => executeSearch(debouncedQuery)}
                  className="mt-2 text-xs font-semibold text-accent hover:underline bg-transparent border-0"
                >
                  Tìm trên toàn bộ danh mục
                </button>
              </div>
            )
          ) : (
            <div className="p-3.5 flex flex-col gap-3.5">
              {recent.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      Tìm kiếm gần đây
                    </span>
                    <button
                      type="button"
                      onClick={clearRecent}
                      className="text-[11px] font-medium text-ink-muted hover:text-ink bg-transparent border-0"
                    >
                      Xóa
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {recent.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => executeSearch(term)}
                        className="px-2.5 py-1 text-xs rounded-xs bg-surface-subtle hover:bg-surface-muted text-ink border border-line-subtle transition-colors"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted mb-2">
                  <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                  Từ khóa phổ biến
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_TERMS.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => executeSearch(term)}
                      className="px-2.5 py-1 text-xs rounded-xs bg-surface hover:bg-brand hover:text-ink-inverse text-ink-secondary border border-line transition-colors"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchBar;
