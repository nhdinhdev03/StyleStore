import React, { useState, useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, X } from "lucide-react";
import ProductImage from "./ProductImage";

const DEFAULT_RATIO = 3 / 4;
const clampAspectRatio = (ratio) => {
  if (!Number.isFinite(ratio) || ratio <= 0) return DEFAULT_RATIO;
  return Math.min(1.65, Math.max(0.62, ratio));
};

export const ProductGallery = ({ images = [], productName = "Sản phẩm" }) => {
  const safeImages = images.length > 0 ? images : [""];
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxZoomed, setLightboxZoomed] = useState(false);
  const [imageRatio, setImageRatio] = useState(DEFAULT_RATIO);
  const touchStartX = useRef(null);

  useEffect(() => {
    setActiveIndex(0);
    setLightboxZoomed(false);
  }, [images]);

  const goPrev = () => {
    setLightboxZoomed(false);
    setActiveIndex((prev) => (prev === 0 ? safeImages.length - 1 : prev - 1));
  };

  const goNext = () => {
    setLightboxZoomed(false);
    setActiveIndex((prev) => (prev === safeImages.length - 1 ? 0 : prev + 1));
  };

  useEffect(() => {
    if (!lightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e) => {
      if (e.key === "Escape") {
        setLightboxOpen(false);
        setLightboxZoomed(false);
      }
      if (e.key === "ArrowLeft") {
        setLightboxZoomed(false);
        setActiveIndex((prev) => (prev === 0 ? safeImages.length - 1 : prev - 1));
      }
      if (e.key === "ArrowRight") {
        setLightboxZoomed(false);
        setActiveIndex((prev) => (prev === safeImages.length - 1 ? 0 : prev + 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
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

  const handleMainImageLoad = (e) => {
    const { naturalWidth, naturalHeight } = e.currentTarget || {};
    if (naturalWidth > 0 && naturalHeight > 0) {
      setImageRatio(clampAspectRatio(naturalWidth / naturalHeight));
    }
  };

  const currentSrc = safeImages[activeIndex] || safeImages[0];

  return (
    <div className="flex flex-col-reverse md:flex-row gap-3 sm:gap-4 items-center md:items-start justify-center">
      {/* Thumbnails — crisp edge-to-edge preview */}
      {safeImages.length > 1 && (
        <div
          className="flex md:flex-col gap-2 sm:gap-2.5 overflow-x-auto md:overflow-y-auto ss-no-scrollbar w-full md:w-[82px] md:max-h-[700px] shrink-0 pb-0.5 md:pb-0"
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
                className={`relative w-16 h-20 sm:w-[72px] sm:h-[88px] md:w-[80px] md:h-[96px] rounded-[10px] overflow-hidden border shrink-0 bg-[#F3F5F8] p-0 transition-all duration-fast cursor-pointer ${
                  isActive
                    ? "border-[#0B1324] ring-2 ring-[#0B1324]/20 opacity-100"
                    : "border-line opacity-70 hover:opacity-100 hover:border-line-strong"
                }`}
              >
                <ProductImage
                  src={imgSrc}
                  alt={`${productName} - góc nhìn ${idx + 1}`}
                  className="w-full h-full object-cover object-top"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Main Viewport — dynamically hugs image's natural aspect ratio (zero white bars, zero cropping) */}
      <div className="flex-1 min-w-0 w-full flex justify-center">
        <div
          className="relative rounded-2xl overflow-hidden bg-[#F3F5F8] border border-[#0B1324]/[0.07] shadow-[0_10px_32px_-16px_rgba(11,19,36,0.16)] group select-none transition-[width] duration-fast"
          style={{
            aspectRatio: String(imageRatio),
            width: `min(100%, calc(min(74dvh, 700px) * ${imageRatio}))`,
          }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <ProductImage
            key={currentSrc}
            src={currentSrc}
            alt={productName}
            loading="eager"
            fetchPriority="high"
            onLoad={handleMainImageLoad}
            className="w-full h-full object-cover object-center cursor-zoom-in transition-transform duration-slow ease-editorial group-hover:scale-[1.02]"
            onClick={() => {
              setLightboxZoomed(false);
              setLightboxOpen(true);
            }}
          />

          <button
            type="button"
            onClick={() => {
              setLightboxZoomed(false);
              setLightboxOpen(true);
            }}
            aria-label="Phóng to hình ảnh sản phẩm"
            className="absolute bottom-3 right-3 sm:bottom-3.5 sm:right-3.5 inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-full bg-white/95 backdrop-blur-md text-ink text-xs font-semibold border border-[#0B1324]/[0.08] shadow-[0_4px_14px_rgba(11,19,36,0.14)] hover:border-brand transition-all cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" aria-hidden="true" />
            <span>Phóng to</span>
          </button>

          {safeImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Ảnh trước"
                className="absolute left-2.5 sm:left-3.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/95 backdrop-blur-md text-ink border border-[#0B1324]/[0.08] shadow-[0_4px_14px_rgba(11,19,36,0.14)] hover:border-brand transition-all cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Ảnh tiếp theo"
                className="absolute right-2.5 sm:right-3.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/95 backdrop-blur-md text-ink border border-[#0B1324]/[0.08] shadow-[0_4px_14px_rgba(11,19,36,0.14)] hover:border-brand transition-all cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
              <span className="absolute bottom-3 left-3 sm:bottom-3.5 sm:left-3.5 px-2.5 sm:px-3 py-1 rounded-full bg-[#070D19]/75 backdrop-blur-md text-white text-xs font-mono tabular-nums">
                {activeIndex + 1} / {safeImages.length}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Fullscreen Lightbox with 1x/2x Zoom & Mobile Swipe */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Phóng to hình ảnh ${productName}`}
          className="fixed inset-0 z-modal bg-[#070D19]/95 backdrop-blur-sm flex items-center justify-center p-3 sm:p-8"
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
              className="h-10 px-3 rounded-full bg-white/15 text-white hover:bg-white/25 inline-flex items-center gap-1.5 text-xs font-semibold border border-white/20 cursor-pointer transition-colors"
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
              className="w-10 h-10 rounded-full bg-white/15 text-white hover:bg-white/25 inline-flex items-center justify-center border border-white/20 cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {safeImages.length > 1 && (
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
              <span className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-full bg-white/15 text-white text-xs font-mono tabular-nums border border-white/15">
                {activeIndex + 1} / {safeImages.length}
              </span>
            </>
          )}

          <div
            className={`max-w-5xl max-h-[88dvh] w-full h-full flex items-center justify-center ${
              lightboxZoomed ? "overflow-auto" : "overflow-hidden"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <ProductImage
              src={currentSrc}
              alt={productName}
              loading="eager"
              onClick={() => setLightboxZoomed((v) => !v)}
              className={`rounded-lg object-contain transition-transform duration-base ease-editorial ${
                lightboxZoomed
                  ? "max-h-none w-auto max-w-[165vw] sm:max-w-[1400px] cursor-zoom-out scale-100"
                  : "max-h-[84dvh] max-w-full cursor-zoom-in"
              }`}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductGallery;
