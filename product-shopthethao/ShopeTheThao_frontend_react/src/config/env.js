function resolveApiBaseUrl() {
  const configured = (import.meta.env.VITE_API_URL || "http://localhost:8081/api").trim();
  if (typeof window === "undefined") return configured;
  try {
    const parsed = new URL(configured);
    const pageHost = window.location.hostname;
    const isConfiguredLocal =
      parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    const isPageLocal = pageHost === "localhost" || pageHost === "127.0.0.1";
    // When accessed from another device over LAN during Vite dev (e.g. http://192.168.1.69:3000),
    // route /api through the Vite dev proxy on the same origin/port 3000 so phones never hit
    // port 8081 firewall/CORS issues.
    if (isConfiguredLocal && pageHost && !isPageLocal) {
      if (import.meta.env.DEV) {
        return `${window.location.origin}/api`;
      }
      parsed.hostname = pageHost;
      return parsed.toString().replace(/\/+$/, "");
    }
  } catch {
    // Keep configured value if relative or non-URL
  }
  return configured;
}

export const API_BASE_URL = resolveApiBaseUrl();

export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

export const GOOGLE_CLIENT_ID =
  (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();

export const TURNSTILE_SITE_KEY =
  (import.meta.env.VITE_TURNSTILE_SITE_KEY || "").trim();

export const getUploadImageUrl = (imageName, fallback = "") => {
  if (!imageName || typeof imageName !== "string") return fallback;
  const trimmed = imageName.replace(/[\u0000-\u001F\u007F]/g, "").trim();
  if (!trimmed) return fallback;
  const lower = trimmed.toLowerCase();
  // Reject unsafe URI schemes from persisted DB values
  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("vbscript:") ||
    lower.startsWith("data:") ||
    trimmed.startsWith("//")
  ) {
    return fallback;
  }
  if (
    lower.startsWith("http://") ||
    lower.startsWith("https://") ||
    lower.startsWith("blob:")
  ) {
    return trimmed;
  }
  const cleanBase = API_BASE_URL.replace(/\/+$/, "");
  const cleanName = trimmed.replace(/^\/+/, "");
  const encodedName = cleanName
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
  return `${cleanBase}/upload/${encodedName}`;
};
