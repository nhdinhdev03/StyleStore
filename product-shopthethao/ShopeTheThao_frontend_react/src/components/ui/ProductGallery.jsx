import React, { useState, useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, X } from "lucide-react";
import ProductImage from "./ProductImage";

const DEFAULT_RATIO = 4 / 5;
const clampAspectRatio = (ratio) => {
  if (!Number.isFinite(ratio) || ratio <= 0) return DEFAULT_RATIO;
  return Math.min(1.65, Math.max(0.65, ratio));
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

  const openLightboxAt = (idx) => {
    setActiveIndex(idx);
    setLightboxZoomed(false);
    setLightboxOpen(true);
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
  const progressPct =
    safeImages.length > 0 ? ((activeIndex + 1) / safeImages.length) * 100 : 100;

  return (
    <div className="w-full">
      {/* ================================================================
          DESKTOP MULTI-IMAGE MOSAIC (Gymshark Editorial 2-Up 4:5 Grid)
         ================================================================ */}
      {safeImages.length >= 2 ? (
        <div className="hidden md:grid grid-cols-2 gap-1.5">
          {safeImages.map((imgSrc, idx) => {
            const isSoloOddLast =
              safeImages.length % 2 === 1 && idx === safeImages.length - 1;
            return (
              <button
                key={`${imgSrc}-${idx}`}
                type="button"
                onClick={() => openLightboxAt(idx)}
                aria-label={`Phóng to ảnh ${idx + 1} của ${productName}`}
                className={`group relative block w-full overflow-hidden bg-[#F4F2EE] border-0 p-0 cursor-zoom-in ${
                  isSoloOddLast ? "col-span-2 aspect-[16/10]" : "aspect-[4/5]"
                }`}
              >
                <ProductImage
                  src={imgSrc}
                  alt={`${productName} - góc nhìn ${idx + 1}`}
                  loading={idx < 2 ? "eager" : "lazy"}
                  fetchPriority={idx === 0 ? "high" : undefined}
                  className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-slow ease-editorial"
                />
                <span className="absolute bottom-3 right-3 w-8 h-8 rounded-[2px] bg-white/90 text-[#0A0A0A] inline-flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <ZoomIn className="w-4 h-4" aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="hidden md:flex justify-center">
          <div
            className="relative overflow-hidden bg-[#F4F2EE] group select-none"
            style={{
              aspectRatio: String(imageRatio),
              width: `min(100%, calc(min(80dvh, 760px) * ${imageRatio}))`,
            }}
          >
            <ProductImage
              key={currentSrc}
              src={currentSrc}
              alt={productName}
              loading="eager"
              fetchPriority="high"
              onLoad={handleMainImageLoad}
              className="w-full h-full object-cover object-center cursor-zoom-in transition-transform duration-slow ease-editorial group-hover:scale-[1.02]"
              onClick={() => openLightboxAt(0)}
            />
            <button
              type="button"
              onClick={() => openLightboxAt(0)}
              aria-label="Phóng to hình ảnh sản phẩm"
              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-2 rounded-[2px] bg-white/95 text-[#0A0A0A] text-[11px] font-bold uppercase tracking-[0.06em] border border-[#0A0A0A]/10 hover:bg-[#0A0A0A] hover:text-white transition-colors cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Phóng to</span>
            </button>
          </div>
        </div>
      )}

      {/* ================================================================
          MOBILE SWIPEABLE 1-UP VIEWPORT + HAIRLINE PROGRESS BAR
         ================================================================ */}
      <div className="md:hidden w-full">
        <div
          className="relative w-full aspect-[4/5] overflow-hidden bg-[#F4F2EE] select-none"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <ProductImage
            key={currentSrc}
            src={currentSrc}
            alt={productName}
            loading="eager"
            fetchPriority="high"
            className="w-full h-full object-cover object-center cursor-zoom-in"
            onClick={() => openLightboxAt(activeIndex)}
          />

          <button
            type="button"
            onClick={() => openLightboxAt(activeIndex)}
            aria-label="Phóng to hình ảnh sản phẩm"
            className="absolute bottom-3 right-3 w-9 h-9 rounded-[2px] bg-white/95 text-[#0A0A0A] inline-flex items-center justify-center border border-[#0A0A0A]/10 cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" aria-hidden="true" />
          </button>

          {safeImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Ảnh trước"
                className="absolute left-2 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-9 h-9 rounded-[2px] bg-white/90 text-[#0A0A0A] border border-[#0A0A0A]/10 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Ảnh tiếp theo"
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-9 h-9 rounded-[2px] bg-white/90 text-[#0A0A0A] border border-[#0A0A0A]/10 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="absolute bottom-3 left-3 px-2 py-0.5 rounded-[2px] bg-[#0A0A0A]/80 text-white text-[10px] font-mono font-bold tabular-nums">
                {activeIndex + 1} / {safeImages.length}
              </span>
            </>
          )}
        </div>

        {/* Hairline Progress Indicator */}
        {safeImages.length > 1 && (
          <div className="w-full h-[2px] bg-[#E5E5E5] mt-1.5 overflow-hidden">
            <div
              className="h-full bg-[#0A0A0A] transition-all duration-fast"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox with 1x/2x Zoom & Mobile Swipe */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Phóng to hình ảnh ${productName}`}
          className="fixed inset-0 z-modal bg-[#0A0A0A]/96 backdrop-blur-sm flex items-center justify-center p-3 sm:p-8"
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
              className="h-10 px-3 rounded-[2px] bg-white/15 text-white hover:bg-white/25 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] border border-white/20 cursor-pointer transition-colors"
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
              className="w-10 h-10 rounded-[2px] bg-white/15 text-white hover:bg-white/25 inline-flex items-center justify-center border border-white/20 cursor-pointer transition-colors"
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
                className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-[2px] bg-white/15 text-white hover:bg-white/25 inline-flex items-center justify-center border border-white/20 cursor-pointer transition-colors"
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
                className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-[2px] bg-white/15 text-white hover:bg-white/25 inline-flex items-center justify-center border border-white/20 cursor-pointer transition-colors"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
              <span className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-[2px] bg-white/15 text-white text-xs font-mono tabular-nums border border-white/15">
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
              className={`object-contain transition-transform duration-base ease-editorial ${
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
