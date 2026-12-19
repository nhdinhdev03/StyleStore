import React, { useState, useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight, ZoomIn, X } from "lucide-react";
import ProductImage from "./ProductImage";

export const ProductGallery = ({ images = [], productName = "Sản phẩm" }) => {
  const safeImages = images.length > 0 ? images : [""];
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef(null);

  useEffect(() => {
    setActiveIndex(0);
  }, [images]);

  const goPrev = () => {
    setActiveIndex((prev) => (prev === 0 ? safeImages.length - 1 : prev - 1));
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev === safeImages.length - 1 ? 0 : prev + 1));
  };

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowLeft") {
        setActiveIndex((prev) => (prev === 0 ? safeImages.length - 1 : prev - 1));
      }
      if (e.key === "ArrowRight") {
        setActiveIndex((prev) => (prev === safeImages.length - 1 ? 0 : prev + 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, safeImages.length]);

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

  return (
    <div className="flex flex-col-reverse md:flex-row gap-3 sm:gap-4">
      {/* Thumbnails */}
      {safeImages.length > 1 && (
        <div
          className="flex md:flex-col gap-2.5 overflow-x-auto md:overflow-y-auto ss-no-scrollbar md:w-20 shrink-0"
          role="tablist"
          aria-label="Ảnh thu nhỏ sản phẩm"
        >
          {safeImages.map((imgSrc, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={`${imgSrc}-${idx}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Xem ảnh ${idx + 1} của ${productName}`}
                onClick={() => setActiveIndex(idx)}
                className={`relative w-16 h-20 md:w-20 md:h-24 rounded-[10px] overflow-hidden border shrink-0 bg-surface-subtle p-0 transition-all duration-fast ${
                  isActive
                    ? "border-[#0B1324] ring-2 ring-[#0B1324]/20"
                    : "border-line opacity-70 hover:opacity-100 hover:border-line-strong"
                }`}
              >
                <ProductImage
                  src={imgSrc}
                  alt={`${productName} - góc nhìn ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Main Viewport */}
      <div className="flex-1 min-w-0">
        <div
          className="relative aspect-[4/5] sm:aspect-square w-full bg-[#F3F5F8] rounded-2xl overflow-hidden border border-[#0B1324]/[0.07] shadow-[0_8px_28px_-14px_rgba(11,19,36,0.12)] group"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <ProductImage
            src={currentSrc}
            alt={productName}
            loading="eager"
            fetchPriority="high"
            className="w-full h-full object-cover cursor-zoom-in transition-transform duration-slow ease-editorial group-hover:scale-[1.03]"
            onClick={() => setLightboxOpen(true)}
          />

          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label="Phóng to hình ảnh sản phẩm"
            className="absolute bottom-3.5 right-3.5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/95 backdrop-blur-md text-ink text-xs font-semibold border border-[#0B1324]/[0.08] shadow-[0_4px_14px_rgba(11,19,36,0.12)] hover:border-brand transition-all"
          >
            <ZoomIn className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Phóng to</span>
          </button>

          {safeImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Ảnh trước"
                className="absolute left-3.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/95 backdrop-blur-md text-ink border border-[#0B1324]/[0.08] shadow-[0_4px_14px_rgba(11,19,36,0.12)] hover:border-brand transition-all"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Ảnh tiếp theo"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/95 backdrop-blur-md text-ink border border-[#0B1324]/[0.08] shadow-[0_4px_14px_rgba(11,19,36,0.12)] hover:border-brand transition-all"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
              <span className="absolute bottom-3.5 left-3.5 px-3 py-1 rounded-full bg-[#070D19]/75 backdrop-blur-md text-white text-xs font-mono tabular-nums">
                {activeIndex + 1} / {safeImages.length}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Fullscreen Lightbox */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Phóng to hình ảnh ${productName}`}
          className="fixed inset-0 z-modal bg-brand/95 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Đóng chế độ phóng to"
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-surface/15 text-white hover:bg-surface/25 inline-flex items-center justify-center border border-white/20"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>

          {safeImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
                aria-label="Ảnh trước"
                className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-surface/15 text-white hover:bg-surface/25 inline-flex items-center justify-center border border-white/20"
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
                className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-surface/15 text-white hover:bg-surface/25 inline-flex items-center justify-center border border-white/20"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </>
          )}

          <div
            className="max-w-4xl max-h-[86dvh] w-full flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <ProductImage
              src={currentSrc}
              alt={productName}
              loading="eager"
              className="max-h-[84dvh] max-w-full object-contain rounded-md"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductGallery;
