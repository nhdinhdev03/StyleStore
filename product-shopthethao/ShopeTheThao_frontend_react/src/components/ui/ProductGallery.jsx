import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, RotateCcw, X } from "lucide-react";
import { lockScroll, unlockScroll } from "utils/scrollLock";
import ProductImage from "./ProductImage";

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.5;

export const ProductGallery = ({ images = [], productName = "Sản phẩm" }) => {
  const safeImages = images.length > 0 ? images : [""];
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const touchStartX = useRef(null);
  const touchStartY = useRef(null);
  const dragStartRef = useRef(null);
  const dragMovedRef = useRef(false);
  const desktopThumbRefs = useRef([]);
  const mobileThumbRefs = useRef([]);
  const wheelStageRef = useRef(null);
  const didMountRef = useRef(false);

  const resetTransform = useCallback(() => {
    setZoom(MIN_ZOOM);
    setPan({ x: 0, y: 0 });
    setIsDragging(false);
  }, []);

  useEffect(() => {
    setActiveIndex(0);
    resetTransform();
  }, [images, resetTransform]);

  // Keep active thumbnail visible inside its own rail after user switches images (avoid initial page scroll jump)
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    const deskEl = desktopThumbRefs.current[activeIndex];
    if (deskEl?.parentElement) {
      const parent = deskEl.parentElement;
      const top = deskEl.offsetTop - parent.clientHeight / 2 + deskEl.clientHeight / 2;
      parent.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
    const mobEl = mobileThumbRefs.current[activeIndex];
    if (mobEl?.parentElement) {
      const parent = mobEl.parentElement;
      const left = mobEl.offsetLeft - parent.clientWidth / 2 + mobEl.clientWidth / 2;
      parent.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
    }
  }, [activeIndex]);

  const goPrev = useCallback(() => {
    resetTransform();
    setActiveIndex((prev) => (prev === 0 ? safeImages.length - 1 : prev - 1));
  }, [safeImages.length, resetTransform]);

  const goNext = useCallback(() => {
    resetTransform();
    setActiveIndex((prev) => (prev === safeImages.length - 1 ? 0 : prev + 1));
  }, [safeImages.length, resetTransform]);

  const selectImage = (idx) => {
    resetTransform();
    setActiveIndex(idx);
  };

  const openLightboxAt = (idx) => {
    setActiveIndex(idx);
    resetTransform();
    setLightboxOpen(true);
  };

  const closeLightbox = useCallback(() => {
    setLightboxOpen(false);
    resetTransform();
  }, [resetTransform]);

  const adjustZoom = useCallback((delta) => {
    setZoom((prev) => {
      const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number((prev + delta).toFixed(2))));
      if (next === MIN_ZOOM) {
        setPan({ x: 0, y: 0 });
      }
      return next;
    });
  }, []);

  const toggleQuickZoom = () => {
    if (zoom > MIN_ZOOM) {
      resetTransform();
    } else {
      setZoom(2);
      setPan({ x: 0, y: 0 });
    }
  };

  useEffect(() => {
    if (!lightboxOpen) return undefined;
    lockScroll();

    const onKey = (e) => {
      if (e.key === "Escape") {
        closeLightbox();
      } else if (e.key === "ArrowLeft" && safeImages.length > 1) {
        goPrev();
      } else if (e.key === "ArrowRight" && safeImages.length > 1) {
        goNext();
      } else if (e.key === "+" || e.key === "=") {
        adjustZoom(ZOOM_STEP);
      } else if (e.key === "-") {
        adjustZoom(-ZOOM_STEP);
      } else if (e.key === "0") {
        resetTransform();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      unlockScroll();
    };
  }, [lightboxOpen, safeImages.length, goPrev, goNext, closeLightbox, adjustZoom, resetTransform]);

  const handleStageKeyDown = (e) => {
    if (safeImages.length <= 1) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    }
  };

  const handleTouchStart = (e) => {
    if (lightboxOpen && zoom > MIN_ZOOM) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e) => {
    if ((lightboxOpen && zoom > MIN_ZOOM) || touchStartX.current === null || safeImages.length <= 1) {
      return;
    }
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    const deltaY =
      touchStartY.current !== null
        ? e.changedTouches[0].clientY - touchStartY.current
        : 0;
    if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY) * 1.4) {
      if (deltaX > 0) goPrev();
      else goNext();
    }
    touchStartX.current = null;
    touchStartY.current = null;
  };

  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const node = wheelStageRef.current;
    if (!node) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      adjustZoom(e.deltaY < 0 ? 0.25 : -0.25);
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [lightboxOpen, adjustZoom]);

  const handlePointerDown = (e) => {
    if (zoom <= MIN_ZOOM) return;
    dragMovedRef.current = false;
    setIsDragging(true);
    dragStartRef.current = {
      startX: e.clientX - pan.x,
      startY: e.clientY - pan.y,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!isDragging || !dragStartRef.current || zoom <= MIN_ZOOM) return;
    const nextX = e.clientX - dragStartRef.current.startX;
    const nextY = e.clientY - dragStartRef.current.startY;
    if (Math.abs(nextX - pan.x) > 3 || Math.abs(nextY - pan.y) > 3) {
      dragMovedRef.current = true;
    }
    const maxOffset = Math.round((zoom - 1) * 320);
    setPan({
      x: Math.max(-maxOffset, Math.min(maxOffset, nextX)),
      y: Math.max(-maxOffset, Math.min(maxOffset, nextY)),
    });
  };

  const handlePointerUp = (e) => {
    if (!isDragging) return;
    setIsDragging(false);
    dragStartRef.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const handleLightboxImageClick = () => {
    if (dragMovedRef.current) {
      dragMovedRef.current = false;
      return;
    }
    toggleQuickZoom();
  };

  const currentSrc = safeImages[activeIndex] || safeImages[0];
  const hasMultiple = safeImages.length > 1;

  return (
    <div
      className="w-full focus-visible:outline-none"
      tabIndex={hasMultiple ? 0 : undefined}
      onKeyDown={handleStageKeyDown}
      aria-label={`Thư viện ảnh ${productName}`}
    >
      {/* Main Responsive Gallery: Left Vertical Thumbnails (Desktop) + Rounded Studio Stage */}
      <div className="flex flex-col md:flex-row gap-3 lg:gap-4 items-start w-full">
        {/* Desktop Left Vertical Thumbnail Rail */}
        {hasMultiple && (
          <div
            className="hidden md:flex flex-col gap-2.5 w-[74px] lg:w-[84px] shrink-0 max-h-[min(76dvh,680px)] overflow-y-auto ss-no-scrollbar py-0.5 px-0.5 relative"
            role="tablist"
            aria-label="Chọn góc nhìn sản phẩm"
          >
            {safeImages.map((imgSrc, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={`desk-thumb-${imgSrc}-${idx}`}
                  ref={(el) => {
                    desktopThumbRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Xem ảnh ${idx + 1} của ${productName}`}
                  onClick={() => selectImage(idx)}
                  className={`relative w-full aspect-square rounded-xl overflow-hidden bg-[#F5F5F5] p-0 shrink-0 cursor-pointer transition-all duration-150 ${
                    isActive
                      ? "border-[1.75px] border-[#0A0A0A] shadow-[0_2px_8px_rgba(10,10,10,0.08)] opacity-100"
                      : "border border-[#E5E7EB] opacity-75 hover:opacity-100 hover:border-[#A1A1AA]"
                  }`}
                >
                  <ProductImage
                    src={imgSrc}
                    alt={`${productName} - ảnh thu nhỏ ${idx + 1}`}
                    loading={idx < 5 ? "eager" : "lazy"}
                    className="w-full h-full object-contain object-center"
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* Primary Rounded Image Stage */}
        <div
          className="relative flex-1 min-w-0 w-full aspect-square lg:aspect-[1/1] max-h-[min(76dvh,680px)] rounded-2xl overflow-hidden bg-[#F5F5F5] border border-[#E5E7EB]/70 select-none group"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <ProductImage
            key={`${currentSrc}-${activeIndex}`}
            src={currentSrc}
            alt={`${productName} - ảnh ${activeIndex + 1}`}
            loading="eager"
            fetchPriority="high"
            onClick={() => openLightboxAt(activeIndex)}
            className="w-full h-full object-contain object-center cursor-zoom-in transition-transform duration-slow ease-editorial group-hover:scale-[1.015] ss-ticker-fade"
          />

          {/* Floating Circular Left / Right Chevrons */}
          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Ảnh trước"
                className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/95 hover:bg-white text-[#0A0A0A] border border-black/[0.06] shadow-[0_4px_14px_rgba(0,0,0,0.12)] hover:scale-105 active:scale-95 inline-flex items-center justify-center transition-transform cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 sm:w-[18px] sm:h-[18px]" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Ảnh tiếp theo"
                className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/95 hover:bg-white text-[#0A0A0A] border border-black/[0.06] shadow-[0_4px_14px_rgba(0,0,0,0.12)] hover:scale-105 active:scale-95 inline-flex items-center justify-center transition-transform cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 sm:w-[18px] sm:h-[18px]" aria-hidden="true" />
              </button>
            </>
          )}

          {/* Bottom-Left Dark Counter Pill */}
          {hasMultiple && (
            <span className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 z-10 px-2.5 py-1 rounded-md bg-[#1F2430]/85 backdrop-blur-sm text-white text-[11.5px] sm:text-[12px] font-mono font-semibold tracking-[0.06em] tabular-nums shadow-sm pointer-events-none">
              {activeIndex + 1} / {safeImages.length}
            </span>
          )}

          {/* Bottom-Right White Zoom Button */}
          <button
            type="button"
            onClick={() => openLightboxAt(activeIndex)}
            aria-label="Phóng to hình ảnh sản phẩm"
            className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-10 h-10 sm:h-9 px-3 sm:px-3.5 rounded-lg bg-white/95 hover:bg-[#0A0A0A] text-[#0A0A0A] hover:text-white text-[12px] sm:text-[13px] font-semibold border border-black/[0.08] shadow-[0_4px_12px_rgba(0,0,0,0.08)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
            <span>Phóng to</span>
          </button>
        </div>
      </div>

      {/* Mobile Horizontal Thumbnail Strip */}
      {hasMultiple && (
        <div
          className="flex md:hidden items-center gap-2.5 mt-3 overflow-x-auto ss-no-scrollbar pb-0.5 px-0.5 relative"
          role="tablist"
          aria-label="Danh sách ảnh thu nhỏ"
        >
          {safeImages.map((imgSrc, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={`mob-thumb-${imgSrc}-${idx}`}
                ref={(el) => {
                  mobileThumbRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Xem ảnh ${idx + 1} của ${productName}`}
                onClick={() => selectImage(idx)}
                className={`relative w-16 h-16 shrink-0 rounded-xl overflow-hidden bg-[#F5F5F5] p-0 cursor-pointer transition-all duration-150 ${
                  isActive
                    ? "border-[1.75px] border-[#0A0A0A] shadow-[0_2px_8px_rgba(10,10,10,0.08)] opacity-100"
                    : "border border-[#E5E7EB] opacity-75"
                }`}
              >
                <ProductImage
                  src={imgSrc}
                  alt={`${productName} - ảnh thu nhỏ ${idx + 1}`}
                  loading="lazy"
                  className="w-full h-full object-contain object-center"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Fullscreen Portal Lightbox — renders directly on document.body above header/ticker */}
      {lightboxOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            data-theme="store"
            role="dialog"
            aria-modal="true"
            aria-label={`Phóng to hình ảnh ${productName}`}
            className="fixed inset-0 z-[1300] flex flex-col justify-between pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] px-3 sm:p-5 select-none touch-none"
            style={{
              backgroundColor: "rgba(10, 10, 12, 0.94)",
              backdropFilter: "blur(10px)",
              WebkitBackdropFilter: "blur(10px)",
            }}
            onClick={closeLightbox}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Top Toolbar */}
            <div
              className="flex items-center justify-between gap-3 w-full max-w-7xl mx-auto z-20 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {hasMultiple && (
                  <span className="px-2.5 py-1 rounded-lg bg-white/15 border border-white/20 text-white text-xs font-mono font-bold tabular-nums shrink-0">
                    {activeIndex + 1} / {safeImages.length}
                  </span>
                )}
                <p className="hidden sm:block text-sm font-semibold text-white/90 truncate m-0">
                  {productName}
                </p>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <div className="inline-flex items-center rounded-xl bg-white/10 border border-white/20 p-0.5 backdrop-blur-md">
                  <button
                    type="button"
                    disabled={zoom <= MIN_ZOOM}
                    onClick={() => adjustZoom(-ZOOM_STEP)}
                    aria-label="Thu nhỏ ảnh"
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg inline-flex items-center justify-center text-white hover:bg-white/20 disabled:opacity-35 bg-transparent border-0 cursor-pointer transition-colors"
                  >
                    <ZoomOut className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={toggleQuickZoom}
                    aria-label="Đặt lại hoặc phóng nhanh 2x"
                    className="px-2 sm:px-2.5 h-8 sm:h-9 rounded-lg text-xs font-mono font-bold text-white hover:bg-white/20 bg-transparent border-0 cursor-pointer tabular-nums min-w-[50px]"
                  >
                    {Math.round(zoom * 100)}%
                  </button>
                  <button
                    type="button"
                    disabled={zoom >= MAX_ZOOM}
                    onClick={() => adjustZoom(ZOOM_STEP)}
                    aria-label="Phóng to ảnh"
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg inline-flex items-center justify-center text-white hover:bg-white/20 disabled:opacity-35 bg-transparent border-0 cursor-pointer transition-colors"
                  >
                    <ZoomIn className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {zoom > MIN_ZOOM && (
                  <button
                    type="button"
                    onClick={resetTransform}
                    aria-label="Đặt lại khung hình"
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 inline-flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={closeLightbox}
                  aria-label="Đóng chế độ phóng to"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white text-[#0A0A0A] hover:bg-[#E5E7EB] border-0 shadow-lg inline-flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Center Stage */}
            <div className="relative flex-1 min-h-0 w-full flex items-center justify-center my-3 sm:my-4">
              {hasMultiple && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      goPrev();
                    }}
                    aria-label="Ảnh trước"
                    className="absolute left-1 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/15 hover:bg-white text-white hover:text-[#0A0A0A] border border-white/25 backdrop-blur-md shadow-lg inline-flex items-center justify-center cursor-pointer transition-all"
                  >
                    <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      goNext();
                    }}
                    aria-label="Ảnh tiếp theo"
                    className="absolute right-1 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/15 hover:bg-white text-white hover:text-[#0A0A0A] border border-white/25 backdrop-blur-md shadow-lg inline-flex items-center justify-center cursor-pointer transition-all"
                  >
                    <ChevronRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                </>
              )}

              <div
                ref={wheelStageRef}
                className="relative flex items-center justify-center max-w-[min(92vw,960px)] max-h-full overflow-hidden rounded-2xl bg-[#F5F5F5] shadow-[0_24px_80px_rgba(0,0,0,0.55)]"
                onClick={(e) => e.stopPropagation()}
              >
                <div
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onClick={handleLightboxImageClick}
                  style={{
                    transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                    transition: isDragging ? "none" : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
                    touchAction: zoom > MIN_ZOOM ? "none" : "pan-y",
                  }}
                  className={`flex items-center justify-center ${
                    zoom > MIN_ZOOM
                      ? isDragging
                        ? "cursor-grabbing"
                        : "cursor-grab"
                      : "cursor-zoom-in"
                  }`}
                >
                  <ProductImage
                    src={currentSrc}
                    alt={productName}
                    loading="eager"
                    draggable={false}
                    className="block max-h-[min(74dvh,760px)] max-w-[min(90vw,920px)] w-auto h-auto object-contain select-none"
                  />
                </div>
              </div>
            </div>

            {/* Bottom Thumbnail Dock & Hint */}
            <div
              className="flex flex-col items-center gap-2 z-20 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              {hasMultiple && (
                <div className="inline-flex items-center gap-2 p-1.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md overflow-x-auto ss-no-scrollbar max-w-full">
                  {safeImages.map((imgSrc, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={`lb-thumb-${imgSrc}-${idx}`}
                        type="button"
                        onClick={() => selectImage(idx)}
                        aria-label={`Chọn ảnh ${idx + 1}`}
                        className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden shrink-0 bg-[#F5F5F5] p-0 cursor-pointer transition-all ${
                          isActive
                            ? "border-2 border-white ring-2 ring-white/40 opacity-100 scale-105"
                            : "border border-transparent opacity-60 hover:opacity-100"
                        }`}
                      >
                        <ProductImage
                          src={imgSrc}
                          alt=""
                          loading="lazy"
                          className="w-full h-full object-contain"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
              <p className="hidden sm:block text-[11.5px] text-white/60 m-0">
                Nhấp ảnh hoặc cuộn chuột để phóng to · Kéo để di chuyển khi đang zoom · Nhấn Esc để đóng
              </p>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default ProductGallery;
