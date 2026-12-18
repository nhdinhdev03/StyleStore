export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8081/api";

export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

export const GOOGLE_CLIENT_ID =
  (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();

export const TURNSTILE_SITE_KEY =
  (import.meta.env.VITE_TURNSTILE_SITE_KEY || "").trim();

export const getUploadImageUrl = (imageName, fallback = "") => {
  if (!imageName) return fallback;
  if (
    imageName.startsWith("http://") ||
    imageName.startsWith("https://") ||
    imageName.startsWith("data:") ||
    imageName.startsWith("blob:")
  ) {
    return imageName;
  }
  const cleanBase = API_BASE_URL.replace(/\/+$/, "");
  const cleanName = imageName.replace(/^\/+/, "");
  const encodedName = cleanName
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
  return `${cleanBase}/upload/${encodedName}`;
};
