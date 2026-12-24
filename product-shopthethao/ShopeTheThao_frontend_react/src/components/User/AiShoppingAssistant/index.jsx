import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Sparkles,
  X,
  Send,
  SlidersHorizontal,
  RotateCcw,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Loader2,
  Flame,
  Clock,
  Award,
  Wallet,
} from "lucide-react";
import aiAssistantApi from "api/User/Ai/aiAssistantApi";
import { formatVND } from "context/ShopContext";
import { ProductImage } from "components/ui";
import { ROUTES } from "constants/routeConstants";

const MODE_OPTIONS = [
  { key: "all", label: "Tất cả" },
  { key: "new", label: "Hàng mới", Icon: Clock },
  { key: "bestseller", label: "Bán chạy", Icon: Flame },
  { key: "featured", label: "Nổi bật", Icon: Award },
  { key: "budget", label: "Giá tốt", Icon: Wallet },
];

const PRICE_PRESETS = [
  { key: "any", label: "Mọi giá", min: "", max: "" },
  { key: "u500", label: "Dưới 500K", min: "", max: "500000" },
  { key: "500_1500", label: "500K – 1.5TR", min: "500000", max: "1500000" },
  { key: "o1500", label: "Trên 1.5TR", min: "1500000", max: "" },
];

const QUICK_STARTERS = [
  {
    label: "Hàng mới về hôm nay",
    sub: "Các mẫu vừa cập kho mới nhất",
    prompt: "Gợi ý các sản phẩm hàng mới về đang sẵn hàng giúp mình",
    mode: "new",
    Icon: Clock,
  },
  {
    label: "Top bán chạy nhất",
    sub: "Xếp theo đơn hàng thực tế",
    prompt: "Cho mình xem top sản phẩm bán chạy nhất tại StyleStore",
    mode: "bestseller",
    Icon: Flame,
  },
  {
    label: "Sản phẩm dưới 500K",
    sub: "Đẹp, bền, tối ưu ngân sách",
    prompt: "Gợi ý sản phẩm thể thao đẹp giá dưới 500k",
    mode: "budget",
    Icon: Wallet,
  },
  {
    label: "Nổi bật & Ưu đãi",
    sub: "Giảm giá sâu, đánh giá cao",
    prompt: "Có sản phẩm nào nổi bật hoặc đang giảm giá tốt không?",
    mode: "featured",
    Icon: Award,
  },
];

const EMPTY_PREFS = {
  mode: "all",
  minPrice: "",
  maxPrice: "",
  category: "",
  brand: "",
  size: "",
  inStockOnly: true,
};

// Lightweight XSS-safe inline formatter for **bold** and *italic* text returned by Gemini
const renderFormattedText = (rawText) => {
  if (!rawText) return null;
  const parts = String(rawText).split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-[#0B0D12]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic text-[#3F3F46]">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
};

const createWelcomeMessage = () => ({
  id: "welcome",
  role: "assistant",
  text: "Xin chào! Mình là StyleStore AI — tư vấn viên mua sắm thể thao. Bạn có thể hỏi tự nhiên về hàng mới, sản phẩm bán chạy, ngân sách mong muốn (vd: \"áo dưới 500k\", \"giày từ 500k đến 1.5 triệu\") hoặc mở mục Tùy chỉnh để lọc chính xác theo danh mục, hãng và size.",
  products: [],
  suggestions: [],
  provider: null,
});

const AiShoppingAssistant = () => {
  const { pathname } = useLocation();
  const hasMobileStickyBar = pathname.startsWith("/product/") || pathname.startsWith("/cart");
  const [open, setOpen] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [prefs, setPrefs] = useState(EMPTY_PREFS);
  const [facets, setFacets] = useState({
    geminiConfigured: false,
    model: "catalog-engine",
    categories: [],
    brands: [],
    sizes: [],
    totalProducts: 0,
  });
  const [messages, setMessages] = useState([createWelcomeMessage()]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const loadedStatusRef = useRef(false);

  const loadStatus = useCallback(async () => {
    try {
      const res = await aiAssistantApi.getStatus();
      if (res?.data) {
        setFacets((prev) => ({ ...prev, ...res.data }));
        loadedStatusRef.current = true;
      }
    } catch {
      // Silently stay available — chat call will show friendly offline feedback
    }
  }, []);

  useEffect(() => {
    if (open && !loadedStatusRef.current) {
      loadStatus();
    }
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 180);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [open, loadStatus]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending, open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Listen to optional external trigger from storefront CTAs
  useEffect(() => {
    const onOpenEvent = () => setOpen(true);
    window.addEventListener("ss:open-ai-assistant", onOpenEvent);
    return () => window.removeEventListener("ss:open-ai-assistant", onOpenEvent);
  }, []);

  const buildPayloadPrefs = (overridePrefs) => {
    const p = overridePrefs || prefs;
    const minN = String(p.minPrice || "").replace(/[^\d]/g, "");
    const maxN = String(p.maxPrice || "").replace(/[^\d]/g, "");
    return {
      mode: p.mode || "all",
      minPrice: minN ? Number(minN) : null,
      maxPrice: maxN ? Number(maxN) : null,
      category: p.category || null,
      brand: p.brand || null,
      size: p.size || null,
      inStockOnly: Boolean(p.inStockOnly),
    };
  };

  const activeFilterCount =
    (prefs.mode !== "all" ? 1 : 0) +
    (prefs.minPrice || prefs.maxPrice ? 1 : 0) +
    (prefs.category ? 1 : 0) +
    (prefs.brand ? 1 : 0) +
    (prefs.size ? 1 : 0);

  const sendMessage = async (textOverride, prefsOverride = null) => {
    const text = String(textOverride !== undefined ? textOverride : input).trim();
    if (sending) return;
    if (!text && !prefsOverride) return;

    const userDisplay =
      text || "Gợi ý sản phẩm theo tùy chỉnh mình vừa chọn";

    setErrorMsg("");
    setInput("");
    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      text: userDisplay,
    };

    const nextHistory = [...messages, userMsg]
      .filter((m) => m.id !== "welcome")
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setSending(true);

    try {
      const res = await aiAssistantApi.chat({
        message: text,
        history: nextHistory,
        preferences: buildPayloadPrefs(prefsOverride),
      });
      const data = res?.data || {};
      if (data.geminiConfigured !== undefined) {
        setFacets((prev) => ({
          ...prev,
          geminiConfigured: Boolean(data.geminiConfigured),
          model: data.model || prev.model,
        }));
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: data.reply || "Mình đã lọc xong các gợi ý phù hợp nhất cho bạn.",
          products: Array.isArray(data.products) ? data.products : [],
          suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
          matchedSummary: data.matchedSummary || "",
          provider: data.provider || "catalog-engine",
        },
      ]);
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        "Đang kết nối với server... Bạn thử lại sau ít giây nhé!";
      setErrorMsg(msg);
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          text: msg,
          products: [],
          suggestions: ["Hàng mới về nhất", "Top bán chạy nhất"],
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleApplyPrefs = () => {
    setShowPrefs(false);
    const parts = [];
    const modeObj = MODE_OPTIONS.find((m) => m.key === prefs.mode);
    if (modeObj && prefs.mode !== "all") parts.push(modeObj.label);
    if (prefs.category) parts.push(prefs.category);
    if (prefs.brand) parts.push(prefs.brand);
    if (prefs.size) parts.push(`size ${prefs.size}`);
    if (prefs.minPrice && prefs.maxPrice) {
      parts.push(`từ ${formatVND(Number(prefs.minPrice))} đến ${formatVND(Number(prefs.maxPrice))}`);
    } else if (prefs.maxPrice) {
      parts.push(`dưới ${formatVND(Number(prefs.maxPrice))}`);
    } else if (prefs.minPrice) {
      parts.push(`trên ${formatVND(Number(prefs.minPrice))}`);
    }
    const summaryText = parts.length > 0 ? `Tìm giúp mình: ${parts.join(", ")}` : "Gợi ý sản phẩm nổi bật nhất hiện tại";
    sendMessage(summaryText, prefs);
  };

  const handleResetChat = () => {
    setMessages([createWelcomeMessage()]);
    setPrefs(EMPTY_PREFS);
    setErrorMsg("");
    setShowPrefs(false);
  };

  const activePresetKey =
    PRICE_PRESETS.find(
      (p) => p.min === String(prefs.minPrice || "") && p.max === String(prefs.maxPrice || "")
    )?.key || "";

  return (
    <>
      {/* Floating Launcher Button — Sharp 0px Storefront Editorial Style */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Mở trợ lý AI tư vấn sản phẩm StyleStore"
          className={`fixed right-3 sm:right-5 z-header inline-flex items-center justify-center gap-2 w-11 h-11 sm:w-auto sm:h-11 sm:px-4 bg-[#0B0D12] hover:bg-[#1E2430] text-white border border-white/20 rounded-none shadow-[0_12px_32px_-8px_rgba(11,13,18,0.55)] cursor-pointer transition-colors ${
            hasMobileStickyBar
              ? "bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-5"
              : "bottom-[max(1rem,env(safe-area-inset-bottom,0px))]"
          }`}
        >
          <span className="relative inline-flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-[#FF4D5A]" aria-hidden="true" />
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 absolute -top-1 -right-1 ss-live-dot" />
          </span>
          <span className="hidden sm:inline text-[11px] font-mono font-bold uppercase tracking-[0.12em] whitespace-nowrap">
            AI Tư vấn
          </span>
        </button>
      )}

      {/* AI Concierge Panel / Mobile Sheet */}
      <AnimatePresence>
        {open && (
          <>
            {/* Mobile backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 bg-[#0B0D12]/50 backdrop-blur-[2px] z-modal sm:hidden"
              aria-hidden="true"
            />

            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="StyleStore AI Tư vấn sản phẩm"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="fixed z-[110] inset-x-0 bottom-0 h-[92dvh] sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[440px] sm:max-w-[calc(100vw-2.5rem)] sm:h-[min(680px,calc(100dvh-2.5rem))] bg-white border border-[#0B0D12] rounded-none flex flex-col shadow-[0_24px_64px_-16px_rgba(11,13,18,0.45)] overflow-hidden"
            >
              {/* Top Obsidian Header */}
              <div className="shrink-0 bg-[#0B0D12] text-white px-4 py-3.5 flex items-center justify-between gap-2 border-b border-white/10">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 border border-white/20 bg-white/10 inline-flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4 text-[#FF4D5A]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[11.5px] sm:text-xs font-mono font-bold uppercase tracking-[0.1em] sm:tracking-[0.14em] whitespace-nowrap shrink-0">
                        StyleStore AI
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] sm:text-[9.5px] font-mono font-bold uppercase tracking-[0.05em] border whitespace-nowrap shrink-0 ${
                          facets.geminiConfigured
                            ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                            : "border-white/20 bg-white/10 text-white/75"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            facets.geminiConfigured ? "bg-emerald-400" : "bg-white/60"
                          }`}
                        />
                        {facets.geminiConfigured ? (
                          <span>Gemini Live</span>
                        ) : (
                          <>
                            <span className="sm:hidden">Catalog</span>
                            <span className="hidden sm:inline">Gợi ý thực tế</span>
                          </>
                        )}
                      </span>
                    </div>
                    <p className="text-[11px] text-white/60 m-0 mt-0.5 truncate">
                      Tư vấn {facets.totalProducts > 0 ? `${facets.totalProducts} SP` : "sản phẩm"} theo nhu cầu &amp; ngân sách
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={handleResetChat}
                    title="Làm mới cuộc trò chuyện"
                    aria-label="Làm mới cuộc trò chuyện"
                    className="w-8 h-8 bg-transparent hover:bg-white/10 text-white/75 hover:text-white border-0 inline-flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Đóng trợ lý AI"
                    className="w-8 h-8 bg-transparent hover:bg-white/10 text-white/75 hover:text-white border-0 inline-flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Custom Filter Toggle Bar */}
              <div className="shrink-0 bg-[#F6F5F2] border-b border-[#E5E5E5]">
                <div className="px-3.5 py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 overflow-x-auto ss-no-scrollbar ss-scroll-fade-r pr-6 min-w-0">
                    {MODE_OPTIONS.map(({ key, label }) => {
                      const active = prefs.mode === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            const next = { ...prefs, mode: key };
                            setPrefs(next);
                            if (key !== "all") {
                              sendMessage(`Gợi ý nhóm ${label}`, next);
                            }
                          }}
                          className={`px-2.5 py-1 text-[10.5px] font-mono font-bold uppercase tracking-[0.06em] whitespace-nowrap border rounded-none cursor-pointer transition-colors shrink-0 ${
                            active
                              ? "bg-[#0B0D12] text-white border-[#0B0D12]"
                              : "bg-white text-[#3F3F46] border-[#D4D4D8] hover:border-[#0B0D12]"
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPrefs((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[10.5px] font-mono font-bold uppercase tracking-[0.06em] border rounded-none cursor-pointer shrink-0 transition-colors ${
                      showPrefs || activeFilterCount > 0
                        ? "bg-[#C81E2B] text-white border-[#C81E2B]"
                        : "bg-white text-[#0B0D12] border-[#0B0D12]/30 hover:border-[#0B0D12]"
                    }`}
                  >
                    <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
                    <span>Lọc{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
                    {showPrefs ? (
                      <ChevronUp className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-3 h-3" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* Expandable Custom Preference Panel */}
                {showPrefs && (
                  <div className="px-3.5 pb-3.5 pt-2 border-t border-[#E5E5E5] bg-white space-y-3">
                    <div>
                      <p className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#71717A] m-0 mb-1.5">
                        Ngân sách khách muốn
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-2">
                        {PRICE_PRESETS.map((p) => (
                          <button
                            key={p.key}
                            type="button"
                            onClick={() =>
                              setPrefs((prev) => ({
                                ...prev,
                                minPrice: p.min,
                                maxPrice: p.max,
                              }))
                            }
                            className={`py-1.5 px-2 text-[11px] font-semibold border rounded-none cursor-pointer transition-colors ${
                              activePresetKey === p.key
                                ? "bg-[#0B0D12] text-white border-[#0B0D12]"
                                : "bg-[#FAFAFA] text-[#0B0D12] border-[#D4D4D8] hover:border-[#0B0D12]"
                            }`}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          min="0"
                          step="50000"
                          placeholder="Giá từ (₫)"
                          value={prefs.minPrice}
                          onChange={(e) =>
                            setPrefs((prev) => ({ ...prev, minPrice: e.target.value }))
                          }
                          className="h-9 px-2.5 text-xs font-mono border border-[#D4D4D8] bg-white text-[#0B0D12] rounded-none outline-none focus:border-[#0B0D12]"
                        />
                        <input
                          type="number"
                          min="0"
                          step="50000"
                          placeholder="Giá đến (₫)"
                          value={prefs.maxPrice}
                          onChange={(e) =>
                            setPrefs((prev) => ({ ...prev, maxPrice: e.target.value }))
                          }
                          className="h-9 px-2.5 text-xs font-mono border border-[#D4D4D8] bg-white text-[#0B0D12] rounded-none outline-none focus:border-[#0B0D12]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 min-[380px]:grid-cols-3 gap-2">
                      <select
                        aria-label="Chọn danh mục"
                        value={prefs.category}
                        onChange={(e) =>
                          setPrefs((prev) => ({ ...prev, category: e.target.value }))
                        }
                        className="h-9 px-2 text-xs border border-[#D4D4D8] bg-white text-[#0B0D12] rounded-none outline-none focus:border-[#0B0D12]"
                      >
                        <option value="">Tất cả danh mục</option>
                        {facets.categories?.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="Chọn thương hiệu"
                        value={prefs.brand}
                        onChange={(e) =>
                          setPrefs((prev) => ({ ...prev, brand: e.target.value }))
                        }
                        className="h-9 px-2 text-xs border border-[#D4D4D8] bg-white text-[#0B0D12] rounded-none outline-none focus:border-[#0B0D12]"
                      >
                        <option value="">Mọi thương hiệu</option>
                        {facets.brands?.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="Chọn size"
                        value={prefs.size}
                        onChange={(e) =>
                          setPrefs((prev) => ({ ...prev, size: e.target.value }))
                        }
                        className="h-9 px-2 text-xs border border-[#D4D4D8] bg-white text-[#0B0D12] rounded-none outline-none focus:border-[#0B0D12]"
                      >
                        <option value="">Mọi size</option>
                        {facets.sizes?.map((s) => (
                          <option key={s} value={s}>
                            Size {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <label className="inline-flex items-center gap-2 text-xs text-[#3F3F46] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={prefs.inStockOnly}
                          onChange={(e) =>
                            setPrefs((prev) => ({ ...prev, inStockOnly: e.target.checked }))
                          }
                          className="accent-[#0B0D12] w-3.5 h-3.5"
                        />
                        <span>Chỉ hiện hàng còn sẵn</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPrefs(EMPTY_PREFS)}
                          className="h-8 px-2.5 text-[11px] font-semibold bg-white border border-[#D4D4D8] text-[#52525B] hover:border-[#0B0D12] rounded-none cursor-pointer"
                        >
                          Xóa lọc
                        </button>
                        <button
                          type="button"
                          onClick={handleApplyPrefs}
                          className="h-8 px-3 text-[11px] font-mono font-bold uppercase tracking-[0.06em] bg-[#0B0D12] hover:bg-[#1E2430] text-white border-0 rounded-none cursor-pointer"
                        >
                          Gợi ý ngay →
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Message Feed */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 py-4 space-y-4 bg-white">
                {messages.map((msg) => {
                  const isUser = msg.role === "user";
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col gap-2 ${isUser ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`max-w-[90%] px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-line ${
                          isUser
                            ? "bg-[#0B0D12] text-white"
                            : msg.isError
                            ? "bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B]"
                            : "bg-[#F6F5F2] border border-[#E4E4E7] text-[#0B0D12]"
                        }`}
                      >
                        {msg.matchedSummary && (
                          <div className="text-[10px] font-mono font-bold uppercase tracking-[0.08em] text-[#71717A] mb-1 pb-1 border-b border-[#E4E4E7]">
                            {msg.matchedSummary}
                          </div>
                        )}
                        {isUser ? msg.text : renderFormattedText(msg.text)}
                      </div>

                      {/* Real DB Product Recommendations */}
                      {!isUser && Array.isArray(msg.products) && msg.products.length > 0 && (
                        <div className="w-full grid grid-cols-2 gap-2">
                          {msg.products.map((p) => (
                            <Link
                              key={p.id}
                              to={ROUTES.SHOP.DETAILS(p.id)}
                              onClick={() => {
                                if (window.innerWidth < 640) setOpen(false);
                              }}
                              className="group border border-[#E4E4E7] hover:border-[#0B0D12] bg-white rounded-none overflow-hidden flex flex-col no-underline transition-colors"
                            >
                              <div className="relative aspect-square bg-[#F5F5F5] overflow-hidden">
                                <ProductImage
                                  src={p.thumbnail}
                                  alt={p.name}
                                  className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                                />
                                {p.badge && (
                                  <span
                                    className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase tracking-[0.05em] ${
                                      p.badge.startsWith("-") || p.badge === "BÁN CHẠY"
                                        ? "bg-[#C81E2B] text-white"
                                        : "bg-[#0B0D12] text-white"
                                    }`}
                                  >
                                    {p.badge}
                                  </span>
                                )}
                              </div>
                              <div className="p-2 flex flex-col gap-1 flex-1 min-w-0">
                                <p className="text-[11.5px] font-semibold text-[#0B0D12] leading-snug line-clamp-2 m-0">
                                  {p.name}
                                </p>
                                <div className="flex items-center gap-1.5 text-[10px] text-[#71717A]">
                                  <span className="truncate">{p.brand || p.category}</span>
                                  {p.soldCount > 0 && (
                                    <span className="font-mono shrink-0">· Đã bán {p.soldCount}</span>
                                  )}
                                </div>
                                {Array.isArray(p.colors) && p.colors.length > 0 && (
                                  <div className="flex items-center gap-1 pt-0.5">
                                    {p.colors.slice(0, 4).map((col, ci) => (
                                      <span
                                        key={`${p.id}-c-${ci}`}
                                        title={col.name}
                                        style={{ backgroundColor: col.hex || "#18181b" }}
                                        className="w-2.5 h-2.5 border border-black/20 shrink-0"
                                      />
                                    ))}
                                  </div>
                                )}
                                <div className="mt-auto pt-1 flex items-center justify-between gap-1">
                                  <div className="min-w-0">
                                    <span className="block text-[12px] font-mono font-bold text-[#0B0D12] tabular-nums leading-none">
                                      {formatVND(p.price)}
                                    </span>
                                    {p.compareAtPrice && p.compareAtPrice > p.price && (
                                      <span className="block text-[10px] font-mono text-[#A1A1AA] line-through tabular-nums mt-0.5">
                                        {formatVND(p.compareAtPrice)}
                                      </span>
                                    )}
                                  </div>
                                  <ArrowUpRight className="w-3.5 h-3.5 text-[#71717A] group-hover:text-[#0B0D12] shrink-0" />
                                </div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}

                      {/* Follow-up Suggestion Chips */}
                      {!isUser && Array.isArray(msg.suggestions) && msg.suggestions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {msg.suggestions.map((s) => (
                            <button
                              key={s}
                              type="button"
                              disabled={sending}
                              onClick={() => sendMessage(s)}
                              className="px-2.5 py-1 text-[11px] font-medium bg-white border border-[#D4D4D8] hover:border-[#0B0D12] hover:bg-[#F6F5F2] text-[#0B0D12] rounded-none cursor-pointer transition-colors"
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Initial Quick Starter Cards */}
                {messages.length === 1 && !sending && (
                  <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2 pt-1">
                    {QUICK_STARTERS.map(({ label, sub, prompt, mode, Icon }) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => {
                          const next = { ...prefs, mode };
                          setPrefs(next);
                          sendMessage(prompt, next);
                        }}
                        className="text-left p-3 border border-[#E4E4E7] hover:border-[#0B0D12] bg-[#FAFAFA] hover:bg-white rounded-none cursor-pointer transition-colors flex flex-col gap-1"
                      >
                        <Icon className="w-4 h-4 text-[#C81E2B]" aria-hidden="true" />
                        <span className="text-xs font-bold text-[#0B0D12]">{label}</span>
                        <span className="text-[11px] text-[#71717A] leading-snug">{sub}</span>
                      </button>
                    ))}
                  </div>
                )}

                {sending && (
                  <div className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-[#F6F5F2] border border-[#E4E4E7] text-xs font-medium text-[#52525B]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0B0D12]" />
                    <span>
                      {facets.geminiConfigured
                        ? "Gemini AI đang phân tích & chọn sản phẩm..."
                        : "Đang tìm sản phẩm phù hợp nhất..."}
                    </span>
                  </div>
                )}

                {errorMsg && (
                  <p className="text-[11px] text-[#B91C1C] m-0 sr-only">{errorMsg}</p>
                )}

                <div ref={endRef} />
              </div>

              {/* Input Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="shrink-0 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] border-t border-[#E4E4E7] bg-[#FAFAFA] flex items-center gap-2"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={sending}
                  placeholder="Hỏi: áo chạy bộ dưới 500k, size L..."
                  className="flex-1 min-w-0 h-10 px-3 text-[13px] bg-white border border-[#D4D4D8] focus:border-[#0B0D12] rounded-none outline-none text-[#0B0D12] placeholder:text-[#A1A1AA]"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  aria-label="Gửi tin nhắn"
                  className="h-10 w-10 bg-[#0B0D12] hover:bg-[#1E2430] disabled:opacity-40 text-white border-0 rounded-none inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default AiShoppingAssistant;
