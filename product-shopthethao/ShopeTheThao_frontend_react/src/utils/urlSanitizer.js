/**
 * Defensive URL sanitization helpers for Storefront & Admin UI.
 * Blocks javascript:, vbscript:, data:, protocol-relative //, and control-character bypasses.
 */

const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/g;

export const sanitizeCtaUrl = (raw, fallback = "") => {
  if (typeof raw !== "string") return fallback;
  const cleaned = raw.replace(CONTROL_CHAR_REGEX, "").trim();
  if (!cleaned) return fallback;
  if (cleaned.includes("\\")) return fallback;

  // Allow relative internal routes starting with single "/" (never protocol-relative "//")
  if (cleaned.startsWith("/")) {
    if (cleaned.startsWith("//") || cleaned.startsWith("/\\")) {
      return fallback;
    }
    return cleaned;
  }

  // Allow explicit http(s) URLs only
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
};

export const isExternalHttpUrl = (url) =>
  typeof url === "string" && /^https?:\/\//i.test(url.trim());

export const sanitizeImageUrl = (raw, fallback = "") => {
  if (typeof raw !== "string") return fallback;
  const cleaned = raw.replace(CONTROL_CHAR_REGEX, "").trim();
  if (!cleaned) return fallback;
  if (cleaned.includes("\\")) return fallback;

  const lower = cleaned.toLowerCase();
  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("vbscript:") ||
    lower.startsWith("data:")
  ) {
    return fallback;
  }

  if (lower.startsWith("blob:")) {
    return cleaned;
  }

  if (cleaned.startsWith("/")) {
    if (cleaned.startsWith("//")) return fallback;
    return cleaned;
  }

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
};
