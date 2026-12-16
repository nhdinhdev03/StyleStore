import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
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

export const VALID_COUPONS = {
  SPORT10: {
    code: "SPORT10",
    percent: 10,
    minOrder: 500000,
    label: "Giảm 10% cho đơn từ 500.000₫",
  },
  STYLESTORE15: {
    code: "STYLESTORE15",
    percent: 15,
    minOrder: 1500000,
    label: "Giảm 15% cho đơn từ 1.500.000₫",
  },
  RUN20: {
    code: "RUN20",
    percent: 20,
    minOrder: 3000000,
    label: "Giảm 20% cho đơn từ 3.000.000₫",
  },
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

export const getDiscountedPrice = (product) => {
  if (!product) return 0;
  const basePrice = Number(product.price) || 0;
  const discount = Number(product.discountPercentage ?? product.discount ?? 0);
  if (discount > 0 && discount < 100) {
    return Math.round(basePrice * (1 - discount / 100));
  }
  return basePrice;
};

export const formatVND = (amount) => {
  const numeric = Number(amount) || 0;
  return `${new Intl.NumberFormat("vi-VN").format(Math.round(numeric))}₫`;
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
  const rawImages = Array.isArray(raw.images)
    ? raw.images
        .map((img) => (typeof img === "string" ? img : img?.imageUrl))
        .filter(Boolean)
    : [];

  const resolvedImages = rawImages
    .map((src) => resolveProductImage(src))
    .filter((src) => src && src !== PRODUCT_PLACEHOLDER_SVG);

  const sizeEntries = Array.isArray(raw.sizes)
    ? raw.sizes
        .map((ps) => ({
          productSizeId: ps.id,
          sizeId: ps.size?.id ?? ps.sizeId,
          name: ps.size?.name || ps.name || String(ps.sizeId || "Tiêu chuẩn"),
          description: ps.size?.description || "",
          quantity: Number(ps.quantity ?? 0),
          price: Number(ps.price ?? raw.price ?? 0),
        }))
        .filter((s) => s.name)
    : [];

  const totalSizeStock = sizeEntries.reduce((sum, s) => sum + Math.max(0, s.quantity), 0);
  const effectiveStock = sizeEntries.length > 0 ? totalSizeStock : Number(raw.quantity ?? 0);

  const positiveVariantPrices = sizeEntries.map((s) => s.price).filter((p) => p > 0);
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

  const categoryName = raw.categorie?.name || raw.categoryName || raw.category || "Thể thao";
  const categoryId = raw.categorie?.id ?? raw.categoryId ?? null;
  const brand = raw.brand?.name || raw.brand || inferBrandFromName(raw.name);

  return {
    id: raw.id,
    sku: `SS-${String(raw.id).padStart(4, "0")}`,
    name: raw.name || "Sản phẩm thể thao",
    description: raw.description || "",
    price,
    maxPrice,
    hasPriceRange: maxPrice > price,
    discountPercentage: Number(raw.discountPercentage ?? 0),
    stock: effectiveStock,
    quantity: effectiveStock,
    status: raw.status !== false,
    inStock: effectiveStock > 0 && raw.status !== false,
    category: categoryName,
    categoryId,
    brand,
    thumbnail: resolvedImages[0] || PRODUCT_PLACEHOLDER_SVG,
    alternateThumbnail: resolvedImages[1] || null,
    images: resolvedImages.length > 0 ? resolvedImages : [PRODUCT_PLACEHOLDER_SVG],
    sizes: sizeEntries.map((s) => s.name),
    sizeVariants: sizeEntries,
    attributes: Array.isArray(raw.attributes) ? raw.attributes : [],
    rating: Number(raw.rating ?? 0),
    reviews: Number(raw.reviewCount ?? 0),
  };
};

const buildCartKey = (productId, sizeName) => `${productId}__${sizeName || "Tiêu chuẩn"}`;

const ShopContext = createContext(null);

export const ShopProvider = ({ children }) => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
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

  const [appliedCoupon, setAppliedCoupon] = useState(() =>
    safeParse(STORAGE_KEYS.COUPON, null)
  );

  const [wishlistItems, setWishlistItems] = useState(() => {
    const saved = safeParse(STORAGE_KEYS.WISHLIST, []);
    return Array.isArray(saved) ? saved : [];
  });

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
      }

      if (brandRes.status === "fulfilled" && Array.isArray(brandRes.value.data)) {
        setBrands(brandRes.value.data);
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
              (item.sizeId && variants.find((v) => String(v.sizeId) === String(item.sizeId))) ||
              (item.size && variants.find((v) => v.name === item.size)) ||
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
            if (
              Number(item.price) !== Number(authoritativePrice) ||
              Number(item.stock) !== Number(authoritativeStock) ||
              Number(item.quantity) !== Number(clampedQty) ||
              item.sizeId !== resolvedSizeId
            ) {
              changed = true;
              return {
                ...item,
                name: liveProd.name,
                price: authoritativePrice,
                originalPrice: Number(liveProd.price) || authoritativePrice,
                stock: authoritativeStock,
                quantity: clampedQty,
                sizeId: resolvedSizeId,
              };
            }
            return item;
          });
          return changed ? reconciled : prev;
        });
      } else {
        const errObj = prodRes.status === "rejected" ? prodRes.reason : null;
        const status = errObj?.response?.status;
        setCatalogError(
          status
            ? `Không thể tải danh mục sản phẩm từ máy chủ (HTTP ${status}).`
            : "Không thể kết nối đến máy chủ sản phẩm. Vui lòng kiểm tra Backend API."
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
    return () => {
      abortRef.current?.abort();
    };
  }, [fetchCatalog]);

  // Persist user cart, wishlist, coupon, recently viewed
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cartItems));
    } catch {
      // ignore quota errors
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CART_SELECTED, JSON.stringify(selectedCartKeys));
    } catch {
      // ignore
    }
  }, [selectedCartKeys]);

  useEffect(() => {
    try {
      if (appliedCoupon) {
        localStorage.setItem(STORAGE_KEYS.COUPON, JSON.stringify(appliedCoupon));
      } else {
        localStorage.removeItem(STORAGE_KEYS.COUPON);
      }
    } catch {
      // ignore
    }
  }, [appliedCoupon]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(wishlistItems));
    } catch {
      // ignore
    }
  }, [wishlistItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.RECENTLY_VIEWED, JSON.stringify(recentlyViewedIds));
    } catch {
      // ignore
    }
  }, [recentlyViewedIds]);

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
    return recentlyViewedIds
      .map((id) => products.find((p) => String(p.id) === String(id)))
      .filter(Boolean);
  }, [recentlyViewedIds, products]);

  const addToCart = useCallback((product, options = {}) => {
    if (!product) return false;
    const qty = Math.max(1, Number(options.quantity) || 1);

    // Resolve chosen size variant
    const variants = Array.isArray(product.sizeVariants) ? product.sizeVariants : [];
    let chosenVariant = null;
    if (options.sizeId) {
      chosenVariant = variants.find((v) => String(v.sizeId) === String(options.sizeId));
    }
    if (!chosenVariant && (options.selectedSize || options.size)) {
      const targetName = options.selectedSize || options.size;
      chosenVariant = variants.find((v) => v.name === targetName);
    }
    if (!chosenVariant && variants.length > 0) {
      chosenVariant = variants.find((v) => v.quantity > 0) || variants[0];
    }

    const sizeName =
      chosenVariant?.name ||
      options.selectedSize ||
      options.size ||
      product.sizes?.[0] ||
      "Tiêu chuẩn";
    const sizeId = chosenVariant?.sizeId ?? options.sizeId ?? null;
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
    const cartKey = buildCartKey(product.id, sizeName);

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
          sizeId,
        };
        return updated;
      }
      return [
        ...prev,
        {
          cartKey,
          id: product.id,
          productId: product.id,
          sku: product.sku || `SS-${String(product.id).padStart(4, "0")}`,
          name: product.name,
          brand: product.brand || "StyleStore",
          category: product.category || "Thể thao",
          price: unitPrice,
          originalPrice: Number(product.price) || unitPrice,
          quantity: Math.min(maxStock, qty),
          stock: maxStock,
          size: sizeName,
          sizeId,
          image: resolveProductImage(product.thumbnail || product.images?.[0]),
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
    if (appliedCoupon && VALID_COUPONS[appliedCoupon.code]) {
      const rule = VALID_COUPONS[appliedCoupon.code];
      if (subtotal >= rule.minOrder) {
        discountPercent = rule.percent;
      }
    }
    const discountAmount = Math.round((subtotal * discountPercent) / 100);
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
      shippingFee,
      total,
      amountToFreeShipping,
    };
  }, [selectedCartItems, appliedCoupon]);

  const applyCoupon = useCallback(
    (rawCode) => {
      const normalized = (rawCode || "").trim().toUpperCase();
      if (!normalized) {
        message.warning("Vui lòng nhập mã giảm giá.");
        return { ok: false, message: "Vui lòng nhập mã giảm giá." };
      }
      const rule = VALID_COUPONS[normalized];
      if (!rule) {
        const msg = "Mã giảm giá không hợp lệ hoặc đã hết hạn.";
        message.error(msg);
        return { ok: false, message: msg };
      }
      if (cartTotals.subtotal < rule.minOrder) {
        const msg = `Mã ${rule.code} áp dụng cho đơn từ ${formatVND(rule.minOrder)}.`;
        message.warning(msg);
        return { ok: false, message: msg };
      }
      setAppliedCoupon(rule);
      message.success(`Đã áp dụng mã ${rule.code} (${rule.label})`);
      return { ok: true, coupon: rule };
    },
    [cartTotals.subtotal]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
    message.info("Đã gỡ mã giảm giá.");
  }, []);

  // Wishlist
  const isInWishlist = useCallback(
    (productId) => wishlistItems.some((item) => String(item.id) === String(productId)),
    [wishlistItems]
  );

  const toggleWishlist = useCallback((product) => {
    if (!product) return;
    setWishlistItems((prev) => {
      const exists = prev.some((item) => String(item.id) === String(product.id));
      if (exists) {
        message.info(`Đã xóa "${product.name}" khỏi danh sách yêu thích`);
        return prev.filter((item) => String(item.id) !== String(product.id));
      }
      message.success(`Đã lưu "${product.name}" vào danh sách yêu thích`);
      return [
        {
          ...product,
          thumbnail: resolveProductImage(product.thumbnail || product.images?.[0]),
        },
        ...prev,
      ];
    });
  }, []);

  const removeFromWishlist = useCallback((productId) => {
    setWishlistItems((prev) =>
      prev.filter((item) => String(item.id) !== String(productId))
    );
    message.info("Đã xóa sản phẩm khỏi danh sách yêu thích");
  }, []);

  const clearWishlist = useCallback(() => {
    setWishlistItems([]);
    message.info("Đã xóa toàn bộ danh sách yêu thích");
  }, []);

  // Real Backend Checkout submission with idempotency key
  const submitOrder = useCallback(
    async (checkoutPayload, idempotencyKey) => {
      const itemsToOrder =
        selectedCartItems.length > 0 ? selectedCartItems : cartItems;
      if (!itemsToOrder.length) {
        throw new Error("Giỏ hàng của bạn đang trống.");
      }

      const body = {
        address: [
          checkoutPayload.address,
          checkoutPayload.ward,
          checkoutPayload.district,
          checkoutPayload.province,
        ]
          .filter(Boolean)
          .join(", "),
        note: [
          checkoutPayload.fullName ? `Người nhận: ${checkoutPayload.fullName}` : "",
          checkoutPayload.phone ? `SĐT: ${checkoutPayload.phone}` : "",
          checkoutPayload.note || "",
        ]
          .filter(Boolean)
          .join(" | "),
        paymentMethod: checkoutPayload.paymentMethodLabel || checkoutPayload.paymentMethod,
        couponCode: appliedCoupon?.code || null,
        items: itemsToOrder.map((item) => ({
          productId: Number(item.productId || item.id),
          sizeId: item.sizeId ? Number(item.sizeId) : null,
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
      wishlistItems,
      wishlistCount,
      isInWishlist,
      toggleWishlist,
      removeFromWishlist,
      clearWishlist,
      submitOrder,
    ]
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
};

export const useShop = () => {
  const ctx = useContext(ShopContext);
  if (!ctx) {
    throw new Error("useShop must be used within a ShopProvider");
  }
  return ctx;
};

export default ShopContext;
