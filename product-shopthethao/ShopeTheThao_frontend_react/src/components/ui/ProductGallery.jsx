import React, { useState, useRef, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, X } from "lucide-react";
import ProductImage from "./ProductImage";

export const ProductGallery = ({ images = [], productName = "Sản phẩm" }) => {
  const safeImages = images.length > 0 ? images : [""];
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxZoomed, setLightboxZoomed] = useState(false);
  const touchStartX = useRef(null);
  const desktopThumbRefs = useRef([]);
  const mobileThumbRefs = useRef([]);
  const didMountRef = useRef(false);

  useEffect(() => {
    setActiveIndex(0);
    setLightboxZoomed(false);
  }, [images]);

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
    setLightboxZoomed(false);
    setActiveIndex((prev) => (prev === 0 ? safeImages.length - 1 : prev - 1));
  }, [safeImages.length]);

  const goNext = useCallback(() => {
    setLightboxZoomed(false);
    setActiveIndex((prev) => (prev === safeImages.length - 1 ? 0 : prev + 1));
  }, [safeImages.length]);

  const selectImage = (idx) => {
    setLightboxZoomed(false);
    setActiveIndex(idx);
  };

  const openLightboxAt = (idx) => {
    setActiveIndex(idx);
    setLightboxZoomed(false);
    setLightboxOpen(true);
  };

  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e) => {
      if (e.key === "Escape") {
        setLightboxOpen(false);
        setLightboxZoomed(false);
      } else if (e.key === "ArrowLeft" && safeImages.length > 1) {
        goPrev();
      } else if (e.key === "ArrowRight" && safeImages.length > 1) {
        goNext();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [lightboxOpen, safeImages.length, goPrev, goNext]);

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
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null || safeImages.length <= 1) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(delta) > 40) {
      if (delta > 0) goPrev();
      else goNext();
    }
    touchStartX.current = null;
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
                className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/95 hover:bg-white text-[#0A0A0A] border border-black/[0.06] shadow-[0_4px_14px_rgba(0,0,0,0.12)] hover:scale-105 active:scale-95 inline-flex items-center justify-center transition-all cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 sm:w-[18px] sm:h-[18px]" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Ảnh tiếp theo"
                className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/95 hover:bg-white text-[#0A0A0A] border border-black/[0.06] shadow-[0_4px_14px_rgba(0,0,0,0.12)] hover:scale-105 active:scale-95 inline-flex items-center justify-center transition-all cursor-pointer"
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
            className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-10 h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-lg bg-white/95 hover:bg-[#0A0A0A] text-[#0A0A0A] hover:text-white text-[12px] sm:text-[13px] font-semibold border border-black/[0.08] shadow-[0_4px_12px_rgba(0,0,0,0.08)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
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

      {/* Fullscreen Lightbox with 1x/2x Zoom, Swipe & Quick Thumbnails */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Phóng to hình ảnh ${productName}`}
          className="fixed inset-0 z-modal bg-[#0A0A0A]/96 backdrop-blur-sm flex flex-col items-center justify-center p-3 sm:p-8"
          onClick={() => {
            setLightboxOpen(false);
            setLightboxZoomed(false);
          }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div
            className="absolute top-3.5 right-3.5 sm:top-5 sm:right-5 z-20 flex items-center gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxZoomed((v) => !v)}
              aria-label={lightboxZoomed ? "Thu nhỏ ảnh" : "Phóng lớn ảnh 2x"}
              className="h-10 px-3 rounded-lg bg-white/15 text-white hover:bg-white/25 inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.06em] border border-white/20 cursor-pointer transition-colors"
            >
              {lightboxZoomed ? (
                <>
                  <ZoomOut className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Thu gọn</span>
                </>
              ) : (
                <>
                  <ZoomIn className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Phóng 2×</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setLightboxOpen(false);
                setLightboxZoomed(false);
              }}
              aria-label="Đóng chế độ phóng to"
              className="w-10 h-10 rounded-lg bg-white/15 text-white hover:bg-white/25 inline-flex items-center justify-center border border-white/20 cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
                aria-label="Ảnh trước"
                className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/15 text-white hover:bg-white/25 inline-flex items-center justify-center border border-white/20 cursor-pointer transition-colors"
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
                className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/15 text-white hover:bg-white/25 inline-flex items-center justify-center border border-white/20 cursor-pointer transition-colors"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </>
          )}

          <div
            className={`max-w-5xl max-h-[78dvh] w-full flex-1 flex items-center justify-center ${
              lightboxZoomed ? "overflow-auto" : "overflow-hidden"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <ProductImage
              src={currentSrc}
              alt={productName}
              loading="eager"
              onClick={() => setLightboxZoomed((v) => !v)}
              className={`rounded-xl object-contain transition-transform duration-base ease-editorial ${
                lightboxZoomed
                  ? "max-h-none w-auto max-w-[165vw] sm:max-w-[1400px] cursor-zoom-out scale-100"
                  : "max-h-[76dvh] max-w-full cursor-zoom-in"
              }`}
            />
          </div>

          {hasMultiple && (
            <div
              className="mt-3 flex flex-col items-center gap-2 z-20 max-w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2 overflow-x-auto ss-no-scrollbar px-2 py-1 max-w-full">
                {safeImages.map((imgSrc, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={`lb-thumb-${imgSrc}-${idx}`}
                      type="button"
                      onClick={() => selectImage(idx)}
                      aria-label={`Chọn ảnh ${idx + 1}`}
                      className={`w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-white/10 p-0 cursor-pointer transition-all ${
                        isActive
                          ? "border-2 border-white opacity-100 scale-105"
                          : "border border-white/20 opacity-55 hover:opacity-90"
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
              <span className="px-3 py-0.5 rounded-full bg-white/15 text-white text-xs font-mono tabular-nums border border-white/15">
                {activeIndex + 1} / {safeImages.length}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ProductGallery;
