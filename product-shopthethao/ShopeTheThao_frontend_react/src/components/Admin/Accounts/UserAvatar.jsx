import React, { useEffect, useState } from "react";
import { User } from "lucide-react";
import { getUploadImageUrl } from "config/env";

const UserAvatar = ({ src, name = "", size = 40, className = "" }) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  const trimmedSrc = typeof src === "string" ? src.trim() : "";
  const imageUrl = trimmedSrc
    ? /^https?:\/\//i.test(trimmedSrc)
      ? trimmedSrc
      : getUploadImageUrl(trimmedSrc)
    : null;

  const initial = String(name || "").trim().charAt(0).toUpperCase();

  const wrapperStyle = {
    width: size,
    height: size,
    minWidth: size,
    borderRadius: "50%",
    overflow: "hidden",
    flexShrink: 0,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#141413",
    color: "#ffffff",
    fontWeight: 600,
    fontSize: Math.max(12, Math.round(size * 0.4)),
    lineHeight: 1,
    userSelect: "none",
    border: "1px solid rgba(20, 20, 19, 0.08)",
  };

  if (imageUrl && !imgError) {
    return (
      <div className={className} style={wrapperStyle}>
        <img
          src={imageUrl}
          alt={name || "Avatar"}
          loading="lazy"
          onError={() => setImgError(true)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
          }}
        />
      </div>
    );
  }

  return (
    <div className={className} style={wrapperStyle} aria-label={name || "Avatar"}>
      {initial || <User size={Math.round(size * 0.48)} strokeWidth={2} aria-hidden="true" />}
    </div>
  );
};

export default UserAvatar;
