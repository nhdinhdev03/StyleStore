import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import {
  compareByStockFirst,
  isProductAvailable,
  formatVND,
  getDiscountedPrice,
} from "context/ShopContext";
import { ROUTES } from "constants/routeConstants";
import { ProductImage } from "components/ui";

const hasRealThumbnail = (product) => {
  const src = String(product?.thumbnail || product?.images?.[0] || "").trim();
  return src.length > 4 && !src.includes("logo") && !src.includes("placeholder");
};

const wrapOffset = (val, total) => {
  const half = total / 2;
  let wrapped = ((val % total) + total) % total;
  if (wrapped > half) wrapped -= total;
  return wrapped;
};

/**
 * TRIONN-Inspired "SPORT IN MOTION" 3D Curved Cylindrical Gallery
 * GPU-composited rAF transform updates directly on DOM refs (0 React re-renders per frame).
 */
const MotionGallerySection = ({ products = [], catalogLoading = false }) => {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const cardRefs = useRef([]);
  const phaseRef = useRef(0);
  const targetShiftRef = useRef(0);
  const isHoveredRef = useRef(false);
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartPhaseRef = useRef(0);
  const dragMovedRef = useRef(false);
  const inViewRef = useRef(true);
  const autoPlayRef = useRef(true);

  const [autoPlay, setAutoPlay] = useState(true);
  const [prefersReduced, setPrefersReduced] = useState(false);

  useEffect(() => {
    autoPlayRef.current = autoPlay;
  }, [autoPlay]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReduced(mq.matches);
    const onChange = (e) => setPrefersReduced(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  const discountedCount = useMemo(
    () =>
      products.filter((p) => {
        const sale = getDiscountedPrice(p);
        const compare = Number(p.compareAtPrice ?? 0);
        const pct = Number(p.discountPercentage ?? p.discount ?? 0);
        return compare > sale || pct > 0;
      }).length,
    [products]
  );

  const runningCount = useMemo(
    () =>
      products.filter((p) =>
        /chạy|run|giày/i.test(`${p.name || ""} ${p.category || ""}`)
      ).length,
    [products]
  );

  // Interleave real imaged products with dark editorial & crimson graphic cards for TRIONN visual rhythm
  const galleryItems = useMemo(() => {
    const validProducts = [...products]
      .filter((p) => hasRealThumbnail(p))
      .sort((a, b) => compareByStockFirst(a, b));

    // Prefer diverse categories & real available stock
    const preferred = validProducts.filter(
      (p) => isProductAvailable(p) && Number(getDiscountedPrice(p)) < 100000000
    );
    const source = preferred.length >= 6 ? preferred : validProducts;
    const pickedProducts = [];
    const usedCats = new Set();

    for (const p of source) {
      if (pickedProducts.length >= 8) break;
      const cat = p.category || `__c_${p.id}`;
      if (!usedCats.has(cat)) {
        usedCats.add(cat);
        pickedProducts.push(p);
      }
    }
    for (const p of source) {
      if (pickedProducts.length >= 8) break;
      if (!pickedProducts.some((item) => item.id === p.id)) {
        pickedProducts.push(p);
      }
    }

    const runnerCard = {
      id: "ed-runner",
      kind: "editorial-photo",
      tag: "HIỆU SUẤT",
      title: "Chạy bộ & Tốc độ",
      subtitle: runningCount > 0 ? `${runningCount}+ thiết kế siêu nhẹ` : "Hoàn trả năng lượng",
      image: "/images/bento-runner.jpg",
      to: "/products?q=ch%E1%BA%A1y",
    };

    const outletCard = {
      id: "ed-outlet",
      kind: "crimson",
      tag: "ƯU ĐÃI ĐẶC BIỆT",
      title: "OUTLET",
      subtitle: discountedCount > 0 ? `${discountedCount} mẫu đang giảm giá` : "Giá tốt mỗi ngày",
      to: "/products?sort=price-asc",
    };

    const dropCard = {
      id: "ed-drop",
      kind: "obsidian",
      tag: "KHO TRỰC TUYẾN",
      title: products.length > 0 ? `${products.length}+` : "100+",
      subtitle: "Mẫu chính hãng sẵn giao nhanh",
      to: "/products?sort=newest",
    };

    if (pickedProducts.length === 0) {
      return [runnerCard, outletCard, dropCard, runnerCard, outletCard, dropCard, runnerCard, outletCard, dropCard].map(
        (item, idx) => ({ ...item, id: `${item.id}-${idx}` })
      );
    }

    const toProductItem = (p, idx) => ({
      id: `prod-${p.id}-${idx}`,
      kind: idx % 4 === 1 ? "product-dark" : "product-light",
      product: p,
      to: ROUTES.SHOP.DETAILS(p.id),
    });

    const pItems = pickedProducts.map(toProductItem);
    const composed = [];
    if (pItems[0]) composed.push(pItems[0]);
    composed.push(runnerCard);
    if (pItems[1]) composed.push(pItems[1]);
    if (pItems[2]) composed.push(pItems[2]);
    composed.push(outletCard);
    if (pItems[3]) composed.push(pItems[3]);
    if (pItems[4]) composed.push(pItems[4]);
    composed.push(dropCard);
    for (let i = 5; i < pItems.length; i++) {
      composed.push(pItems[i]);
    }

    // Ensure enough cards (>= 10) for full seamless edge-to-edge 3D cylinder
    let padIdx = 0;
    while (composed.length < 10 && pItems.length > 0) {
      const clone = pItems[padIdx % pItems.length];
      composed.push({ ...clone, id: `${clone.id}-dup-${padIdx}` });
      padIdx += 1;
    }
    return composed;
  }, [products, runningCount, discountedCount]);

  // Apply 3D concave cylindrical arc transforms directly to card DOM nodes
  const layoutCards = useCallback((phase, stageWidth) => {
    const total = cardRefs.current.length;
    if (total === 0) return;

    const isMobile = stageWidth < 640;
    const isTablet = stageWidth >= 640 && stageWidth < 1024;
    const radiusX = isMobile ? 600 : isTablet ? 960 : 1320;
    const radiusZ = isMobile ? 160 : isTablet ? 260 : 340;
    const stepRad = isMobile ? 0.34 : isTablet ? 0.265 : 0.218;
    const tiltY = isMobile ? 10 : isTablet ? 14 : 18;
    const arcCurve = isMobile ? 5 : 8;
    const baseOffsetY = isMobile ? 4 : -14;
    const visibleSpan = isMobile ? 2.4 : isTablet ? 3.2 : 4.2;

    for (let i = 0; i < total; i++) {
      const el = cardRefs.current[i];
      if (!el) continue;

      const t = wrapOffset(i - phase, total);
      const absT = Math.abs(t);

      if (absT > visibleSpan + 0.6) {
        el.style.opacity = "0";
        el.style.pointerEvents = "none";
        el.style.visibility = "hidden";
        continue;
      }

      const angle = t * stepRad;
      const x = Math.sin(angle) * radiusX;
      // Gentle rising concave ribbon with clean vertical clearance above bottom caption
      const y = -t * tiltY - t * t * arcCurve * 0.2 + baseOffsetY;
      const z = (1 - Math.cos(angle)) * radiusZ;
      const rotateY = -((angle * 180) / Math.PI) * (isMobile ? 0.9 : 1.04);
      const rotateZ = Math.max(-7.5, Math.min(7.5, -t * 1.15));

      let opacity = 1;
      if (absT > visibleSpan - 0.8) {
        opacity = Math.max(0, 1 - (absT - (visibleSpan - 0.8)) / 1.15);
      }

      el.style.visibility = "visible";
      el.style.opacity = opacity.toFixed(3);
      el.style.pointerEvents = opacity > 0.25 ? "auto" : "none";
      el.style.zIndex = String(Math.round(120 - absT * 12));
      el.style.transform = `translate3d(-50%, -50%, 0) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${rotateY.toFixed(2)}deg) rotateZ(${rotateZ.toFixed(2)}deg)`;
    }
  }, []);

  // Observe visibility to pause animation off-screen
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        inViewRef.current = Boolean(entry?.isIntersecting);
      },
      { threshold: 0.08 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Main 60fps animation loop
  useEffect(() => {
    cardRefs.current = cardRefs.current.slice(0, galleryItems.length);
    const stageEl = stageRef.current;
    if (!stageEl) return undefined;

    let rafId = null;
    let lastTime = performance.now();
    let stageWidth = stageEl.clientWidth || window.innerWidth;

    const handleResize = () => {
      stageWidth = stageEl.clientWidth || window.innerWidth;
      layoutCards(phaseRef.current, stageWidth);
    };

    window.addEventListener("resize", handleResize);
    layoutCards(phaseRef.current, stageWidth);

    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!isDraggingRef.current) {
        if (Math.abs(targetShiftRef.current) > 0.002) {
          const step = targetShiftRef.current * Math.min(1, dt * 8);
          phaseRef.current += step;
          targetShiftRef.current -= step;
        } else {
          targetShiftRef.current = 0;
          if (!prefersReduced && autoPlayRef.current && !isHoveredRef.current && inViewRef.current && !document.hidden) {
            phaseRef.current += dt * 0.16;
          }
        }
      }

      layoutCards(phaseRef.current, stageWidth);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
    };
  }, [galleryItems.length, layoutCards, prefersReduced]);

  const nudge = useCallback((dir) => {
    targetShiftRef.current += dir;
  }, []);

  const handlePointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    isDraggingRef.current = true;
    dragMovedRef.current = false;
    dragStartXRef.current = e.clientX;
    dragStartPhaseRef.current = phaseRef.current;
    targetShiftRef.current = 0;
  };

  const handlePointerMove = (e) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - dragStartXRef.current;
    if (Math.abs(dx) > 6) {
      dragMovedRef.current = true;
    }
    const stageWidth = stageRef.current?.clientWidth || window.innerWidth;
    const sensitivity = stageWidth < 640 ? 220 : 320;
    phaseRef.current = dragStartPhaseRef.current - dx / sensitivity;
  };

  const endDrag = () => {
    isDraggingRef.current = false;
    setTimeout(() => {
      dragMovedRef.current = false;
    }, 50);
  };

  const handleCardClickCapture = (e) => {
    if (dragMovedRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  return (
    <section
      id="flagship-hub"
      ref={sectionRef}
      aria-label="Khám phá chuyển động StyleStore"
      className="relative overflow-hidden select-none text-[#1D1F24]"
      style={{
        backgroundColor: "#C8C9CD",
        backgroundImage:
          "radial-gradient(ellipse 68% 58% at 50% 42%, #D7D8DC 0%, #C7C8CC 58%, #BCBDC2 100%)",
      }}
    >
      {/* Subtle architectural hairline sweep arcs echoing TRIONN's studio composition */}
      <svg
        className="pointer-events-none absolute -top-10 -left-24 w-[440px] sm:w-[580px] h-[360px] text-[#0C0D10]/[0.16]"
        viewBox="0 0 600 380"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M-30 92 C 180 18, 220 110, 420 120"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path
          d="M12 248 C 120 198, 260 228, 520 198"
          stroke="currentColor"
          strokeWidth="1"
        />
      </svg>

      {/* Main Immersive Stage */}
      <div className="relative flex flex-col justify-between min-h-[560px] sm:min-h-[650px] lg:min-h-[710px] pt-14 sm:pt-20 pb-10 sm:pb-12">
        {/* Staggered Monumental Typography */}
        <div className="relative z-10 ss-container pointer-events-none">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="font-display font-medium sm:font-semibold uppercase tracking-[-0.04em] leading-[0.88] text-[#2F3238] m-0">
              <span className="block text-[clamp(3rem,8.4vw,7.4rem)] -translate-x-[6%] sm:-translate-x-[12%]">
                SPORT IN
              </span>
              <span className="my-2 sm:my-3 block font-sans text-[11px] sm:text-[12.5px] font-semibold uppercase tracking-[0.14em] leading-[1.35] text-[#26282E]/85">
                Khám phá trang bị thể thao
                <br />
                chính hãng sẵn kho.
              </span>
              <span className="block text-[clamp(3rem,8.4vw,7.4rem)] translate-x-[5%] sm:translate-x-[11%]">
                MOTION
              </span>
            </h2>
          </div>
        </div>

        {/* True 3D Curved Cylindrical Card Ribbon */}
        <div
          ref={stageRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerLeave={endDrag}
          onPointerCancel={endDrag}
          onMouseEnter={() => {
            isHoveredRef.current = true;
          }}
          onMouseLeave={() => {
            isHoveredRef.current = false;
          }}
          className="relative z-20 w-full h-[250px] sm:h-[295px] lg:h-[325px] -mt-2 sm:-mt-6 lg:-mt-8 cursor-grab active:cursor-grabbing"
          style={{
            perspective: "1200px",
            perspectiveOrigin: "50% 44%",
            transformStyle: "preserve-3d",
          }}
        >
          {catalogLoading && galleryItems.length === 0 ? null : (
            <div className="relative w-full h-full" style={{ transformStyle: "preserve-3d" }}>
              {galleryItems.map((item, idx) => (
                <div
                  key={item.id}
                  ref={(node) => {
                    cardRefs.current[idx] = node;
                  }}
                  className="absolute top-1/2 left-1/2 w-[172px] sm:w-[216px] lg:w-[244px] aspect-[4/3] will-change-transform"
                  style={{
                    backfaceVisibility: "hidden",
                  }}
                >
                  {item.kind === "editorial-photo" ? (
                    <Link
                      to={item.to}
                      draggable={false}
                      onClickCapture={handleCardClickCapture}
                      className="group relative block w-full h-full rounded-xl overflow-hidden bg-[#0C0D10] text-white shadow-[0_24px_50px_-20px_rgba(12,13,16,0.55)] ring-1 ring-inset ring-white/15 no-underline"
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        draggable={false}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover object-right opacity-90 group-hover:scale-105 transition-transform duration-500"
                      />
                      <div
                        className="absolute inset-0 bg-gradient-to-t from-[#0C0D10]/90 via-[#0C0D10]/25 to-transparent"
                        aria-hidden="true"
                      />
                      <div className="relative z-10 h-full p-3.5 sm:p-4 flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                          <span className="text-[9.5px] sm:text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[#E07A2F]">
                            {item.tag}
                          </span>
                          <ArrowUpRight className="w-4 h-4 text-white/80" aria-hidden="true" />
                        </div>
                        <div>
                          <p className="font-display font-extrabold text-[15px] sm:text-[18px] leading-[1.1] m-0">
                            {item.title}
                          </p>
                          <p className="text-[11px] sm:text-[12px] text-white/75 mt-1 m-0">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>
                    </Link>
                  ) : item.kind === "crimson" ? (
                    <Link
                      to={item.to}
                      draggable={false}
                      onClickCapture={handleCardClickCapture}
                      className="group relative flex flex-col justify-between w-full h-full rounded-xl overflow-hidden bg-[#C8102E] text-white p-3.5 sm:p-5 shadow-[0_24px_50px_-20px_rgba(120,10,28,0.5)] ring-1 ring-inset ring-white/20 no-underline"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[9.5px] sm:text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-white/80">
                          {item.tag}
                        </span>
                        <ArrowUpRight className="w-4 h-4 text-white/90" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="font-display font-extrabold text-[1.9rem] sm:text-[2.45rem] leading-none tracking-[-0.04em] m-0">
                          {item.title}
                        </p>
                        <p className="text-[11px] sm:text-[12px] text-white/85 mt-1.5 m-0">
                          {item.subtitle}
                        </p>
                      </div>
                    </Link>
                  ) : item.kind === "obsidian" ? (
                    <Link
                      to={item.to}
                      draggable={false}
                      onClickCapture={handleCardClickCapture}
                      className="group relative flex flex-col justify-between w-full h-full rounded-xl overflow-hidden bg-[#12141A] ss-dot-grid-dark text-white p-3.5 sm:p-5 shadow-[0_24px_50px_-20px_rgba(12,13,16,0.55)] ring-1 ring-inset ring-white/15 no-underline"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[9.5px] sm:text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[#E07A2F]">
                          {item.tag}
                        </span>
                        <ArrowUpRight className="w-4 h-4 text-white/80" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="font-display font-extrabold text-[2rem] sm:text-[2.55rem] leading-none tracking-[-0.04em] tabular-nums m-0">
                          {item.title}
                        </p>
                        <p className="text-[11px] sm:text-[12px] text-white/75 mt-1.5 m-0">
                          {item.subtitle}
                        </p>
                      </div>
                    </Link>
                  ) : (
                    <Link
                      to={item.to}
                      draggable={false}
                      onClickCapture={handleCardClickCapture}
                      className={`group relative flex flex-col w-full h-full rounded-xl overflow-hidden shadow-[0_22px_46px_-20px_rgba(12,13,16,0.42)] no-underline transition-transform duration-200 hover:-translate-y-1 ${
                        item.kind === "product-dark"
                          ? "bg-[#181A20] text-white ring-1 ring-inset ring-white/15"
                          : "bg-white text-[#0C0D10] ring-1 ring-inset ring-black/10"
                      }`}
                    >
                      <div
                        className={`relative flex-1 min-h-0 overflow-hidden ${
                          item.kind === "product-dark" ? "p-2 bg-[#181A20]" : "p-2 bg-[#F5F5F7]"
                        }`}
                      >
                        <div className="w-full h-full rounded-lg overflow-hidden bg-white">
                          <ProductImage
                            src={item.product.thumbnail || item.product.images?.[0]}
                            alt={item.product.name}
                            draggable={false}
                            className="w-full h-full object-contain object-center p-1 group-hover:scale-[1.06] transition-transform duration-500"
                          />
                        </div>
                        <span className="absolute top-3 left-3 px-2 py-0.5 rounded-full bg-[#0C0D10]/80 backdrop-blur-sm text-white text-[9px] font-mono font-bold uppercase tracking-[0.08em] truncate max-w-[70%]">
                          {item.product.brand || item.product.category || "StyleStore"}
                        </span>
                      </div>
                      <div className="px-3 py-2 sm:py-2.5 flex items-center justify-between gap-2 shrink-0">
                        <span className="text-[11px] sm:text-[12px] font-semibold truncate min-w-0">
                          {item.product.name}
                        </span>
                        <span
                          className={`text-[10.5px] sm:text-[11.5px] font-mono font-bold shrink-0 tabular-nums ${
                            item.kind === "product-dark" ? "text-[#E07A2F]" : "text-[#0C0D10]"
                          }`}
                        >
                          {formatVND(getDiscountedPrice(item.product))}
                        </span>
                      </div>
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Editorial Caption + Micro Controls + Hairline CTA */}
        <div className="relative z-30 ss-container pt-6 sm:pt-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <p className="text-[12.5px] sm:text-[13.5px] leading-[1.45] text-[#26282E]/85 max-w-[290px] m-0">
              Tuyển chọn giày, trang phục tập và phụ kiện chính hãng — kéo hoặc chạm thẻ để khám phá ngay.
            </p>

            {/* Discreet Manual Orbit Controls */}
            <div className="flex items-center gap-2 self-start sm:self-center">
              <button
                type="button"
                onClick={() => nudge(-1)}
                aria-label="Xoay sang trái"
                className="w-9 h-9 rounded-full border border-[#0C0D10]/20 bg-white/60 backdrop-blur-md text-[#0C0D10] inline-flex items-center justify-center hover:bg-[#0C0D10] hover:text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              {!prefersReduced && (
                <button
                  type="button"
                  onClick={() => setAutoPlay((p) => !p)}
                  aria-pressed={!autoPlay}
                  aria-label={autoPlay ? "Tạm dừng dải ảnh 3D" : "Chạy dải ảnh 3D"}
                  className={`w-9 h-9 rounded-full border inline-flex items-center justify-center transition-colors cursor-pointer ${
                    autoPlay
                      ? "border-[#0C0D10]/20 bg-white/60 backdrop-blur-md text-[#0C0D10] hover:bg-[#0C0D10] hover:text-white"
                      : "border-[#0C0D10] bg-[#0C0D10] text-white"
                  }`}
                >
                  {autoPlay ? (
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="w-3.5 h-3.5 ml-0.5" aria-hidden="true" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => nudge(1)}
                aria-label="Xoay sang phải"
                className="w-9 h-9 rounded-full border border-[#0C0D10]/20 bg-white/60 backdrop-blur-md text-[#0C0D10] inline-flex items-center justify-center hover:bg-[#0C0D10] hover:text-white transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <Link
              to="/products"
              className="ss-trionn-cta-link text-[#1D1F24] no-underline whitespace-nowrap self-start sm:self-end"
            >
              <span>Xem tất cả sản phẩm</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MotionGallerySection;
