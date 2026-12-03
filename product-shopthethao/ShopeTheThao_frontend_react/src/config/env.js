export const API_BASE_URL =
  process.env.REACT_APP_ShopeTheThao_PRODUCTION_REST_API ||
  "http://localhost:8081/api";

export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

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
  return `${cleanBase}/upload/${cleanName}`;
};
