/**
 * Chuẩn hóa chuỗi tiếng Việt: bỏ dấu thanh, chuyển đ/Đ -> d, viết thường và gọn khoảng trắng.
 * Ví dụ: "Vớ Cổ Cao" -> "vo co cao", "Đồng Nai" -> "dong nai".
 */
export const normalizeVietnamese = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

export const matchesVietnamese = (query, ...fields) => {
  const needle = normalizeVietnamese(query);
  if (!needle) return true;
  return fields.some((field) => normalizeVietnamese(field).includes(needle));
};

export default matchesVietnamese;
