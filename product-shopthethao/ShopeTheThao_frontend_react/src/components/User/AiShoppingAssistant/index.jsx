import React, { useCallback, useEffect, useId, useRef, useState } from "react";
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
  Maximize2,
  Minimize2,
  Flame,
  Clock,
  Award,
  Wallet,
} from "lucide-react";
import aiAssistantApi from "api/User/Ai/aiAssistantApi";
import { formatVND } from "context/ShopContext";
import { ProductImage } from "components/ui";
import { ROUTES } from "constants/routeConstants";
import { lockScroll, unlockScroll } from "utils/scrollLock";

const MODE_OPTIONS = [
  { key: "all", label: "Tất cả" },
  { key: "new", label: "Mới về" },
  { key: "bestseller", label: "Bán chạy" },
  { key: "featured", label: "Nổi bật" },
  { key: "budget", label: "Giá tốt" },
];

const PRICE_PRESETS = [
  { key: "any", label: "Mọi giá", min: "", max: "" },
  { key: "u500", label: "Dưới 500K", min: "", max: "500000" },
  { key: "500_1500", label: "500K – 1.5TR", min: "500000", max: "1500000" },
  { key: "o1500", label: "Trên 1.5TR", min: "1500000", max: "" },
];

const QUICK_STARTERS = [
  {
    label: "Hàng mới về",
    sub: "Mẫu vừa cập kho mới nhất",
    prompt: "Gợi ý các sản phẩm hàng mới về đang sẵn hàng giúp mình",
    mode: "new",
    Icon: Clock,
  },
  {
    label: "Bán chạy nhất",
    sub: "Xếp theo đơn hàng thực tế",
    prompt: "Cho mình xem top sản phẩm bán chạy nhất tại StyleStore",
    mode: "bestseller",
    Icon: Flame,
  },
  {
    label: "Dưới 500K",
    sub: "Đẹp, bền, hợp ngân sách",
    prompt: "Gợi ý sản phẩm thể thao đẹp giá dưới 500k",
    mode: "budget",
    Icon: Wallet,
  },
  {
    label: "Nổi bật & Ưu đãi",
    sub: "Giảm giá tốt, đánh giá cao",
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

// Lightweight XSS-safe inline formatter for **bold** and *italic* text
const renderInlineMarkdown = (text) => {
  if (!text) return null;
  const parts = String(text).split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g);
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

// Block-level formatter rendering clean paragraphs & crisp square-bullet lists
const renderMessageContent = (rawText) => {
  if (!rawText) return null;
  const lines = String(rawText).replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let listItems = [];

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push({ type: "list", items: listItems });
      listItems = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }
    const bulletMatch = line.match(/^(?:[-•*]|\d+\.)\s+(.*)$/);
    if (bulletMatch) {
      listItems.push(bulletMatch[1]);
    } else {
      flushList();
      blocks.push({ type: "para", text: line });
    }
  }
  flushList();

  return (
    <div className="space-y-2">
      {blocks.map((block, bIdx) => {
        if (block.type === "list") {
          return (
            <ul key={bIdx} className="space-y-1.5 m-0 p-0 list-none">
              {block.items.map((item, iIdx) => (
                <li key={iIdx} className="flex items-start gap-2 leading-relaxed">
                  <span
                    className="w-1.5 h-1.5 bg-[#C81E2B] shrink-0 mt-[0.48rem]"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">{renderInlineMarkdown(item)}</span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={bIdx} className="m-0 leading-relaxed break-words">
            {renderInlineMarkdown(block.text)}
          </p>
        );
      })}
    </div>
  );
};

const createWelcomeMessage = () => ({
  id: "welcome",
  role: "assistant",
  text:
    "Xin chào! Mình là StyleStore AI — trợ lý tư vấn mua sắm thể thao.\n" +
    "Bạn có thể hỏi tự nhiên về hàng mới, mẫu bán chạy, ngân sách mong muốn (vd: \"áo dưới 500k\", \"giày từ 500k đến 1.5 triệu\") hoặc mở nút **Lọc** để chọn nhanh theo danh mục, hãng và size.",
  products: [],
  suggestions: [],
});

const AiShoppingAssistant = () => {
  const { pathname } = useLocation();
  const hasMobileStickyBar = pathname.startsWith("/product/") || pathname.startsWith("/cart");
  const filterPrefixId = useId();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [prefs, setPrefs] = useState(EMPTY_PREFS);
  const [facets, setFacets] = useState({
    categories: [],
    brands: [],
    sizes: [],
    totalProducts: 0,
  });
  const [messages, setMessages] = useState([createWelcomeMessage()]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);
  const lastAssistantRef = useRef(null);
  const inputRef = useRef(null);
  const loadedStatusRef = useRef(false);
  const [textareaScrollable, setTextareaScrollable] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      const res = await aiAssistantApi.getStatus();
      if (res?.data) {
        const { categories, brands, sizes, totalProducts } = res.data;
        setFacets({
          categories: Array.isArray(categories) ? categories : [],
          brands: Array.isArray(brands) ? brands : [],
          sizes: Array.isArray(sizes) ? sizes : [],
          totalProducts: Number(totalProducts) || 0,
        });
        loadedStatusRef.current = true;
      }
    } catch {
      // Silently stay available — chat call will show friendly feedback
    }
  }, []);

  useEffect(() => {
    if (open && !loadedStatusRef.current) {
      loadStatus();
    }
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 200);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [open, loadStatus]);

  // Prevent background page scroll on mobile while full-screen chat is open (ref-counted)
  useEffect(() => {
    if (!open || window.innerWidth >= 640) return undefined;
    lockScroll();
    return () => unlockScroll();
  }, [open]);

  // Auto-resize composer textarea cleanly up to 96px without phantom scrollbar on single-line placeholder
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    const nextH = Math.min(el.scrollHeight, 96);
    el.style.height = `${nextH}px`;
    setTextareaScrollable(el.scrollHeight > 96);
  }, [input, open]);

  useEffect(() => {
    const last = messages[messages.length - 1];
    if (!open) return;
    if (!sending && last?.role === "assistant" && Array.isArray(last.products) && last.products.length > 0 && lastAssistantRef.current) {
      lastAssistantRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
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

  const sendMessage = async (textOverride, prefsOverride = null, requestType = "chat") => {
    const text = String(textOverride !== undefined ? textOverride : input).trim();
    if (sending) return;
    if (!text && !prefsOverride) return;

    const userDisplay = text || "Gợi ý sản phẩm theo tùy chỉnh mình vừa chọn";

    setInput("");
    if (inputRef.current) inputRef.current.style.height = "auto";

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
        requestType,
        history: nextHistory,
        preferences: buildPayloadPrefs(prefsOverride),
      });
      const data = res?.data || {};
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: data.reply || "Mình đã lọc xong các gợi ý phù hợp nhất cho bạn.",
          products: Array.isArray(data.products) ? data.products : [],
          suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
          matchedSummary: data.matchedSummary || "",
        },
      ]);
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        "Đang kết nối với server... Bạn thử lại sau ít giây nhé!";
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
    const summaryText =
      parts.length > 0
        ? `Tìm giúp mình: ${parts.join(", ")}`
        : "Gợi ý sản phẩm nổi bật nhất hiện tại";
    sendMessage(summaryText, prefs, "filter");
  };

  const handleResetChat = () => {
    setMessages([createWelcomeMessage()]);
    setPrefs(EMPTY_PREFS);
    setShowPrefs(false);
    setInput("");
  };

  const activePresetKey =
    PRICE_PRESETS.find(
      (p) => p.min === String(prefs.minPrice || "") && p.max === String(prefs.maxPrice || "")
    )?.key || "";

  const productGridClass = expanded
    ? "w-full grid grid-cols-2 md:grid-cols-3 gap-2.5"
    : "w-full grid grid-cols-2 gap-2";

  return (
    <>
      {/* Floating Launcher — Sharp 0px Storefront Style, stacked above BackToTop / below Modals */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Mở trợ lý mua sắm StyleStore AI"
          className={`fixed right-3 sm:right-5 z-sticky inline-flex items-center justify-center gap-2 w-11 h-11 sm:w-auto sm:h-11 sm:px-4 bg-[#0B0D12] hover:bg-[#1B202B] text-white border border-white/25 hover:border-white/50 rounded-none shadow-[0_12px_32px_-8px_rgba(11,13,18,0.55)] cursor-pointer transition-all duration-200 ${
            hasMobileStickyBar
              ? "bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-5"
              : "bottom-[max(1rem,env(safe-area-inset-bottom,0px))]"
          }`}
        >
          <span className="relative inline-flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-[#FF4D5A]" aria-hidden="true" />
            <span
              data-keep-round="true"
              className="w-1.5 h-1.5 rounded-full bg-emerald-400 absolute -top-1 -right-1 ss-live-dot"
              aria-hidden="true"
            />
          </span>
          <span className="hidden sm:inline text-[11px] font-mono font-bold uppercase tracking-[0.12em] whitespace-nowrap">
        StyleStore AI
          </span>
        </button>
      )}

      {/* Responsive Chat Panel: Full-screen on mobile (<640px), docked on tablet/desktop, expandable on md+ */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 bg-[#0B0D12]/45 backdrop-blur-[2px] z-[104] hidden sm:block md:hidden"
              aria-hidden="true"
            />

            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="StyleStore AI Tư vấn sản phẩm"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className={`fixed z-[105] bg-white rounded-none flex flex-col overflow-hidden transition-[transform,opacity] duration-200 ease-out ${
                expanded
                  ? "inset-0 h-[100dvh] w-full border-0 sm:inset-auto sm:right-4 sm:bottom-4 sm:w-[min(740px,calc(100vw-2rem))] sm:h-[min(820px,calc(100dvh-2rem))] sm:border sm:border-[#0B0D12] sm:shadow-[0_28px_72px_-16px_rgba(11,13,18,0.48)]"
                  : "inset-0 h-[100dvh] w-full border-0 sm:inset-auto sm:right-4 lg:right-5 sm:bottom-4 lg:bottom-5 sm:w-[min(468px,calc(100vw-2rem))] sm:h-[min(690px,calc(100dvh-2rem))] [@media(max-height:560px)]:sm:bottom-2 [@media(max-height:560px)]:sm:h-[calc(100dvh-1rem)] sm:border sm:border-[#0B0D12] sm:shadow-[0_24px_64px_-16px_rgba(11,13,18,0.42)]"
              }`}
            >
              {/* Header — Clean brand identity, NO model name shown */}
              <header className="shrink-0 bg-[#0B0D12] text-white px-3.5 sm:px-4 pt-[max(0.8rem,env(safe-area-inset-top,0px))] pb-3 sm:py-3.5 flex items-center justify-between gap-2 border-b border-white/10">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 border border-white/20 bg-white/10 inline-flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4 text-[#FF4D5A]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[12px] font-mono font-bold uppercase tracking-[0.12em] whitespace-nowrap">
                        StyleStore AI
                      </span>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9.5px] font-mono font-semibold uppercase tracking-[0.06em] border border-emerald-400/40 bg-emerald-500/15 text-emerald-300 whitespace-nowrap shrink-0">
                        <span
                          data-keep-round="true"
                          className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 ss-live-dot"
                          aria-hidden="true"
                        />
                        <span>Trực tuyến</span>
                      </span>
                    </div>
                    <p className="text-[11px] text-white/65 m-0 mt-0.5 truncate">
                      {facets.totalProducts > 0
                        ? `Tư vấn ${facets.totalProducts} sản phẩm · Size & ngân sách`
                        : "Chọn nhanh mẫu, size & ngân sách"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setExpanded((v) => !v)}
                    title={expanded ? "Thu gọn cửa sổ" : "Mở rộng cửa sổ"}
                    aria-label={expanded ? "Thu gọn cửa sổ chat" : "Mở rộng cửa sổ chat"}
                    className="hidden md:inline-flex w-9 h-9 bg-transparent hover:bg-white/10 text-white/75 hover:text-white border-0 items-center justify-center cursor-pointer transition-colors"
                  >
                    {expanded ? (
                      <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetChat}
                    title="Làm mới cuộc trò chuyện"
                    aria-label="Làm mới cuộc trò chuyện"
                    className="w-9 h-9 bg-transparent hover:bg-white/10 text-white/75 hover:text-white border-0 inline-flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Đóng trợ lý"
                    className="w-9 h-9 bg-transparent hover:bg-white/10 text-white/75 hover:text-white border-0 inline-flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </header>

              {/* Mode Strip + Separated Pinned Filter Toggle */}
              <div className="shrink-0 bg-[#F6F5F2] border-b border-[#E5E5E5]">
                <div className="px-3 sm:px-3.5 py-2 flex items-center gap-2">
                  <div className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto ss-no-scrollbar pr-1">
                    {MODE_OPTIONS.map(({ key, label }) => {
                      const active = prefs.mode === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={(e) => {
                            e.currentTarget.scrollIntoView({
                              behavior: "smooth",
                              inline: "nearest",
                              block: "nearest",
                            });
                            const next = { ...prefs, mode: key };
                            setPrefs(next);
                            if (key !== "all") {
                              sendMessage(`Gợi ý nhóm ${label}`, next, "filter");
                            }
                          }}
                          className={`px-2 py-1 text-[10px] sm:text-[10.5px] font-mono font-bold uppercase tracking-[0.02em] whitespace-nowrap border rounded-none cursor-pointer transition-colors shrink-0 ${
                            active
                              ? "bg-[#0B0D12] text-white border-[#0B0D12]"
                              : "bg-white text-[#3F3F46] border-[#D4D4D8] hover:border-[#0B0D12] hover:text-[#0B0D12]"
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="shrink-0 pl-2 border-l border-[#D4D4D8] bg-[#F6F5F2]">
                    <button
                      type="button"
                      onClick={() => setShowPrefs((v) => !v)}
                      aria-expanded={showPrefs}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-[10.5px] font-mono font-bold uppercase tracking-[0.05em] border rounded-none cursor-pointer transition-colors whitespace-nowrap ${
                        showPrefs || activeFilterCount > 0
                          ? "bg-[#C81E2B] text-white border-[#C81E2B]"
                          : "bg-white text-[#0B0D12] border-[#0B0D12]/35 hover:border-[#0B0D12]"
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
                </div>

                {/* Expandable Custom Filter Panel (scrollable on short screens) */}
                {showPrefs && (
                  <div className="max-h-[45dvh] overflow-y-auto ss-scrollbar px-3.5 pb-3.5 pt-2.5 border-t border-[#E5E5E5] bg-white space-y-3">
                    <div>
                      <p className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#71717A] m-0 mb-1.5">
                        Ngân sách mong muốn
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
                        <div>
                          <label
                            htmlFor={`${filterPrefixId}-min`}
                            className="block text-[10px] font-medium text-[#52525B] mb-1"
                          >
                            Giá từ (₫)
                          </label>
                          <input
                            id={`${filterPrefixId}-min`}
                            type="number"
                            min="0"
                            step="50000"
                            placeholder="0"
                            value={prefs.minPrice}
                            onChange={(e) =>
                              setPrefs((prev) => ({ ...prev, minPrice: e.target.value }))
                            }
                            className="w-full h-9 px-2.5 text-xs font-mono border border-[#D4D4D8] bg-white text-[#0B0D12] rounded-none outline-none focus:border-[#0B0D12]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`${filterPrefixId}-max`}
                            className="block text-[10px] font-medium text-[#52525B] mb-1"
                          >
                            Giá đến (₫)
                          </label>
                          <input
                            id={`${filterPrefixId}-max`}
                            type="number"
                            min="0"
                            step="50000"
                            placeholder="Không giới hạn"
                            value={prefs.maxPrice}
                            onChange={(e) =>
                              setPrefs((prev) => ({ ...prev, maxPrice: e.target.value }))
                            }
                            className="w-full h-9 px-2.5 text-xs font-mono border border-[#D4D4D8] bg-white text-[#0B0D12] rounded-none outline-none focus:border-[#0B0D12]"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 min-[380px]:grid-cols-3 gap-2">
                      <div>
                        <label
                          htmlFor={`${filterPrefixId}-cat`}
                          className="block text-[10px] font-medium text-[#52525B] mb-1"
                        >
                          Danh mục
                        </label>
                        <select
                          id={`${filterPrefixId}-cat`}
                          value={prefs.category}
                          onChange={(e) =>
                            setPrefs((prev) => ({ ...prev, category: e.target.value }))
                          }
                          className="w-full h-9 px-2 text-xs border border-[#D4D4D8] bg-white text-[#0B0D12] rounded-none outline-none focus:border-[#0B0D12]"
                        >
                          <option value="">Tất cả</option>
                          {facets.categories.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`${filterPrefixId}-brand`}
                          className="block text-[10px] font-medium text-[#52525B] mb-1"
                        >
                          Thương hiệu
                        </label>
                        <select
                          id={`${filterPrefixId}-brand`}
                          value={prefs.brand}
                          onChange={(e) =>
                            setPrefs((prev) => ({ ...prev, brand: e.target.value }))
                          }
                          className="w-full h-9 px-2 text-xs border border-[#D4D4D8] bg-white text-[#0B0D12] rounded-none outline-none focus:border-[#0B0D12]"
                        >
                          <option value="">Mọi hãng</option>
                          {facets.brands.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`${filterPrefixId}-size`}
                          className="block text-[10px] font-medium text-[#52525B] mb-1"
                        >
                          Size
                        </label>
                        <select
                          id={`${filterPrefixId}-size`}
                          value={prefs.size}
                          onChange={(e) =>
                            setPrefs((prev) => ({ ...prev, size: e.target.value }))
                          }
                          className="w-full h-9 px-2 text-xs border border-[#D4D4D8] bg-white text-[#0B0D12] rounded-none outline-none focus:border-[#0B0D12]"
                        >
                          <option value="">Mọi size</option>
                          {facets.sizes.map((s) => (
                            <option key={s} value={s}>
                              Size {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#F0F0F0]">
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

                      <div className="flex items-center gap-2 ml-auto">
                        <button
                          type="button"
                          onClick={() => setPrefs(EMPTY_PREFS)}
                          className="h-8 px-2.5 text-[11px] font-semibold bg-white border border-[#D4D4D8] text-[#52525B] hover:border-[#0B0D12] hover:text-[#0B0D12] rounded-none cursor-pointer"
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

              {/* Scrollable Message Feed */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain ss-scrollbar px-3.5 py-4 space-y-4 bg-white">
                {messages.map((msg, msgIdx) => {
                  const isUser = msg.role === "user";
                  const isLatestAssistant = !isUser && msgIdx === messages.length - 1;
                  if (isUser) {
                    return (
                      <div key={msg.id} className="flex justify-end">
                        <div className="max-w-[85%] px-3.5 py-2.5 text-[13px] leading-relaxed bg-[#0B0D12] text-white whitespace-pre-wrap break-words">
                          {msg.text}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      ref={isLatestAssistant ? lastAssistantRef : undefined}
                      className="flex items-start gap-2.5 scroll-mt-3"
                    >
                      <span
                        className="w-6 h-6 mt-0.5 bg-[#0B0D12] text-white inline-flex items-center justify-center shrink-0"
                        aria-hidden="true"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#FF4D5A]" />
                      </span>

                      <div className="flex-1 min-w-0 space-y-2.5">
                        <div
                          className={`px-3.5 py-2.5 text-[13px] leading-relaxed ${
                            msg.isError
                              ? "bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B]"
                              : "bg-[#F6F5F2] border border-[#E4E4E7] text-[#0B0D12]"
                          }`}
                        >
                          {msg.matchedSummary && (
                            <div className="text-[9.5px] font-mono font-bold uppercase tracking-[0.07em] text-[#71717A] mb-1.5 pb-1.5 border-b border-[#E4E4E7]">
                              {msg.matchedSummary}
                            </div>
                          )}
                          {renderMessageContent(msg.text)}
                        </div>

                        {/* Real DB Product Recommendations */}
                        {Array.isArray(msg.products) && msg.products.length > 0 && (
                          <div className={productGridClass}>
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
                                  <div className="flex items-center gap-1 text-[10px] text-[#71717A] min-w-0">
                                    <span className="truncate">{p.brand || p.category}</span>
                                    {p.soldCount > 0 && (
                                      <span className="font-mono shrink-0">· Bán {p.soldCount}</span>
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
                                  <div className="mt-auto pt-1 flex items-end justify-between gap-1">
                                    <div className="min-w-0">
                                      <span className="block text-[12px] font-mono font-bold text-[#0B0D12] tabular-nums leading-none">
                                        {p.maxPrice && p.maxPrice > p.price ? `Từ ${formatVND(p.price)}` : formatVND(p.price)}
                                      </span>
                                      {p.compareAtPrice && p.compareAtPrice > p.price && (
                                        <span className="block text-[10px] font-mono text-[#A1A1AA] line-through tabular-nums mt-0.5">
                                          {formatVND(p.compareAtPrice)}
                                        </span>
                                      )}
                                    </div>
                                    <ArrowUpRight className="w-3.5 h-3.5 text-[#71717A] group-hover:text-[#0B0D12] shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                                  </div>
                                </div>
                              </Link>
                            ))}
                          </div>
                        )}

                        {/* Follow-up Suggestion Chips */}
                        {Array.isArray(msg.suggestions) && msg.suggestions.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {msg.suggestions.map((s) => (
                              <button
                                key={s}
                                type="button"
                                disabled={sending}
                                onClick={() => sendMessage(s)}
                                className="px-2.5 py-1 text-[11px] font-medium bg-white border border-[#D4D4D8] hover:border-[#0B0D12] hover:bg-[#F6F5F2] disabled:opacity-50 text-[#0B0D12] rounded-none cursor-pointer transition-colors"
                              >
                                {s}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Initial Quick Starters */}
                {messages.length === 1 && !sending && (
                  <div className="grid grid-cols-1 min-[340px]:grid-cols-2 gap-2 pl-8">
                    {QUICK_STARTERS.map(({ label, sub, prompt, mode, Icon }) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => {
                          const next = { ...prefs, mode };
                          setPrefs(next);
                          sendMessage(prompt, next, "filter");
                        }}
                        className="text-left p-2.5 border border-[#E4E4E7] hover:border-[#0B0D12] bg-[#FAFAFA] hover:bg-white rounded-none cursor-pointer transition-colors flex flex-col gap-1"
                      >
                        <Icon className="w-3.5 h-3.5 text-[#C81E2B]" aria-hidden="true" />
                        <span className="text-[11.5px] font-bold text-[#0B0D12] leading-tight">
                          {label}
                        </span>
                        <span className="text-[10.5px] text-[#71717A] leading-snug">{sub}</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Typing Indicator — Shows "Đang soạn..." with animated dots, zero model name */}
                {sending && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex items-start gap-2.5"
                  >
                    <span
                      className="w-6 h-6 mt-0.5 bg-[#0B0D12] text-white inline-flex items-center justify-center shrink-0"
                      aria-hidden="true"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#FF4D5A]" />
                    </span>
                    <div className="inline-flex items-center gap-2.5 px-3.5 py-2.5 bg-[#F6F5F2] border border-[#E4E4E7] text-xs font-medium text-[#3F3F46]">
                      <span className="inline-flex items-center gap-1" aria-hidden="true">
                        <span className="ss-typing-dot" />
                        <span className="ss-typing-dot" />
                        <span className="ss-typing-dot" />
                      </span>
                      <span>Đang soạn...</span>
                    </div>
                  </div>
                )}

                <div ref={endRef} />
              </div>

              {/* Input Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="shrink-0 px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] border-t border-[#E4E4E7] bg-[#FAFAFA]"
              >
                <div className="flex items-end gap-2">
                  <textarea
                    ref={inputRef}
                    rows={1}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent?.isComposing) {
                        e.preventDefault();
                        sendMessage();
                      }
                    }}
                    placeholder="Tìm áo, giày, size, tầm giá..."
                    aria-label="Nhập câu hỏi tư vấn sản phẩm"
                    className={`flex-1 min-w-0 min-h-[42px] max-h-[96px] py-2.5 px-3 text-[13px] leading-snug bg-white border border-[#D4D4D8] focus:border-[#0B0D12] rounded-none outline-none resize-none text-[#0B0D12] placeholder:text-[#A1A1AA] ${
                      textareaScrollable ? "overflow-y-auto ss-scrollbar" : "overflow-y-hidden"
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={sending || !input.trim()}
                    aria-label="Gửi tin nhắn"
                    className="h-[42px] w-[42px] bg-[#0B0D12] hover:bg-[#1E2430] disabled:opacity-35 text-white border-0 rounded-none inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                <p className="hidden sm:block text-[10px] text-[#71717A] m-0 mt-1.5">
                  Enter để gửi · Shift + Enter xuống dòng
                </p>
              </form>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default AiShoppingAssistant;
