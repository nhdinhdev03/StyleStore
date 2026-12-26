import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
  useSyncExternalStore,
} from "react";
import { toast as message } from "components/ui/Toast";
import axiosClient from "api/global/axiosClient";
import { resolveProductImage, PRODUCT_PLACEHOLDER_SVG } from "components/ui/ProductImage";

const STORAGE_KEYS = {
  CART: "stylestore_cart_v2",
  CART_SELECTED: "stylestore_cart_selected_v2",
  COUPON: "stylestore_coupon_v2",
  WISHLIST: "stylestore_wishlist_v2",
  RECENTLY_VIEWED: "stylestore_recent_viewed_v2",
};

export const FREE_SHIPPING_THRESHOLD = 500000;
export const STANDARD_SHIPPING_FEE = 30000;

const safeParse = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw || raw === "undefined" || raw === "null") return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

export const isProductAvailable = (product) =>
  Boolean(
    product &&
      product.status !== false &&
      product.inStock !== false &&
      Number(product.stock ?? product.quantity ?? 0) > 0
  );

export const compareByStockFirst = (a, b) =>
  (isProductAvailable(b) ? 1 : 0) - (isProductAvailable(a) ? 1 : 0);

export const getDiscountedPrice = (product) => {
  if (!product) return 0;
  return Number(product.price) || 0;
};

export const formatVND = (amount) => {
  const numeric = Number(amount) || 0;
  return `${new Intl.NumberFormat("vi-VN").format(Math.round(numeric))}₫`;
};

export const formatVoucherShort = (coupon) => {
  if (!coupon) return "";
  const type = String(coupon.discountType || "PERCENT").toUpperCase();
  const val = Number(coupon.value ?? coupon.discountValue ?? coupon.percent ?? 0);
  if (type === "AMOUNT") {
    return `-${formatVND(val)}`;
  }
  return `-${val}%`;
};

export const normalizeVoucher = (v) => {
  if (!v || !v.code) return null;
  const code = String(v.code).trim().toUpperCase();
  const discountType = String(v.discountType || "PERCENT").toUpperCase();
  const val = Number(v.discountValue ?? v.value ?? v.percent ?? 0);
  const minOrder = Number(v.minOrderAmount ?? v.minOrder ?? 0);
  const maxDiscount = Number(v.maxDiscount ?? 0);
  const usageLimit =
    v.usageLimit !== null && v.usageLimit !== undefined ? Number(v.usageLimit) : null;
  const usedCount = Number(v.usedCount ?? 0);
  const shortDiscount =
    discountType === "AMOUNT" ? `-${formatVND(val)}` : `-${val}%`;
  const minOrderText =
    minOrder > 0 ? ` cho đơn từ ${formatVND(minOrder)}` : " cho mọi đơn hàng";
  const label =
    v.description ||
    (discountType === "PERCENT"
      ? `Giảm ${val}%${maxDiscount > 0 ? ` (tối đa ${formatVND(maxDiscount)})` : ""}${minOrderText}`
      : `Giảm ${formatVND(val)}${minOrderText}`);

  return {
    id: v.id ?? null,
    code,
    discountType,
    percent: discountType === "PERCENT" ? val : 0,
    value: val,
    discountValue: val,
    minOrder,
    minOrderAmount: minOrder,
    maxDiscount,
    usageLimit,
    usedCount,
    startsAt: v.startsAt || null,
    endsAt: v.endsAt || null,
    shortDiscount,
    label,
  };
};

const inferBrandFromName = (name = "") => {
  const known = [
    "Nike",
    "Adidas",
    "Puma",
    "Under Armour",
    "Reebok",
    "New Balance",
    "Asics",
    "Mizuno",
    "Garmin",
    "Oakley",
    "Converse",
    "Vans",
  ];
  const lower = name.toLowerCase();
  const matched = known.find((b) => lower.includes(b.toLowerCase()));
  return matched || "StyleStore";
};

export const normalizeApiProduct = (raw) => {
  if (!raw) return null;
  const sortedRawImages = Array.isArray(raw.images)
    ? [...raw.images].sort((a, b) => {
        if (typeof a === "string" || typeof b === "string") return 0;
        const aPri = a?.isPrimary ? 1 : 0;
        const bPri = b?.isPrimary ? 1 : 0;
        if (bPri !== aPri) return bPri - aPri;
        const orderDiff = Number(a?.sortOrder ?? 0) - Number(b?.sortOrder ?? 0);
        if (orderDiff !== 0) return orderDiff;
        return Number(a?.id ?? 0) - Number(b?.id ?? 0);
      })
    : [];

  const imageObjects = sortedRawImages
    .map((img, idx) => {
      const rawUrl = typeof img === "string" ? img : img?.imageUrl;
      const resolvedUrl = resolveProductImage(rawUrl);
      if (!resolvedUrl || resolvedUrl === PRODUCT_PLACEHOLDER_SVG) return null;
      return {
        id: typeof img === "object" ? img?.id ?? idx : idx,
        url: resolvedUrl,
        isPrimary: typeof img === "object" ? Boolean(img?.isPrimary) : idx === 0,
        sortOrder: typeof img === "object" ? Number(img?.sortOrder ?? idx) : idx,
        colorId: typeof img === "object" ? img?.color?.id ?? null : null,
        colorName: typeof img === "object" ? img?.color?.name ?? null : null,
        colorHex: typeof img === "object" ? img?.color?.hexCode ?? null : null,
      };
    })
    .filter(Boolean);

  const resolvedImages = imageObjects.map((img) => img.url);

  const rawVariants = Array.isArray(raw.sizes)
    ? raw.sizes.filter((ps) => ps && ps.isActive !== false)
    : [];

  const sizeCounts = rawVariants.reduce((acc, ps) => {
    const sName = ps.size?.name || ps.name || String(ps.sizeId || "Tiêu chuẩn");
    acc[sName] = (acc[sName] || 0) + 1;
    return acc;
  }, {});

  const sizeEntries = rawVariants
    .map((ps) => {
      const sizeName = ps.size?.name || ps.name || String(ps.sizeId || "Tiêu chuẩn");
      const colorName = ps.color?.name || null;
      const displayName =
        colorName && (sizeCounts[sizeName] > 1 || rawVariants.some((v) => v.color?.name))
          ? `${sizeName} · ${colorName}`
          : sizeName;
      return {
        productSizeId: ps.id,
        variantId: ps.id,
        sku: ps.sku || "",
        sizeId: ps.size?.id ?? ps.sizeId,
        sizeName,
        colorId: ps.color?.id ?? null,
        colorName,
        colorHex: ps.color?.hexCode || null,
        name: displayName,
        sortOrder: Number(ps.size?.sortOrder ?? 0),
        quantity: Number(ps.quantity ?? 0),
        price: Number(ps.price ?? raw.price ?? 0),
        compareAtPrice: Number(ps.compareAtPrice ?? 0),
      };
    })
    .filter((s) => s.name);

  const totalSizeStock = sizeEntries.reduce((sum, s) => sum + Math.max(0, s.quantity), 0);
  const effectiveStock = sizeEntries.length > 0 ? totalSizeStock : Number(raw.quantity ?? 0);

  // Display price follows purchasable (in-stock) variants first so card price == default add-to-cart price
  const inStockEntries = sizeEntries.filter((s) => s.quantity > 0);
  const pricingEntries = inStockEntries.length > 0 ? inStockEntries : sizeEntries;
  const positiveVariantPrices = pricingEntries.map((s) => s.price).filter((p) => p > 0);
  const minVariantPrice =
    positiveVariantPrices.length > 0
      ? Math.min(...positiveVariantPrices)
      : Number(raw.price ?? 0);
  const maxVariantPrice =
    positiveVariantPrices.length > 0
      ? Math.max(...positiveVariantPrices)
      : Number(raw.price ?? 0);
  const price = Number.isFinite(minVariantPrice) && minVariantPrice > 0
    ? minVariantPrice
    : Number(raw.price ?? 0);
  const maxPrice = Number.isFinite(maxVariantPrice) && maxVariantPrice >= price
    ? maxVariantPrice
    : price;

  const cheapestEntry =
    pricingEntries.find((s) => s.price === price) || pricingEntries[0] || null;
  const compareAtPrice =
    cheapestEntry?.compareAtPrice > price
      ? cheapestEntry.compareAtPrice
      : Number(raw.compareAtPrice ?? 0) > price
      ? Number(raw.compareAtPrice)
      : 0;
  const computedDiscountPct =
    compareAtPrice > price
      ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
      : Number(raw.discountPercentage ?? 0);

  const normalizedAttributes = Array.isArray(raw.attributes)
    ? raw.attributes
        .map((attr) => {
          if (typeof attr === "string") {
            return { id: attr, name: attr, value: "", label: attr };
          }
          const attrName = attr?.productAttribute?.name || attr?.name || "";
          const attrVal = attr?.value || "";
          if (!attrName && !attrVal) return null;
          return {
            id: attr?.productAttribute?.id ?? attr?.id ?? attrName,
            name: attrName,
            value: attrVal,
            label: attrName && attrVal ? `${attrName}: ${attrVal}` : attrName || attrVal,
          };
        })
        .filter(Boolean)
    : [];

  const categoryName = raw.categorie?.name || raw.categoryName || raw.category || "Thể thao";
  const categoryId = raw.categorie?.id ?? raw.categoryId ?? null;
  const brand = raw.brand?.name || raw.brand || inferBrandFromName(raw.name);
  const isProductActive =
    raw.status !== false &&
    String(raw.productStatus || "ACTIVE").toUpperCase() !== "ARCHIVED";

  return {
    id: raw.id,
    slug: raw.slug || "",
    sku: cheapestEntry?.sku || `SS-${String(raw.id).padStart(4, "0")}`,
    name: raw.name || "Sản phẩm thể thao",
    description: raw.description || "",
    price,
    maxPrice,
    compareAtPrice,
    hasPriceRange: maxPrice > price,
    discountPercentage: computedDiscountPct,
    stock: effectiveStock,
    quantity: effectiveStock,
    status: isProductActive,
    productStatus: raw.productStatus || "ACTIVE",
    inStock: effectiveStock > 0 && isProductActive,
    category: categoryName,
    categoryId,
    brand,
    brandId: raw.brand?.id ?? null,
    thumbnail: resolvedImages[0] || PRODUCT_PLACEHOLDER_SVG,
    alternateThumbnail: resolvedImages[1] || null,
    images: resolvedImages.length > 0 ? resolvedImages : [PRODUCT_PLACEHOLDER_SVG],
    imageObjects,
    sizes: sizeEntries.map((s) => s.name),
    sizeVariants: sizeEntries,
    attributes: normalizedAttributes,
    rating: Number(raw.rating ?? 0),
    reviews: Number(raw.reviewCount ?? 0),
  };
};

const buildCartKey = (productId, sizeName, variantId = null) =>
  variantId ? `${productId}__v${variantId}` : `${productId}__${sizeName || "Tiêu chuẩn"}`;

export const getImagesForColor = (product, colorId) => {
  if (!product) return [PRODUCT_PLACEHOLDER_SVG];
  const allObjects = Array.isArray(product.imageObjects) ? product.imageObjects : [];
  if (colorId !== null && colorId !== undefined && allObjects.length > 0) {
    const exactColor = allObjects
      .filter((img) => img.colorId !== null && String(img.colorId) === String(colorId))
      .map((img) => img.url);
    if (exactColor.length > 0) {
      const generalImages = allObjects
        .filter((img) => img.colorId === null || img.colorId === undefined)
        .map((img) => img.url);
      return [...exactColor, ...generalImages];
    }
  }
  return Array.isArray(product.images) && product.images.length > 0
    ? product.images
    : [PRODUCT_PLACEHOLDER_SVG];
};

export const getVariantThumbnail = (product, variant) => {
  const colorImages = getImagesForColor(product, variant?.colorId);
  return colorImages[0] || product?.thumbnail || PRODUCT_PLACEHOLDER_SVG;
};

const ShopContext = createContext(null);
const CatalogContext = createContext(null);
const ShopActionsContext = createContext(null);
const WishlistStoreContext = createContext(null);
const RecentlyViewedContext = createContext(null);

// Minimal persisted wishlist shape (full product is re-hydrated from the live catalog on read)
const slimWishlistItem = (p) => ({
  id: p.id,
  name: p.name,
  price: p.price,
  maxPrice: p.maxPrice,
  hasPriceRange: p.hasPriceRange,
  compareAtPrice: p.compareAtPrice,
  discountPercentage: p.discountPercentage,
  brand: p.brand,
  category: p.category,
  stock: p.stock,
  quantity: p.quantity,
  inStock: p.inStock,
  status: p.status,
  rating: p.rating,
  thumbnail: resolveProductImage(p.thumbnail || p.images?.[0]),
});

// Tiny external store so toggling one heart re-renders only the cards that read that id
const createWishlistStore = (initialItems) => {
  let items = initialItems;
  let ids = new Set(items.map((i) => String(i.id)));
  const listeners = new Set();
  return {
    getItems: () => items,
    has: (id) => ids.has(String(id)),
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    set: (next) => {
      items = next;
      ids = new Set(next.map((i) => String(i.id)));
      listeners.forEach((fn) => fn());
    },
  };
};

// Defer + coalesce localStorage writes so click frames paint first; flushed on tab hide/unload
const pendingPersist = new Map();
const flushPersist = () => {
  pendingPersist.forEach(({ timer, run }) => {
    clearTimeout(timer);
    run();
  });
  pendingPersist.clear();
};
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", flushPersist);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushPersist();
  });
}
const schedulePersist = (key, getValue) => {
  const prev = pendingPersist.get(key);
  if (prev) clearTimeout(prev.timer);
  const run = () => {
    pendingPersist.delete(key);
    try {
      const value = getValue();
      if (value === undefined) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore quota errors
    }
  };
  pendingPersist.set(key, { timer: setTimeout(run, 0), run });
};

export const ShopProvider = ({ children }) => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [availableCoupons, setAvailableCoupons] = useState({});
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(null);

  const [cartItems, setCartItems] = useState(() => {
    const saved = safeParse(STORAGE_KEYS.CART, []);
    return Array.isArray(saved) ? saved : [];
  });

  const [selectedCartKeys, setSelectedCartKeys] = useState(() => {
    const saved = safeParse(STORAGE_KEYS.CART_SELECTED, null);
    if (Array.isArray(saved)) return saved;
    const initialCart = safeParse(STORAGE_KEYS.CART, []);
    return Array.isArray(initialCart) ? initialCart.map((i) => i.cartKey) : [];
  });

  const [appliedCoupon, setAppliedCoupon] = useState(() => {
    const saved = safeParse(STORAGE_KEYS.COUPON, null);
    return saved ? normalizeVoucher(saved) : null;
  });

  const wishlistStoreRef = useRef(null);
  if (!wishlistStoreRef.current) {
    const saved = safeParse(STORAGE_KEYS.WISHLIST, []);
    wishlistStoreRef.current = createWishlistStore(Array.isArray(saved) ? saved : []);
  }
  const wishlistStore = wishlistStoreRef.current;
  const [wishlistRaw, setWishlistItems] = useState(() => wishlistStore.getItems());

  const [recentlyViewedIds, setRecentlyViewedIds] = useState(() => {
    const saved = safeParse(STORAGE_KEYS.RECENTLY_VIEWED, []);
    return Array.isArray(saved) ? saved : [];
  });

  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const abortRef = useRef(null);

  const fetchCatalog = useCallback(async () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setCatalogLoading(true);
    setCatalogError(null);

    try {
      const [prodRes, catRes, brandRes] = await Promise.allSettled([
        axiosClient.get("/products/get/all", { signal: controller.signal }),
        axiosClient.get("/categories/get/all", { signal: controller.signal }),
        axiosClient.get("/brands/get/all", { signal: controller.signal }),
      ]);

      if (controller.signal.aborted) return;

      if (catRes.status === "fulfilled" && Array.isArray(catRes.value.data)) {
        setCategories(catRes.value.data);
      } else if (catRes.status === "rejected") {
        setCategories([]);
      }

      if (brandRes.status === "fulfilled" && Array.isArray(brandRes.value.data)) {
        setBrands(brandRes.value.data);
      } else if (brandRes.status === "rejected") {
        setBrands([]);
      }

      if (prodRes.status === "fulfilled" && Array.isArray(prodRes.value.data)) {
        const normalized = prodRes.value.data
          .map(normalizeApiProduct)
          .filter(Boolean);
        setProducts(normalized);

        // Live-sync cart items with authoritative Backend prices & stock so localStorage never drifts
        const productById = new Map(normalized.map((p) => [String(p.id), p]));
        setCartItems((prev) => {
          if (!Array.isArray(prev) || prev.length === 0) return prev;
          let changed = false;
          const reconciled = prev.map((item) => {
            const liveProd = productById.get(String(item.productId ?? item.id));
            if (!liveProd) return item;
            const variants = Array.isArray(liveProd.sizeVariants) ? liveProd.sizeVariants : [];
            const matchedVariant =
              (item.variantId &&
                variants.find((v) => String(v.variantId) === String(item.variantId))) ||
              (item.sizeId &&
                variants.find(
                  (v) =>
                    String(v.sizeId) === String(item.sizeId) &&
                    (!item.colorId || String(v.colorId) === String(item.colorId))
                )) ||
              (item.size && variants.find((v) => v.name === item.size || v.sizeName === item.size)) ||
              null;
            const authoritativePrice =
              matchedVariant?.price > 0 ? matchedVariant.price : getDiscountedPrice(liveProd);
            const authoritativeStock =
              matchedVariant !== null
                ? Number(matchedVariant.quantity ?? 0)
                : Number(liveProd.stock ?? liveProd.quantity ?? 0);
            const clampedQty =
              authoritativeStock > 0
                ? Math.min(Number(item.quantity) || 1, authoritativeStock)
                : Number(item.quantity) || 1;
            const resolvedSizeId = matchedVariant?.sizeId ?? item.sizeId ?? null;
            const resolvedVariantId = matchedVariant?.variantId ?? item.variantId ?? null;
            if (
              Number(item.price) !== Number(authoritativePrice) ||
              Number(item.stock) !== Number(authoritativeStock) ||
              Number(item.quantity) !== Number(clampedQty) ||
              item.sizeId !== resolvedSizeId ||
              item.variantId !== resolvedVariantId
            ) {
              changed = true;
              return {
                ...item,
                name: liveProd.name,
                price: authoritativePrice,
                originalPrice:
                  matchedVariant?.compareAtPrice > authoritativePrice
                    ? matchedVariant.compareAtPrice
                    : Number(liveProd.compareAtPrice) > authoritativePrice
                    ? Number(liveProd.compareAtPrice)
                    : authoritativePrice,
                stock: authoritativeStock,
                quantity: clampedQty,
                sizeId: resolvedSizeId,
                variantId: resolvedVariantId,
                colorId: matchedVariant?.colorId ?? item.colorId ?? null,
                sku: matchedVariant?.sku || item.sku || liveProd.sku,
              };
            }
            return item;
          });
          return changed ? reconciled : prev;
        });
      } else {
        setProducts([]);
        const errObj = prodRes.status === "rejected" ? prodRes.reason : null;
        const status = errObj?.response?.status;
        setCatalogError(
          status && status < 500
            ? `Không thể tải danh mục sản phẩm (HTTP ${status}).`
            : "Đang kết nối với server..."
        );
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setCatalogError("Đã xảy ra lỗi khi tải dữ liệu cửa hàng.");
      }
    } finally {
      if (!controller.signal.aborted) {
        setCatalogLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchCatalog();
    const onReconnected = () => fetchCatalog();
    window.addEventListener("ss:be-reconnected", onReconnected);
    return () => {
      window.removeEventListener("ss:be-reconnected", onReconnected);
      abortRef.current?.abort();
    };
  }, [fetchCatalog]);

  // Persist user cart, wishlist, coupon, recently viewed
  useEffect(() => {
    schedulePersist(STORAGE_KEYS.CART, () => cartItems);
  }, [cartItems]);

  useEffect(() => {
    schedulePersist(STORAGE_KEYS.CART_SELECTED, () => selectedCartKeys);
  }, [selectedCartKeys]);

  useEffect(() => {
    schedulePersist(STORAGE_KEYS.COUPON, () => appliedCoupon || undefined);
  }, [appliedCoupon]);

  useEffect(() => {
    schedulePersist(STORAGE_KEYS.WISHLIST, () => wishlistRaw.map(slimWishlistItem));
  }, [wishlistRaw]);

  useEffect(() => {
    schedulePersist(STORAGE_KEYS.RECENTLY_VIEWED, () => recentlyViewedIds);
  }, [recentlyViewedIds]);

  const productById = useMemo(
    () => new Map(products.map((p) => [String(p.id), p])),
    [products]
  );

  // Re-hydrate slim persisted wishlist entries from the live catalog (fallback: stored slim entry)
  const wishlistItems = useMemo(
    () =>
      wishlistRaw.map((item) => {
        const live = productById.get(String(item.id));
        return live || { ...item, images: item.images || [item.thumbnail] };
      }),
    [wishlistRaw, productById]
  );

  const recordProductView = useCallback((productId) => {
    if (!productId) return;
    setRecentlyViewedIds((prev) => {
      const strId = String(productId);
      const next = [strId, ...prev.filter((id) => String(id) !== strId)].slice(0, 8);
      return next;
    });
  }, []);

  const recentlyViewedProducts = useMemo(() => {
    if (!recentlyViewedIds.length || !products.length) return [];
    return recentlyViewedIds.map((id) => productById.get(String(id))).filter(Boolean);
  }, [recentlyViewedIds, products.length, productById]);

  const addToCart = useCallback((product, options = {}) => {
    if (!product) return false;
    const qty = Math.max(1, Number(options.quantity) || 1);

    // Resolve chosen size/color variant
    const variants = Array.isArray(product.sizeVariants) ? product.sizeVariants : [];
    let chosenVariant = null;
    const requestedVariantId = options.variantId ?? options.productSizeId ?? null;
    if (requestedVariantId) {
      chosenVariant = variants.find(
        (v) => String(v.variantId ?? v.productSizeId) === String(requestedVariantId)
      );
    }
    if (!chosenVariant && (options.selectedSize || options.size)) {
      const targetName = options.selectedSize || options.size;
      chosenVariant =
        variants.find((v) => v.name === targetName) ||
        variants.find((v) => v.sizeName === targetName);
    }
    if (!chosenVariant && options.sizeId) {
      chosenVariant = variants.find((v) => String(v.sizeId) === String(options.sizeId));
    }
    if (!chosenVariant && variants.length > 0) {
      // Default to the cheapest in-stock variant so it matches the price shown on cards
      const inStock = variants.filter((v) => v.quantity > 0 && v.price > 0);
      chosenVariant =
        inStock.sort((a, b) => a.price - b.price)[0] ||
        variants.find((v) => v.quantity > 0) ||
        variants[0];
    }

    const sizeName =
      chosenVariant?.name ||
      options.selectedSize ||
      options.size ||
      product.sizes?.[0] ||
      "Tiêu chuẩn";
    const sizeId = chosenVariant?.sizeId ?? options.sizeId ?? null;
    const variantId = chosenVariant?.variantId ?? chosenVariant?.productSizeId ?? null;
    const colorId = chosenVariant?.colorId ?? options.colorId ?? null;
    const maxStock =
      chosenVariant !== null
        ? Number(chosenVariant.quantity ?? 0)
        : Number(product.stock ?? product.quantity ?? 0);

    if (maxStock <= 0) {
      message.warning(`Sản phẩm "${product.name}" (Size ${sizeName}) hiện đã hết hàng.`);
      return false;
    }

    const unitPrice =
      chosenVariant?.price > 0 ? chosenVariant.price : getDiscountedPrice(product);
    const originalPrice =
      chosenVariant?.compareAtPrice > unitPrice
        ? chosenVariant.compareAtPrice
        : Number(product.compareAtPrice) > unitPrice
        ? Number(product.compareAtPrice)
        : unitPrice;
    const cartKey = buildCartKey(product.id, sizeName, variantId);

    setCartItems((prev) => {
      const existingIdx = prev.findIndex((item) => item.cartKey === cartKey);
      if (existingIdx > -1) {
        const updated = [...prev];
        const nextQty = Math.min(maxStock, updated[existingIdx].quantity + qty);
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: nextQty,
          stock: maxStock,
          price: unitPrice,
          originalPrice,
          sizeId,
          variantId,
          colorId,
        };
        return updated;
      }
      return [
        ...prev,
        {
          cartKey,
          id: product.id,
          productId: product.id,
          variantId,
          colorId,
          sku: chosenVariant?.sku || product.sku || `SS-${String(product.id).padStart(4, "0")}`,
          name: product.name,
          brand: product.brand || "StyleStore",
          category: product.category || "Thể thao",
          price: unitPrice,
          originalPrice,
          quantity: Math.min(maxStock, qty),
          stock: maxStock,
          size: sizeName,
          sizeId,
          image: resolveProductImage(
            getVariantThumbnail(product, chosenVariant) ||
              product.thumbnail ||
              product.images?.[0]
          ),
        },
      ];
    });

    setSelectedCartKeys((prev) =>
      prev.includes(cartKey) ? prev : [...prev, cartKey]
    );

    if (!options.silent) {
      message.success(`Đã thêm "${product.name}" (Size ${sizeName}) vào giỏ hàng`);
    }
    return true;
  }, []);

  const updateCartQuantity = useCallback((cartKey, nextQuantity) => {
    const parsed = Math.max(1, Number(nextQuantity) || 1);
    setCartItems((prev) =>
      prev.map((item) => {
        if (item.cartKey !== cartKey) return item;
        const cap = Math.max(1, Number(item.stock) || 99);
        if (parsed > cap) {
          message.warning(`Tồn kho tối đa cho kích cỡ ${item.size} là ${cap} sản phẩm.`);
        }
        return { ...item, quantity: Math.min(cap, parsed) };
      })
    );
  }, []);

  const removeFromCart = useCallback((cartKey) => {
    setCartItems((prev) => prev.filter((item) => item.cartKey !== cartKey));
    setSelectedCartKeys((prev) => prev.filter((k) => k !== cartKey));
  }, []);

  const removeOrderedItems = useCallback((orderedKeys) => {
    const keySet = new Set(orderedKeys);
    setCartItems((prev) => prev.filter((i) => !keySet.has(i.cartKey)));
    setSelectedCartKeys((prev) => prev.filter((k) => !keySet.has(k)));
    setAppliedCoupon(null);
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
    setSelectedCartKeys([]);
    setAppliedCoupon(null);
  }, []);

  const toggleSelectCartItem = useCallback((cartKey) => {
    setSelectedCartKeys((prev) =>
      prev.includes(cartKey) ? prev.filter((k) => k !== cartKey) : [...prev, cartKey]
    );
  }, []);

  const toggleSelectAllCart = useCallback(
    (shouldSelectAll) => {
      setSelectedCartKeys(shouldSelectAll ? cartItems.map((i) => i.cartKey) : []);
    },
    [cartItems]
  );

  const selectedCartItems = useMemo(
    () => cartItems.filter((item) => selectedCartKeys.includes(item.cartKey)),
    [cartItems, selectedCartKeys]
  );

  const cartTotals = useMemo(() => {
    const subtotal = selectedCartItems.reduce(
      (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
      0
    );
    let discountPercent = 0;
    let discountAmount = 0;
    let couponEligible = true;
    let couponWarning = "";

    const activeRule = appliedCoupon
      ? availableCoupons[appliedCoupon.code] || appliedCoupon
      : null;

    if (activeRule && subtotal > 0) {
      const minOrder = Number(activeRule.minOrder ?? activeRule.minOrderAmount ?? 0);
      if (subtotal >= minOrder) {
        const type = String(activeRule.discountType || "PERCENT").toUpperCase();
        const val = Number(activeRule.value ?? activeRule.discountValue ?? activeRule.percent ?? 0);
        if (type === "AMOUNT") {
          discountAmount = Math.min(subtotal, Math.max(0, Math.round(val)));
        } else {
          discountPercent = val;
          let raw = Math.round((subtotal * discountPercent) / 100);
          const cap = Number(activeRule.maxDiscount || 0);
          if (cap > 0 && raw > cap) {
            raw = Math.round(cap);
          }
          discountAmount = Math.min(subtotal, Math.max(0, raw));
        }
      } else {
        couponEligible = false;
        const diff = Math.max(0, minOrder - subtotal);
        couponWarning = `Mã ${activeRule.code} áp dụng cho đơn từ ${formatVND(minOrder)} (cần mua thêm ${formatVND(diff)}).`;
      }
    }

    const afterDiscount = Math.max(0, subtotal - discountAmount);
    // Match Backend OrderCheckoutService: free shipping threshold applies to subtotal >= 500,000₫
    const shippingFee =
      selectedCartItems.length === 0 || subtotal >= FREE_SHIPPING_THRESHOLD
        ? 0
        : STANDARD_SHIPPING_FEE;
    const total = afterDiscount + shippingFee;
    const amountToFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

    return {
      subtotal,
      discountPercent,
      discountAmount,
      afterDiscount,
      shippingFee,
      total,
      amountToFreeShipping,
      couponEligible,
      couponWarning,
    };
  }, [selectedCartItems, appliedCoupon, availableCoupons]);

  const applyCoupon = useCallback(
    async (rawCode) => {
      const normalized = (rawCode || "").trim().toUpperCase();
      if (!normalized) {
        const msg = "Vui lòng nhập mã giảm giá.";
        message.warning(msg);
        return { ok: false, message: msg };
      }

      const subtotalForCheck =
        cartTotals.subtotal > 0
          ? cartTotals.subtotal
          : cartItems.reduce(
              (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
              0
            );

      try {
        const res = await axiosClient.get("/vouchers/validate", {
          params: {
            code: normalized,
            subtotal: subtotalForCheck,
          },
        });
        const data = res?.data;
        const rule = normalizeVoucher(data);
        if (!rule) {
          const msg = "Không thể đọc thông tin mã giảm giá.";
          message.error(msg);
          return { ok: false, message: msg };
        }
        setAppliedCoupon(rule);
        const serverDiscount = Number(data?.discountAmount ?? 0);
        const finalSubtotal = Number(
          data?.finalSubtotal ?? Math.max(0, subtotalForCheck - serverDiscount)
        );
        const savedText =
          serverDiscount > 0
            ? `Giảm ${formatVND(serverDiscount)} · Còn lại ${formatVND(finalSubtotal)}`
            : rule.shortDiscount;
        message.success(`Đã áp dụng mã ${rule.code} — ${savedText}`);
        return {
          ok: true,
          coupon: rule,
          discountAmount: serverDiscount,
          finalSubtotal,
        };
      } catch (err) {
        const serverMsg =
          err?.response?.data?.message ||
          "Mã giảm giá không hợp lệ, chưa đến hạn hoặc đã hết lượt sử dụng.";
        message.error(serverMsg);
        return { ok: false, message: serverMsg };
      }
    },
    [cartTotals.subtotal, cartItems]
  );

  const removeCoupon = useCallback((options = {}) => {
    setAppliedCoupon(null);
    if (!options?.silent) {
      message.info("Đã gỡ mã giảm giá.");
    }
  }, []);

  // Re-validate persisted voucher against server (catches already-used vouchers after login or expiry)
  const revalidateAppliedCoupon = useCallback(async () => {
    if (!appliedCoupon?.code) {
      return { ok: true };
    }
    const subtotalForCheck = Math.max(
      cartTotals.subtotal,
      Number(appliedCoupon.minOrder ?? appliedCoupon.minOrderAmount ?? 0)
    );
    try {
      const res = await axiosClient.get("/vouchers/validate", {
        params: {
          code: appliedCoupon.code,
          subtotal: subtotalForCheck,
        },
      });
      const refreshed = normalizeVoucher(res?.data);
      if (refreshed) {
        setAppliedCoupon(refreshed);
      }
      return { ok: true, coupon: refreshed || appliedCoupon };
    } catch (err) {
      if (err?.response?.status === 400) {
        const serverMsg =
          err?.response?.data?.message ||
          `Mã giảm giá ${appliedCoupon.code} không còn hợp lệ cho tài khoản của bạn.`;
        setAppliedCoupon(null);
        return { ok: false, message: serverMsg };
      }
      return { ok: true };
    }
  }, [appliedCoupon, cartTotals.subtotal]);

  // Wishlist
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const isInWishlist = useCallback((productId) => wishlistStore.has(productId), [wishlistStore, wishlistRaw]);

  const commitWishlist = useCallback(
    (next) => {
      wishlistStore.set(next); // synchronous: subscribed hearts update this frame
      setWishlistItems(next);
    },
    [wishlistStore]
  );

  const toggleWishlist = useCallback(
    (product) => {
      if (!product) return;
      const items = wishlistStore.getItems();
      if (wishlistStore.has(product.id)) {
        commitWishlist(items.filter((item) => String(item.id) !== String(product.id)));
        message.info(`Đã xóa "${product.name}" khỏi danh sách yêu thích`);
        return;
      }
      commitWishlist([slimWishlistItem(product), ...items]);
      message.success(`Đã lưu "${product.name}" vào danh sách yêu thích`);
    },
    [wishlistStore, commitWishlist]
  );

  const removeFromWishlist = useCallback(
    (productId) => {
      commitWishlist(
        wishlistStore.getItems().filter((item) => String(item.id) !== String(productId))
      );
      message.info("Đã xóa sản phẩm khỏi danh sách yêu thích");
    },
    [wishlistStore, commitWishlist]
  );

  const clearWishlist = useCallback(() => {
    commitWishlist([]);
    message.info("Đã xóa toàn bộ danh sách yêu thích");
  }, [commitWishlist]);

  // Real Backend Checkout submission with idempotency key
  const submitOrder = useCallback(
    async (checkoutPayload, idempotencyKey) => {
      const itemsToOrder =
        selectedCartItems.length > 0 ? selectedCartItems : cartItems;
      if (!itemsToOrder.length) {
        throw new Error("Giỏ hàng của bạn đang trống.");
      }

      const body = {
        recipientName: checkoutPayload.fullName || null,
        recipientPhone: checkoutPayload.phone || null,
        recipientEmail: checkoutPayload.email || null,
        address: [
          checkoutPayload.address,
          checkoutPayload.ward,
          checkoutPayload.province,
        ]
          .filter(Boolean)
          .join(", "),
        note: checkoutPayload.note || "",
        paymentMethod: checkoutPayload.paymentMethod || checkoutPayload.paymentMethodLabel,
        couponCode: appliedCoupon?.code || null,
        items: itemsToOrder.map((item) => ({
          variantId: item.variantId ? Number(item.variantId) : null,
          productId: Number(item.productId || item.id),
          sizeId: item.sizeId ? Number(item.sizeId) : null,
          colorId: item.colorId ? Number(item.colorId) : null,
          sizeName: item.size,
          quantity: Number(item.quantity),
        })),
      };

      const res = await axiosClient.post("/invoice", body, {
        headers: idempotencyKey ? { "X-Idempotency-Key": idempotencyKey } : {},
      });

      removeOrderedItems(itemsToOrder.map((i) => i.cartKey));
      // Refresh catalog stock after purchase
      fetchCatalog();
      return res.data;
    },
    [selectedCartItems, cartItems, appliedCoupon, removeOrderedItems, fetchCatalog]
  );

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
    [cartItems]
  );

  const wishlistCount = wishlistItems.length;

  const value = useMemo(
    () => ({
      products,
      categories,
      brands,
      availableCoupons,
      catalogLoading,
      catalogError,
      refreshCatalog: fetchCatalog,
      recentlyViewedProducts,
      recordProductView,
      cartItems,
      cartCount,
      cartDrawerOpen,
      setCartDrawerOpen,
      selectedCartKeys,
      selectedCartItems,
      appliedCoupon,
      cartTotals,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      toggleSelectCartItem,
      toggleSelectAllCart,
      applyCoupon,
      removeCoupon,
      revalidateAppliedCoupon,
      wishlistItems,
      wishlistCount,
      isInWishlist,
      toggleWishlist,
      removeFromWishlist,
      clearWishlist,
      submitOrder,
    }),
    [
      products,
      categories,
      brands,
      availableCoupons,
      catalogLoading,
      catalogError,
      fetchCatalog,
      recentlyViewedProducts,
      recordProductView,
      cartItems,
      cartCount,
      cartDrawerOpen,
      selectedCartKeys,
      selectedCartItems,
      appliedCoupon,
      cartTotals,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      toggleSelectCartItem,
      toggleSelectAllCart,
      applyCoupon,
      removeCoupon,
      revalidateAppliedCoupon,
      wishlistItems,
      wishlistCount,
      isInWishlist,
      toggleWishlist,
      removeFromWishlist,
      clearWishlist,
      submitOrder,
    ]
  );

  const catalogValue = useMemo(
    () => ({
      products,
      categories,
      brands,
      availableCoupons,
      catalogLoading,
      catalogError,
      refreshCatalog: fetchCatalog,
    }),
    [products, categories, brands, availableCoupons, catalogLoading, catalogError, fetchCatalog]
  );

  // Permanently stable actions: state-dependent ones delegate through a ref to the latest closure
  const latestRef = useRef({});
  latestRef.current = {
    toggleSelectAllCart,
    applyCoupon,
    revalidateAppliedCoupon,
    submitOrder,
  };
  const actions = useMemo(
    () => ({
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      toggleSelectCartItem,
      removeCoupon,
      toggleWishlist,
      removeFromWishlist,
      clearWishlist,
      recordProductView,
      setCartDrawerOpen,
      refreshCatalog: fetchCatalog,
      toggleSelectAllCart: (...args) => latestRef.current.toggleSelectAllCart(...args),
      applyCoupon: (...args) => latestRef.current.applyCoupon(...args),
      revalidateAppliedCoupon: (...args) => latestRef.current.revalidateAppliedCoupon(...args),
      submitOrder: (...args) => latestRef.current.submitOrder(...args),
    }),
    [
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      toggleSelectCartItem,
      removeCoupon,
      toggleWishlist,
      removeFromWishlist,
      clearWishlist,
      recordProductView,
      fetchCatalog,
    ]
  );

  const recentValue = useMemo(() => recentlyViewedProducts, [recentlyViewedProducts]);

  return (
    <CatalogContext.Provider value={catalogValue}>
      <ShopActionsContext.Provider value={actions}>
        <WishlistStoreContext.Provider value={wishlistStore}>
          <RecentlyViewedContext.Provider value={recentValue}>
            <ShopContext.Provider value={value}>{children}</ShopContext.Provider>
          </RecentlyViewedContext.Provider>
        </WishlistStoreContext.Provider>
      </ShopActionsContext.Provider>
    </CatalogContext.Provider>
  );
};

/** Catalog-only subscription: re-renders only when products/categories/brands/loading change. */
export const useCatalog = () => {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error("useCatalog must be used within a ShopProvider");
  return ctx;
};

/** Permanently stable action functions (never change identity; safe for React.memo props). */
export const useShopActions = () => {
  const ctx = useContext(ShopActionsContext);
  if (!ctx) throw new Error("useShopActions must be used within a ShopProvider");
  return ctx;
};

/** True/false for a single product; re-renders only when THAT product's state flips. */
export const useIsWishlisted = (productId) => {
  const store = useContext(WishlistStoreContext);
  return useSyncExternalStore(
    store.subscribe,
    () => store.has(productId),
    () => false
  );
};

export const useRecentlyViewedProducts = () => useContext(RecentlyViewedContext) || [];

export const useShop = () => {
  const ctx = useContext(ShopContext);
  if (!ctx) {
    throw new Error("useShop must be used within a ShopProvider");
  }
  return ctx;
};

export default ShopContext;
