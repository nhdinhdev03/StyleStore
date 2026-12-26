/**
 * Shared order & payment metadata, label formatters, and numeric ID parser.
 * Single source of truth across Storefront (Payment, Orders, Checkorders) and Admin.
 */

export const PAYMENT_METHOD_LABELS = {
  BANK_TRANSFER: "Ngân hàng / VietQR",
  SEPAY_PG: "Cổng SePay (VietQR / Thẻ)",
  SEPAY: "VietQR (SePay)",
  CARD: "Thẻ quốc tế",
  PAYOS: "payOS / VietQR",
  VNPAY: "VNPay",
  ZALOPAY: "ZaloPay",
  COD: "Tiền mặt (COD)",
};

const LEGACY_PAYMENT_METHOD_LABELS = {
  MOMO: "Ví điện tử (ngừng hỗ trợ)",
};

export const PAYMENT_PROVIDER_LABELS = {
  SEPAY: "SePay VietQR",
  SEPAY_PG: "Cổng SePay",
  MOCK_SANDBOX: "Giả lập nội bộ",
  BANK_TRANSFER: "Chuyển khoản NH",
  COD: "Tiền mặt (COD)",
  MOMO: "Ví điện tử (ngừng hỗ trợ)",
};

export const PAYMENT_EVENT_LABELS = {
  CREATED: "Khởi tạo giao dịch",
  PAID: "Đã thanh toán",
  CANCELLED: "Đã hủy giao dịch",
  ORDER_CANCELLED_REVIEW: "Đơn hủy — cần kiểm tra giao dịch",
  FAILED: "Thanh toán thất bại",
  FAILED_IGNORED: "Bỏ qua giao dịch thất bại",
  IGNORED_OUTBOUND: "Bỏ qua giao dịch tiền ra",
  CURRENCY_MISMATCH: "Sai loại tiền tệ",
  UNMATCHED_CODE: "Không khớp mã thanh toán",
  UNKNOWN_PAYMENT: "Mã thanh toán không tồn tại",
  DUPLICATE_TX_IGNORED: "Bỏ qua mã giao dịch trùng",
  DUPLICATE_IGNORED: "Bỏ qua callback lặp",
  AMOUNT_MISMATCH: "Lệch số tiền",
  LATE_PAYMENT_REVIEW: "Tiền về muộn — cần kiểm tra",
  SANDBOX_FAILED: "Giả lập thất bại",
  SANDBOX_EXPIRED: "Giả lập hết hạn",
  RECONCILED: "Đã đối soát",
  REFUNDED: "Đã hoàn tiền",
  EXPIRED: "Hết hạn thanh toán",
};

export const ORDER_STATUS_META = {
  PENDING: { label: "Chờ xác nhận", color: "gold" },
  CONFIRMED: { label: "Đã xác nhận", color: "cyan" },
  SHIPPING: { label: "Đang giao hàng", color: "blue" },
  DELIVERED: { label: "Đã giao hàng", color: "green" },
  CANCELLED: { label: "Đã hủy", color: "red" },
  RETURNED: { label: "Đã hoàn trả", color: "default" },
};

export const PAYMENT_STATUS_META = {
  PAID: { label: "Đã thanh toán", color: "green", dot: "bg-[#10B981]", text: "text-[#047857]" },
  COMPLETED: { label: "Đã thanh toán", color: "green", dot: "bg-[#10B981]", text: "text-[#047857]" },
  SUCCESS: { label: "Đã thanh toán", color: "green", dot: "bg-[#10B981]", text: "text-[#047857]" },
  PROCESSING: { label: "Chờ đối soát", color: "orange", dot: "bg-[#D97706]", text: "text-[#B45309]" },
  UNPAID: { label: "Thu khi giao", color: "gold", dot: "bg-[#94A3B8]", text: "text-[#71717a]" },
  PENDING: { label: "Chờ thanh toán", color: "orange", dot: "bg-[#D97706]", text: "text-[#B45309]" },
  FAILED: { label: "Thanh toán thất bại", color: "red", dot: "bg-[#DC2626]", text: "text-[#B91C1C]" },
  EXPIRED: { label: "Hết hạn thanh toán", color: "volcano", dot: "bg-[#EA580C]", text: "text-[#C2410C]" },
  CANCELLED: { label: "Đã hủy", color: "default", dot: "bg-[#94A3B8]", text: "text-[#71717a]" },
  REFUNDED: { label: "Đã hoàn tiền", color: "purple", dot: "bg-[#7C3AED]", text: "text-[#6D28D9]" },
};

export const isCodMethod = (raw) => {
  const m = String(raw || "COD").trim().toUpperCase();
  return m === "COD" || m === "TIỀN MẶT" || m === "CASH";
};

export const getPaymentMethodLabel = (raw) => {
  const key = String(raw || "COD").trim().toUpperCase();
  if (isCodMethod(key)) return PAYMENT_METHOD_LABELS.COD;
  return (
    PAYMENT_METHOD_LABELS[key] ||
    LEGACY_PAYMENT_METHOD_LABELS[key] ||
    key ||
    "Khác"
  );
};

export const getPaymentProviderLabel = (raw) => {
  const key = String(raw || "").trim().toUpperCase();
  if (!key) return "—";
  return PAYMENT_PROVIDER_LABELS[key] || key;
};

export const getPaymentEventLabel = (raw) => {
  const key = String(raw || "").trim().toUpperCase();
  if (!key) return "—";
  return PAYMENT_EVENT_LABELS[key] || key;
};

export const getPaymentStatusMeta = (raw, isCod = false) => {
  const key = String(raw || "").trim().toUpperCase();
  if (key === "PENDING" && isCod) {
    return { label: "Thu khi giao", color: "gold", dot: "bg-[#D97706]", text: "text-[#B45309]" };
  }
  if (key === "UNPAID" && !isCod) {
    return { label: "Chưa thanh toán", color: "orange", dot: "bg-[#94A3B8]", text: "text-[#71717a]" };
  }
  return PAYMENT_STATUS_META[key] || PAYMENT_STATUS_META.PENDING;
};

/** Parses numeric invoice ID safely from `#12`, `#INV-00012`, or `12`. */
export const parseInvoiceNumericId = (raw) => {
  if (raw === null || raw === undefined) return null;
  const digits = String(raw).replace(/[^0-9]/g, "");
  if (!digits) return null;
  const parsed = parseInt(digits, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

/** Fetches all pages from a paginated invoice endpoint (capped safely to prevent runaway loops). */
export const fetchAllInvoicePages = async (axiosClient, endpoint, limit = 100, maxPages = 10) => {
  const firstRes = await axiosClient.get(`${endpoint}?page=1&limit=${limit}`);
  const firstItems = Array.isArray(firstRes?.data?.data) ? firstRes.data.data : [];
  const totalItems = Number(firstRes?.data?.totalItems ?? firstItems.length);
  const totalPages = Math.min(
    maxPages,
    Math.max(1, Number(firstRes?.data?.totalPages ?? Math.ceil(totalItems / limit)))
  );
  if (totalPages <= 1) {
    return { items: firstItems, totalItems };
  }
  const restPromises = [];
  for (let p = 2; p <= totalPages; p += 1) {
    restPromises.push(axiosClient.get(`${endpoint}?page=${p}&limit=${limit}`));
  }
  const restResults = await Promise.allSettled(restPromises);
  const items = [...firstItems];
  restResults.forEach((r) => {
    if (r.status === "fulfilled" && Array.isArray(r.value?.data?.data)) {
      items.push(...r.value.data.data);
    }
  });
  return { items, totalItems };
};
