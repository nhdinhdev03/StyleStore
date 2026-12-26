import React, { useEffect, useState } from "react";
import { getUploadImageUrl } from "config/env";

const SIZE_MAP = {
  xs: { px: 28, text: "text-[11px]" },
  sm: { px: 34, text: "text-xs" },
  md: { px: 40, text: "text-sm" },
  lg: { px: 48, text: "text-base" },
  xl: { px: 64, text: "text-xl" },
};

const getInitials = (name) => {
  if (!name || typeof name !== "string") return "U";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const resolveAvatarSrc = (src) => {
  if (!src || typeof src !== "string") return "";
  const trimmed = src.trim();
  if (!trimmed) return "";
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:")
  ) {
    return trimmed;
  }
  return getUploadImageUrl(trimmed, "");
};

export const Avatar = ({
  src,
  name = "",
  alt,
  size = "md",
  pixelSize,
  shape = "circle",
  className = "",
}) => {
  const [imgError, setImgError] = useState(false);
  const resolvedSrc = resolveAvatarSrc(src);

  useEffect(() => {
    setImgError(false);
  }, [resolvedSrc]);

  const preset = SIZE_MAP[size] || SIZE_MAP.md;
  const dim = Number(pixelSize) || preset.px;
  const radiusClass = shape === "square" ? "rounded-md" : "rounded-full";
  const showImage = Boolean(resolvedSrc) && !imgError;

  const hasCustomBg = /\bbg-[^\s]+/.test(className);
  const hasCustomText = /\btext-(?:ink|white|black|brand|accent|slate|gray|red|emerald|amber|blue|\[)/.test(className);

  return (
    <span
      style={{ width: dim, height: dim }}
      data-keep-round={shape === "circle" ? "true" : undefined}
      className={[
        "relative inline-flex items-center justify-center shrink-0 overflow-hidden select-none",
        "font-semibold border border-line",
        !hasCustomBg ? "bg-brand" : "",
        !hasCustomText ? "text-white" : "",
        radiusClass,
        preset.text,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={alt || name || "Ảnh đại diện"}
    >
      {showImage ? (
        <img
          src={resolvedSrc}
          alt={alt || name || "Ảnh đại diện"}
          width={dim}
          height={dim}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span aria-hidden="true" className="leading-none tracking-tight">
          {getInitials(name)}
        </span>
      )}
    </span>
  );
};

export default Avatar;
