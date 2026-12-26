import React, { useEffect, useRef, useState } from "react";
import { getUploadImageUrl } from "config/env";

// Crisp inline SVG fallback — zero external network requests, never 404s
export const PRODUCT_PLACEHOLDER_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 750" fill="none">
      <rect width="600" height="750" fill="#F2F1EE"/>
      <rect x="48" y="48" width="504" height="654" rx="8" stroke="#E5E4E0" stroke-width="2" stroke-dasharray="8 8"/>
      <g stroke="#A8A29E" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
        <path d="M245 345l35-42 42 50 28-34 45 56H205l40-30z"/>
        <circle cx="252" cy="278" r="14"/>
      </g>
      <text x="300" y="430" text-anchor="middle" fill="#6B6560" font-family="sans-serif" font-size="18" font-weight="600" letter-spacing="2">STYLESTORE</text>
      <text x="300" y="458" text-anchor="middle" fill="#A8A29E" font-family="sans-serif" font-size="13">Hình ảnh đang cập nhật</text>
    </svg>`
  );

const UNREACHABLE_HOSTS = [
  "example.com",
  "assets.adidas.com",
  "brand.assets.adidas.com",
  "static.nike.com",
  "images.puma.com",
  "nb.scene7.com",
  "underarmour.scene7.com",
  "www.sportsshoes.com",
];

const ALLOWED_PUBLIC_IMAGES = new Set([
  "/images/hero-flagship.jpg",
  "/images/auth-editorial.jpg",
]);

export const resolveProductImage = (src, fallback = PRODUCT_PLACEHOLDER_SVG) => {
  if (!src || typeof src !== "string") return fallback;
  const trimmed = src.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith("blob:") || trimmed === PRODUCT_PLACEHOLDER_SVG) return trimmed;
  if (trimmed.startsWith("data:")) return fallback;

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    const isDeadHost = UNREACHABLE_HOSTS.some((host) => trimmed.includes(host));
    return isDeadHost ? fallback : trimmed;
  }

  if (trimmed.startsWith("/images/")) {
    return ALLOWED_PUBLIC_IMAGES.has(trimmed) ? trimmed : fallback;
  }

  return getUploadImageUrl(trimmed, fallback);
};

export const ProductImage = ({
  src,
  fallbackSrcs = [],
  alt = "Sản phẩm StyleStore",
  className = "",
  loading = "lazy",
  decoding = "async",
  fetchPriority,
  ...rest
}) => {
  const candidatesKey = [src, ...(Array.isArray(fallbackSrcs) ? fallbackSrcs : [])]
    .filter(Boolean)
    .join("|");

  const buildCandidateQueue = () => {
    const rawList = [src, ...(Array.isArray(fallbackSrcs) ? fallbackSrcs : [])];
    const resolvedList = [];
    rawList.forEach((item) => {
      const r = resolveProductImage(item);
      if (r && r !== PRODUCT_PLACEHOLDER_SVG && !resolvedList.includes(r)) {
        resolvedList.push(r);
      }
    });
    return resolvedList;
  };

  const [queue, setQueue] = useState(buildCandidateQueue);
  const [attemptIdx, setAttemptIdx] = useState(0);
  const prevKeyRef = useRef(candidatesKey);

  // Skip the mount-time pass (queue is already built by the lazy initializer) -> 1 render per image
  useEffect(() => {
    if (prevKeyRef.current === candidatesKey) return;
    prevKeyRef.current = candidatesKey;
    setQueue(buildCandidateQueue());
    setAttemptIdx(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidatesKey]);

  const currentSrc =
    attemptIdx < queue.length ? queue[attemptIdx] : PRODUCT_PLACEHOLDER_SVG;

  return (
    <img
      src={currentSrc}
      alt={alt}
      width={rest.width || 600}
      height={rest.height || 750}
      loading={loading}
      decoding={decoding}
      {...(fetchPriority ? { fetchpriority: fetchPriority } : {})}
      onError={() => {
        setAttemptIdx((prev) => (prev < queue.length ? prev + 1 : prev));
      }}
      className={className}
      {...rest}
    />
  );
};

export default ProductImage;
