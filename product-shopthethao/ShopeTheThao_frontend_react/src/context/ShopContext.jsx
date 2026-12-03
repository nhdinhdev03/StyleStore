import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";
import { message } from "antd";
import { mockProducts, FALLBACK_PRODUCT_IMAGE } from "data/mockData";

const STORAGE_KEYS = {
  CART: "stylestore_cart_v1",
  CART_SELECTED: "stylestore_cart_selected_v1",
  COUPON: "stylestore_coupon_v1",
  WISHLIST: "stylestore_wishlist_v1",
  ORDERS: "stylestore_orders_v1",
};

export const VALID_COUPONS = {
  SPORT10: { code: "SPORT10", percent: 10, minOrder: 500000, label: "Giảm 10% đơn từ 500K" },
  GIAMGIA10: { code: "GIAMGIA10", percent: 10, minOrder: 0, label: "Giảm 10% toàn bộ đơn" },
  STYLESTORE15: { code: "STYLESTORE15", percent: 15, minOrder: 1000000, label: "Giảm 15% đơn từ 1 triệu" },
  GIAMGIA20: { code: "GIAMGIA20", percent: 20, minOrder: 1500000, label: "Giảm 20% đơn từ 1.5 triệu" },
};

export const FREE_SHIPPING_THRESHOLD = 500000;
export const STANDARD_SHIPPING_FEE = 30000;

const INITIAL_SEED_ORDERS = [
  {
    id: "SS-261128",
    orderCode: "#SS-261128",
    status: "shipping",
    date: "28/11/2026 14:20",
    createdAt: "2026-11-28T14:20:00",
    customerName: "Nguyễn Hoàng Minh",
    phone: "0909123456",
    address: "128 Nguyễn Huệ, Phường Bến Nghé, Quận 1, Hồ Chí Minh",
    paymentMethod: "Thanh toán khi nhận hàng (COD)",
    note: "Giao giờ hành chính",
    subtotal: 3932000,
    discountAmount: 393200,
    shippingFee: 0,
    total: 3538800,
    items: [
      {
        id: 1,
        name: "Giày Chạy Bộ Nike Air Zoom Pegasus 41",
        sku: "NK-PEG41-OBS",
        size: "42",
        color: "Đỏ Crimson",
        quantity: 1,
        unitPrice: 3051500,
        image: mockProducts[0].thumbnail,
      },
      {
        id: 3,
        name: "Áo Thun Tập Luyện Nike Dri-FIT ADV TechKnit",
        sku: "NK-DFIT-TEE",
        size: "L",
        color: "Đen Than",
        quantity: 1,
        unitPrice: 783200,
        image: mockProducts[2].thumbnail,
      },
    ],
    trackingSteps: [
      { status: "ordered", time: "28/11/2026 14:20", title: "Đã tiếp nhận đơn hàng" },
      { status: "processing", time: "28/11/2026 16:05", title: "Đã đóng gói tại kho TP.HCM" },
      { status: "shipping", time: "29/11/2026 08:30", title: "Đang giao đến địa chỉ nhận" },
    ],
  },
  {
    id: "SS-261115",
    orderCode: "#SS-261115",
    status: "delivered",
    date: "15/11/2026 09:45",
    createdAt: "2026-11-15T09:45:00",
    customerName: "Trần Thu Thảo",
    phone: "0912345678",
    address: "45 Lê Lợi, Phường Bến Thành, Quận 1, Hồ Chí Minh",
    paymentMethod: "Ví điện tử MoMo",
    note: "",
    subtotal: 3780000,
    discountAmount: 0,
    shippingFee: 0,
    total: 3780000,
    items: [
      {
        id: 2,
        name: "Giày Chạy Bộ Adidas Ultraboost Light Pro",
        sku: "AD-UB5-BLK",
        size: "40",
        color: "Đen Core",
        quantity: 1,
        unitPrice: 3780000,
        image: mockProducts[1].thumbnail,
      },
    ],
    trackingSteps: [
      { status: "ordered", time: "15/11/2026 09:45", title: "Đã tiếp nhận đơn hàng" },
      { status: "processing", time: "15/11/2026 11:30", title: "Đã xuất kho" },
      { status: "shipping", time: "16/11/2026 08:15", title: "Đang vận chuyển" },
      { status: "delivered", time: "17/11/2026 15:10", title: "Giao hàng thành công" },
    ],
  },
  {
    id: "SS-261029",
    orderCode: "#SS-261029",
    status: "delivered",
    date: "29/10/2026 19:10",
    createdAt: "2026-10-29T19:10:00",
    customerName: "Lê Quốc Bảo",
    phone: "0987654321",
    address: "88 Cầu Giấy, Phường Quan Hoa, Quận Cầu Giấy, Hà Nội",
    paymentMethod: "Thẻ tín dụng Visa",
    note: "Gọi trước khi giao 15 phút",
    subtotal: 2142000,
    discountAmount: 0,
    shippingFee: 0,
    total: 2142000,
    items: [
      {
        id: 6,
        name: "Quần Legging Nữ Nike One Mid-Rise 7/8",
        sku: "NK-ONE-LEG",
        size: "M",
        color: "Đen Matte",
        quantity: 1,
        unitPrice: 1150000,
        image: mockProducts[5].thumbnail,
      },
      {
        id: 10,
        name: "Balo Thể Thao Đa Năng Nike Elemental Pro 25L",
        sku: "NK-ELEM-BPK",
        size: "25L",
        color: "Đen Phối Trắng",
        quantity: 1,
        unitPrice: 891000,
        image: mockProducts[9].thumbnail,
      },
    ],
    trackingSteps: [
      { status: "ordered", time: "29/10/2026 19:10", title: "Đã tiếp nhận đơn hàng" },
      { status: "processing", time: "30/10/2026 08:30", title: "Đã xuất kho" },
      { status: "shipping", time: "31/10/2026 09:00", title: "Đang vận chuyển" },
      { status: "delivered", time: "01/11/2026 14:25", title: "Giao hàng thành công" },
    ],
  },
];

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
  const discount = product.discountPercentage ?? product.discount ?? 0;
  if (discount > 0) {
    return Math.round(product.price * (1 - discount / 100));
  }
  return product.price;
};

export const formatVND = (amount) => {
  const numeric = Number(amount) || 0;
  return `${new Intl.NumberFormat("vi-VN").format(Math.round(numeric))}₫`;
};

const buildCartKey = (productId, size, color) =>
  `${productId}__${size || "default"}__${color || "default"}`;

const ShopContext = createContext(null);

export const ShopProvider = ({ children }) => {
  const [products] = useState(mockProducts);

  const [cartItems, setCartItems] = useState(() => {
    const saved = safeParse(STORAGE_KEYS.CART, null);
    if (Array.isArray(saved)) return saved;
    // Clean legacy keys if present
    sessionStorage.removeItem("cachedCart");
    return [];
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
    const saved = safeParse(STORAGE_KEYS.WISHLIST, null);
    return Array.isArray(saved) ? saved : [mockProducts[0], mockProducts[1], mockProducts[7]];
  });

  const [orders, setOrders] = useState(() => {
    const saved = safeParse(STORAGE_KEYS.ORDERS, null);
    return Array.isArray(saved) && saved.length > 0 ? saved : INITIAL_SEED_ORDERS;
  });

  // Sync to localStorage immediately on state updates
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cartItems));
    localStorage.setItem("cartItems", JSON.stringify(cartItems));
    sessionStorage.removeItem("cachedCart");
  }, [cartItems]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CART_SELECTED, JSON.stringify(selectedCartKeys));
  }, [selectedCartKeys]);

  useEffect(() => {
    if (appliedCoupon) {
      localStorage.setItem(STORAGE_KEYS.COUPON, JSON.stringify(appliedCoupon));
    } else {
      localStorage.removeItem(STORAGE_KEYS.COUPON);
    }
  }, [appliedCoupon]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(wishlistItems));
  }, [wishlistItems]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  }, [orders]);

  const addToCart = useCallback(
    (product, options = {}) => {
      if (!product) return;
      const qty = Math.max(1, Number(options.quantity) || 1);
      const size =
        options.selectedSize ||
        options.size ||
        product.sizes?.[0] ||
        "Tiêu chuẩn";
      const rawColor =
        options.selectedColor ||
        options.color ||
        product.colors?.[0] ||
        "Tiêu chuẩn";
      const colorName = typeof rawColor === "object" ? rawColor.name : rawColor;
      const colorHex = typeof rawColor === "object" ? rawColor.hex : null;
      const unitPrice = getDiscountedPrice(product);
      const cartKey = buildCartKey(product.id, size, colorName);
      const maxStock = product.stock || 99;

      setCartItems((prev) => {
        const existingIdx = prev.findIndex((item) => item.cartKey === cartKey);
        if (existingIdx > -1) {
          const updated = [...prev];
          const nextQty = Math.min(maxStock, updated[existingIdx].quantity + qty);
          updated[existingIdx] = { ...updated[existingIdx], quantity: nextQty };
          return updated;
        }
        return [
          ...prev,
          {
            cartKey,
            id: product.id,
            sku: product.sku || `SS-${product.id}`,
            name: product.name,
            brand: product.brand || "StyleStore",
            category: product.category || "Thể thao",
            price: unitPrice,
            originalPrice: product.price,
            quantity: Math.min(maxStock, qty),
            stock: maxStock,
            size,
            color: colorName,
            colorHex,
            image: product.thumbnail || product.image || FALLBACK_PRODUCT_IMAGE,
          },
        ];
      });

      setSelectedCartKeys((prev) =>
        prev.includes(cartKey) ? prev : [...prev, cartKey]
      );

      if (!options.silent) {
        message.success(`Đã thêm "${product.name}" (Size ${size}) vào giỏ hàng`);
      }
    },
    []
  );

  const updateCartQuantity = useCallback((cartKey, nextQuantity) => {
    const parsed = Math.max(1, Number(nextQuantity) || 1);
    setCartItems((prev) =>
      prev.map((item) =>
        item.cartKey === cartKey
          ? { ...item, quantity: Math.min(item.stock || 99, parsed) }
          : item
      )
    );
  }, []);

  const removeFromCart = useCallback((cartKey) => {
    setCartItems((prev) => prev.filter((item) => item.cartKey !== cartKey));
    setSelectedCartKeys((prev) => prev.filter((k) => k !== cartKey));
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
      if (shouldSelectAll) {
        setSelectedCartKeys(cartItems.map((i) => i.cartKey));
      } else {
        setSelectedCartKeys([]);
      }
    },
    [cartItems]
  );

  const selectedCartItems = useMemo(
    () => cartItems.filter((item) => selectedCartKeys.includes(item.cartKey)),
    [cartItems, selectedCartKeys]
  );

  const cartTotals = useMemo(() => {
    const subtotal = selectedCartItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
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
    const shippingFee =
      selectedCartItems.length === 0 || afterDiscount >= FREE_SHIPPING_THRESHOLD
        ? 0
        : STANDARD_SHIPPING_FEE;
    const total = afterDiscount + shippingFee;
    const amountToFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - afterDiscount);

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
        message.warning("Vui lòng nhập mã ưu đãi");
        return false;
      }
      const rule = VALID_COUPONS[normalized];
      if (!rule) {
        message.error("Mã ưu đãi không tồn tại hoặc đã hết hạn");
        return false;
      }
      if (cartTotals.subtotal < rule.minOrder) {
        message.warning(
          `Mã ${rule.code} áp dụng cho đơn từ ${formatVND(rule.minOrder)}`
        );
        return false;
      }
      setAppliedCoupon(rule);
      message.success(`Đã áp dụng mã ${rule.code} (${rule.label})`);
      return true;
    },
    [cartTotals.subtotal]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
    message.info("Đã gỡ mã ưu đãi");
  }, []);

  // Wishlist handlers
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
          thumbnail: product.thumbnail || product.image || FALLBACK_PRODUCT_IMAGE,
          discountPercentage: product.discountPercentage ?? product.discount ?? 0,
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
    message.info("Đã làm trống danh sách yêu thích");
  }, []);

  // Order lifecycle
  const placeOrder = useCallback(
    (shippingDetails) => {
      const itemsToOrder =
        selectedCartItems.length > 0 ? selectedCartItems : cartItems;
      if (itemsToOrder.length === 0) return null;

      const now = new Date();
      const codeSuffix = String(now.getTime()).slice(-6);
      const orderId = `SS-${codeSuffix}`;
      const formattedNow = now.toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });

      const paymentLabels = {
        cod: "Thanh toán khi nhận hàng (COD)",
        card: "Thẻ tín dụng / Ghi nợ quốc tế",
        momo: "Ví điện tử (MoMo / VNPay QR)",
      };

      const newOrder = {
        id: orderId,
        orderCode: `#${orderId}`,
        status: "pending",
        date: formattedNow,
        createdAt: now.toISOString(),
        customerName: shippingDetails.fullName,
        email: shippingDetails.email,
        phone: shippingDetails.phone,
        address: [
          shippingDetails.address,
          shippingDetails.ward,
          shippingDetails.district,
          shippingDetails.province,
        ]
          .filter(Boolean)
          .join(", "),
        paymentMethod:
          paymentLabels[shippingDetails.paymentMethod] ||
          shippingDetails.paymentMethod,
        note: shippingDetails.note || "",
        subtotal: cartTotals.subtotal,
        discountAmount: cartTotals.discountAmount,
        shippingFee: cartTotals.shippingFee,
        total: cartTotals.total,
        couponCode: appliedCoupon?.code || null,
        items: itemsToOrder.map((item) => ({
          id: item.id,
          sku: item.sku,
          name: item.name,
          size: item.size,
          color: item.color,
          quantity: item.quantity,
          unitPrice: item.price,
          image: item.image,
        })),
        trackingSteps: [
          {
            status: "ordered",
            time: formattedNow,
            title: "Đơn hàng đã đặt thành công",
          },
          {
            status: "processing",
            time: formattedNow,
            title: "Hệ thống đang xác nhận & chuẩn bị hàng",
          },
        ],
      };

      setOrders((prev) => [newOrder, ...prev]);

      // Remove only ordered items from cart
      const orderedKeys = new Set(itemsToOrder.map((i) => i.cartKey));
      setCartItems((prev) => prev.filter((i) => !orderedKeys.has(i.cartKey)));
      setSelectedCartKeys((prev) => prev.filter((k) => !orderedKeys.has(k)));
      setAppliedCoupon(null);

      return newOrder;
    },
    [selectedCartItems, cartItems, cartTotals, appliedCoupon]
  );

  const cancelOrder = useCallback((orderId, reason = "Khách hàng yêu cầu hủy") => {
    const nowStr = new Date().toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              status: "cancelled",
              cancelReason: reason,
              trackingSteps: [
                ...(order.trackingSteps || []),
                {
                  status: "cancelled",
                  time: nowStr,
                  title: `Đã hủy đơn (${reason})`,
                },
              ],
            }
          : order
      )
    );
    message.success("Đã hủy đơn hàng thành công");
  }, []);

  const reorder = useCallback(
    (order) => {
      if (!order?.items?.length) return;
      order.items.forEach((item) => {
        const matched = products.find((p) => String(p.id) === String(item.id));
        addToCart(
          matched || {
            id: item.id,
            sku: item.sku,
            name: item.name,
            price: item.unitPrice || item.price,
            discountPercentage: 0,
            thumbnail: item.image || FALLBACK_PRODUCT_IMAGE,
            stock: 50,
          },
          {
            quantity: item.quantity || 1,
            selectedSize: item.size,
            selectedColor: item.color,
            silent: true,
          }
        );
      });
      message.success(`Đã thêm ${order.items.length} sản phẩm từ đơn ${order.orderCode} vào giỏ hàng`);
    },
    [products, addToCart]
  );

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
    [cartItems]
  );

  const wishlistCount = wishlistItems.length;

  const value = useMemo(
    () => ({
      products,
      cartItems,
      cartCount,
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
      orders,
      placeOrder,
      cancelOrder,
      reorder,
    }),
    [
      products,
      cartItems,
      cartCount,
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
      orders,
      placeOrder,
      cancelOrder,
      reorder,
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
