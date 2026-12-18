/**
 * Vietnam 2-level administrative address utilities (Dataset v5.2.0 — 34 Provinces/Cities, 3,321 Wards).
 * All province & ward data is loaded dynamically from Backend SQL Server (/api/locations/**).
 */

export const PROVINCE_SEARCH_ALIASES = {
  hcm: "79",
  tphcm: "79",
  "tp hcm": "79",
  saigon: "79",
  "sai gon": "79",
  sg: "79",
  hn: "01",
  hanoi: "01",
  "ha noi": "01",
  dn: "48",
  danang: "48",
  "da nang": "48",
  hp: "31",
  haiphong: "31",
  "hai phong": "31",
  ct: "92",
  cantho: "92",
  "can tho": "92",
  hue: "46",
  "thua thien hue": "46",
};

export const normalizeSearchText = (str) =>
  String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const normalizeGeoUnitName = (str) =>
  normalizeSearchText(str)
    .replace(/\b(tp|thanh pho|tinh|phuong|xa|thi tran|dac khu|quan|huyen)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const isPlaceholderAddressPart = (val) => {
  const norm = normalizeSearchText(val);
  return (
    !norm ||
    norm === "chua cap nhat" ||
    norm === "viet nam" ||
    norm === "vietnam"
  );
};

export const cleanAddressStreet = (rawStreet) => {
  const parts = String(rawStreet || "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s && !isPlaceholderAddressPart(s));
  return parts.join(", ");
};

export const formatVietnamAddress = ({ street, ward, province } = {}) => {
  return [
    cleanAddressStreet(street),
    !isPlaceholderAddressPart(ward) ? String(ward || "").trim() : "",
    !isPlaceholderAddressPart(province) ? String(province || "").trim() : "",
  ]
    .filter(Boolean)
    .join(", ");
};

export const matchProvinceFromList = (provinces, rawInput) => {
  if (!Array.isArray(provinces) || provinces.length === 0 || !rawInput) {
    return null;
  }
  const trimmed = String(rawInput).trim();
  if (!trimmed || isPlaceholderAddressPart(trimmed)) return null;

  const byCode = provinces.find((p) => String(p.code) === trimmed);
  if (byCode) return byCode;

  const norm = normalizeSearchText(trimmed);
  const compact = norm.replace(/\s+/g, "");
  const aliasCode = PROVINCE_SEARCH_ALIASES[norm] || PROVINCE_SEARCH_ALIASES[compact];
  if (aliasCode) {
    const byAlias = provinces.find((p) => String(p.code) === aliasCode);
    if (byAlias) return byAlias;
  }

  const unitNorm = normalizeGeoUnitName(trimmed);
  if (!unitNorm) return null;

  return (
    provinces.find(
      (p) =>
        normalizeGeoUnitName(p.name) === unitNorm ||
        normalizeGeoUnitName(p.fullName) === unitNorm ||
        normalizeGeoUnitName(p.nameEn) === unitNorm
    ) ||
    provinces.find(
      (p) =>
        unitNorm.includes(normalizeGeoUnitName(p.name)) ||
        normalizeGeoUnitName(p.name).includes(unitNorm)
    ) ||
    null
  );
};

export const matchWardFromList = (wards, rawInput) => {
  if (!Array.isArray(wards) || wards.length === 0 || !rawInput) {
    return null;
  }
  const trimmed = String(rawInput).trim();
  if (!trimmed || isPlaceholderAddressPart(trimmed)) return null;

  const byCode = wards.find((w) => String(w.code) === trimmed);
  if (byCode) return byCode;

  const norm = normalizeSearchText(trimmed);
  const exact = wards.find(
    (w) =>
      normalizeSearchText(w.fullName) === norm ||
      normalizeSearchText(w.name) === norm
  );
  if (exact) return exact;

  const unitNorm = normalizeGeoUnitName(trimmed);
  if (!unitNorm) return null;

  return (
    wards.find(
      (w) =>
        normalizeGeoUnitName(w.name) === unitNorm ||
        normalizeGeoUnitName(w.fullName) === unitNorm
    ) || null
  );
};

export const filterProvinces = (provinces, query) => {
  if (!Array.isArray(provinces)) return [];
  const normQ = normalizeSearchText(query);
  if (!normQ) return provinces;
  const compactQ = normQ.replace(/\s+/g, "");
  const aliasCode = PROVINCE_SEARCH_ALIASES[normQ] || PROVINCE_SEARCH_ALIASES[compactQ];

  return provinces.filter((p) => {
    if (aliasCode && String(p.code) === aliasCode) return true;
    const fields = [p.fullName, p.name, p.nameEn, p.codeName, p.code, p.postalCodePrefix];
    return fields.some((f) => {
      if (!f) return false;
      const nf = normalizeSearchText(f);
      return nf.includes(normQ) || nf.replace(/\s+/g, "").includes(compactQ);
    });
  });
};

export const filterWards = (wards, query) => {
  if (!Array.isArray(wards)) return [];
  const normQ = normalizeSearchText(query);
  if (!normQ) return wards;
  const compactQ = normQ.replace(/\s+/g, "");

  return wards.filter((w) => {
    const fields = [w.fullName, w.name, w.nameEn, w.codeName, w.code, w.postalCode];
    return fields.some((f) => {
      if (!f) return false;
      const nf = normalizeSearchText(f);
      return nf.includes(normQ) || nf.replace(/\s+/g, "").includes(compactQ);
    });
  });
};

export const getProvinceUnitBadge = (unitId) =>
  Number(unitId) === 1 ? "TP" : "Tỉnh";

export const getWardUnitBadge = (unitId) => {
  switch (Number(unitId)) {
    case 3:
      return "Phường";
    case 4:
      return "Xã";
    case 5:
      return "Đặc khu";
    default:
      return "";
  }
};
