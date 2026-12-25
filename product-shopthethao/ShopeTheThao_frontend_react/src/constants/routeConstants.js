export const ADMIN_PREFIX = "admin";

/**
 * Validates that a redirect target is strictly a safe same-origin relative path
 * (blocks external URLs, protocol-relative URLs, backslashes, and control characters).
 */
export function sanitizeRedirectPath(raw, fallback = "/") {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (
    !trimmed ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /[\u0000-\u001F\u007F]/.test(trimmed) ||
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
  ) {
    return fallback;
  }
  return trimmed;
}

/**
 * Validates numeric product route IDs before issuing API calls.
 */
export function isValidProductId(id) {
  return /^\d+$/.test(String(id || "").trim());
}

export const ROUTES = {
  HOME: "/",
  SHOP: {
    PRODUCTS: "/products",
    BY_CATEGORY: (slug) => `/products?category=${encodeURIComponent(slug)}`,
    BY_BRAND: (brand) => `/products?brand=${encodeURIComponent(brand)}`,
    BY_FILTER: (filter) => `/products?filter=${encodeURIComponent(filter)}`,
    SEARCH: (query) => `/products?q=${encodeURIComponent(query)}`,
    DETAILS: (productId) => `/product/${encodeURIComponent(String(productId ?? ""))}`,
  },
  USER: {
    PROFILE: "/account/profile",
    WISHLIST: "/wishlist",
    ORDERHISTORY: "/account/order-history",
    CART: "/cart",
    CHECKOUT: "/checkout",
    PAYMENT: (invoiceId) => `/payment/${encodeURIComponent(String(invoiceId ?? ""))}`,
    PAYMENT_PATTERN: "/payment/:invoiceId",
    PAYMENT_RETURN: "/payment/return",
    ORDERS: "/account/orders",
  },
  AUTH: {
    LOGIN: "/login",
    OTP: "/verify-otp",
    OAUTH2_REDIRECT: "/oauth2/redirect",
  },
  ERROR: {
    FORBIDDEN: "/403",
    NOT_FOUND: "/404",
  },
};

export const ADMIN_ROUTES = {
  PORTAL: `/${ADMIN_PREFIX}`,
  CATALOG: {
    PRODUCTS: `/${ADMIN_PREFIX}/products`,
    CATEGORIES: `/${ADMIN_PREFIX}/categories`,
    ATTRIBUTES: `/${ADMIN_PREFIX}/product-attributes`,
    PRODUCT_SIZES: `/${ADMIN_PREFIX}/product-variants`,
  },
  INVENTORY: {
    SIZES: `/${ADMIN_PREFIX}/inventory/sizes`,
    BRANDS: `/${ADMIN_PREFIX}/inventory/brands`,
    SUPPLIERS: `/${ADMIN_PREFIX}/inventory/suppliers`,
    STOCK_RECEIPTS: `/${ADMIN_PREFIX}/inventory/stock-receipts`,
  },
  USERS: {
    ACCOUNTS: `/${ADMIN_PREFIX}/users`,
    STAFF: `/${ADMIN_PREFIX}/staff`,
    ACCOUNTSLOCK: `/${ADMIN_PREFIX}/users/locked`,
    ROLES: `/${ADMIN_PREFIX}/roles`,
    HISTORY: `/${ADMIN_PREFIX}/activity-logs`,
    COMMENTS: `/${ADMIN_PREFIX}/comments`,
    TRASH: `/${ADMIN_PREFIX}/trash`,
  },
  INVOICES: {
    LIST: `/${ADMIN_PREFIX}/orders`,
    DETAILS: `/${ADMIN_PREFIX}/orders/details`,
    VOUCHERS: `/${ADMIN_PREFIX}/vouchers`,
    ANNOUNCEMENTS: `/${ADMIN_PREFIX}/announcements`,
    HERO_SLIDES: `/${ADMIN_PREFIX}/hero-slides`,
    MOTION_SHOWCASE: `/${ADMIN_PREFIX}/motion-showcase`,
  },
  ANALYTICS: {
    CHARTS: `/${ADMIN_PREFIX}/analytics`,
    VERIFICATION: `/${ADMIN_PREFIX}/verification`,
  },
};
