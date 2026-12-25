import {
  getActionMeta,
  getOperationMeta,
  isAuthActionType,
} from "pages/Admin/UserHistory/actionMeta";

const ORDER_ACTION_TYPES = new Set([
  "CREATE_ORDER",
  "UPDATE_ORDER_STATUS",
  "CANCEL_ORDER",
]);

export const ROLE_LEVELS = {
  ADMIN: 4,
  MANAGER: 3,
  STAFF: 2,
  USER: 1,
};

export const ROLE_BADGE_MAP = {
  ADMIN: {
    code: "ADMIN",
    label: "Quản trị viên",
    fullLabel: "Quản trị viên hệ thống",
    tagColor: "red",
    pillClass: "bg-red-50 text-red-700 border-red-200",
    level: 4,
  },
  MANAGER: {
    code: "MANAGER",
    label: "Quản lý",
    fullLabel: "Quản lý vận hành",
    tagColor: "blue",
    pillClass: "bg-blue-50 text-blue-700 border-blue-200",
    level: 3,
  },
  STAFF: {
    code: "STAFF",
    label: "Nhân viên",
    fullLabel: "Nhân viên cửa hàng",
    tagColor: "cyan",
    pillClass: "bg-teal-50 text-teal-700 border-teal-200",
    level: 2,
  },
  USER: {
    code: "USER",
    label: "Khách hàng",
    fullLabel: "Khách hàng",
    tagColor: "default",
    pillClass: "bg-stone-100 text-stone-700 border-stone-200",
    level: 1,
  },
};

export const normalizeRoleCode = (rawRole) => {
  if (!rawRole) return "USER";
  const upper = String(rawRole).trim().toUpperCase().replace(/^ROLE_/, "");
  if (upper.includes("ADMIN")) return "ADMIN";
  if (upper.includes("MANAGER")) return "MANAGER";
  if (
    upper.includes("STAFF") ||
    upper.includes("SUPPLIER") ||
    upper.includes("SELLER") ||
    upper.includes("SUPPORT") ||
    upper.includes("MARKETING")
  ) {
    return "STAFF";
  }
  return "USER";
};

export const getRoleLevel = (rolesOrString) => {
  if (!rolesOrString) return ROLE_LEVELS.USER;
  const list = Array.isArray(rolesOrString)
    ? rolesOrString
    : String(rolesOrString).split(/[,;/|]+/);
  let maxLevel = ROLE_LEVELS.USER;
  list.forEach((r) => {
    const code = normalizeRoleCode(r);
    const lv = ROLE_LEVELS[code] || ROLE_LEVELS.USER;
    if (lv > maxLevel) maxLevel = lv;
  });
  return maxLevel;
};

export const getRoleBadgeMeta = (roleOrRecord) => {
  if (roleOrRecord && typeof roleOrRecord === "object") {
    const code = normalizeRoleCode(
      roleOrRecord.highestRole || roleOrRecord.userRole || "USER"
    );
    return ROLE_BADGE_MAP[code] || ROLE_BADGE_MAP.USER;
  }
  const code = normalizeRoleCode(roleOrRecord);
  return ROLE_BADGE_MAP[code] || ROLE_BADGE_MAP.USER;
};

/**
 * Frontend defense-in-depth filter matching Backend UserHistoryService.canViewerSee().
 * - ADMIN (4): sees all logs (auth + system) across all roles.
 * - MANAGER (3): sees auth logs of self + STAFF + USER (never ADMIN, never other MANAGER, never system ops).
 * - STAFF (2): sees auth logs of self + USER (never ADMIN, MANAGER, other STAFF, never system ops).
 */
export const canViewerSeeHistoryRecord = (record, viewerRoles, viewerUserId) => {
  if (!record) return false;
  const viewerLevel = getRoleLevel(viewerRoles);
  if (viewerLevel >= ROLE_LEVELS.ADMIN) {
    return true;
  }
  if (!isAuthActionType(record.actionType)) {
    return false;
  }
  const accountLevel = Number(record.roleLevel) || getRoleLevel(record.highestRole || record.userRole);
  const noteRoleMatch = String(record.note || "").match(/vai\s*trò\s*:\s*([^\r\n—]+)/i);
  const noteLevel = noteRoleMatch ? getRoleLevel(noteRoleMatch[1]) : 0;
  const targetLevel = Math.max(accountLevel, noteLevel);

  const isSelf =
    Boolean(viewerUserId) &&
    Boolean(record.userId) &&
    String(viewerUserId).toLowerCase() === String(record.userId).toLowerCase();

  if (isSelf) {
    return targetLevel <= viewerLevel;
  }
  return targetLevel < viewerLevel;
};

export const getVisibleRoleFilterOptions = (viewerRoles) => {
  const level = getRoleLevel(viewerRoles);
  const options = [{ value: "ALL", label: "Tất cả vai trò" }];
  if (level >= ROLE_LEVELS.ADMIN) {
    options.push(
      { value: "ADMIN", label: "Quản trị viên (ADMIN)" },
      { value: "MANAGER", label: "Quản lý vận hành (MANAGER)" },
      { value: "STAFF", label: "Nhân viên cửa hàng (STAFF)" },
      { value: "USER", label: "Khách hàng (USER)" }
    );
  } else if (level >= ROLE_LEVELS.MANAGER) {
    options.push(
      { value: "MANAGER", label: "Quản lý vận hành (cá nhân)" },
      { value: "STAFF", label: "Nhân viên cửa hàng" },
      { value: "USER", label: "Khách hàng" }
    );
  } else {
    options.push(
      { value: "STAFF", label: "Nhân viên (cá nhân)" },
      { value: "USER", label: "Khách hàng" }
    );
  }
  return options;
};

export const extractOrderIdFromLog = (record) => {
  if (!record) return null;
  const actionType = String(record.actionType || "").toUpperCase();
  const note = String(record.note || "");

  const explicitMatch = note.match(
    /(?:đơn hàng|hóa đơn|invoice|order)[^#\d]{0,20}#?(\d+)/i
  );
  if (explicitMatch && explicitMatch[1]) {
    return explicitMatch[1];
  }

  if (ORDER_ACTION_TYPES.has(actionType)) {
    const hashMatch = note.match(/#(\d+)/);
    if (hashMatch && hashMatch[1]) {
      return hashMatch[1];
    }
  }

  return null;
};

export const formatCurrencyInText = (text) => {
  if (!text) return "";
  return String(text).replace(
    /(\d{4,})(?:\.00)?\s*(₫|đ|VND)/gi,
    (_, digits, symbol) => {
      const num = Number(digits);
      if (Number.isNaN(num)) return `${digits}${symbol}`;
      return `${num.toLocaleString("vi-VN")}₫`;
    }
  );
};

export const parseDeviceInfoDetailed = (ua) => {
  if (!ua || typeof ua !== "string" || !ua.trim() || ua.trim().toLowerCase() === "unknown") {
    return {
      browser: "Không xác định",
      os: "",
      deviceType: "desktop",
      label: "Không xác định",
    };
  }

  const raw = ua.trim();
  let browser = "Trình duyệt";
  if (/Edg\//i.test(raw)) browser = "Microsoft Edge";
  else if (/OPR\/|Opera/i.test(raw)) browser = "Opera";
  else if (/Chrome\//i.test(raw) && !/Chromium/i.test(raw)) browser = "Chrome";
  else if (/Firefox\//i.test(raw)) browser = "Firefox";
  else if (/Safari\//i.test(raw) && !/Chrome/i.test(raw)) browser = "Safari";
  else if (/PostmanRuntime|curl|Java|Insomnia/i.test(raw)) browser = "API Client";

  let os = "";
  let deviceType = "desktop";
  if (/iPhone|iPad|iOS/i.test(raw)) {
    os = /iPad/i.test(raw) ? "iPadOS" : "iOS";
    deviceType = "mobile";
  } else if (/Android/i.test(raw)) {
    os = "Android";
    deviceType = "mobile";
  } else if (/Windows NT/i.test(raw)) {
    os = "Windows";
  } else if (/Mac OS X|Macintosh/i.test(raw)) {
    os = "macOS";
  } else if (/Linux/i.test(raw)) {
    os = "Linux";
  }

  if (browser === "Trình duyệt" && !os) {
    const shortRaw = raw.length > 36 ? `${raw.slice(0, 36)}...` : raw;
    return { browser: shortRaw, os: "", deviceType: "desktop", label: shortRaw };
  }

  return {
    browser,
    os,
    deviceType,
    label: os ? `${browser} · ${os}` : browser,
  };
};

export const parseDeviceInfo = (ua) => parseDeviceInfoDetailed(ua).label;

export const formatIpDisplay = (ip) => {
  if (!ip || ip === "unknown") return "Không rõ IP";
  const clean = String(ip).trim();
  if (clean === "127.0.0.1" || clean === "::1" || clean === "0:0:0:0:0:0:0:1") {
    return "127.0.0.1 (Local)";
  }
  return clean;
};

export const formatRelativeTimeVi = (dateString) => {
  try {
    if (!dateString) return "";
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return "";

    const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
    if (diffSec < 60) return "Vừa xong";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} phút trước`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour} giờ trước`;
    const diffDay = Math.floor(diffHour / 24);
    if (diffDay < 7) return `${diffDay} ngày trước`;

    return date.toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return dateString || "";
  }
};

const stripOuterQuotes = (v) => {
  const s = String(v ?? "").trim();
  if (s.length >= 2 && s.startsWith("'") && s.endsWith("'")) {
    return s.slice(1, -1);
  }
  return s;
};

const tryParseDiffPair = (field, rawValue) => {
  if (!rawValue) return null;
  const arrowMatch = rawValue.match(/^(.+?)\s*(?:->|→)\s*(.+)$/);
  if (!arrowMatch) return null;
  return {
    field: field.trim(),
    before: stripOuterQuotes(arrowMatch[1]),
    after: stripOuterQuotes(arrowMatch[2]),
  };
};

export const parseLogSegments = (note) => {
  if (!note || typeof note !== "string") {
    return { headline: "", keyValues: [], changes: [], lines: [] };
  }

  const formatted = formatCurrencyInText(note).trim();
  const rawLines = formatted
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (rawLines.length === 1 && rawLines[0].includes("—")) {
    const parts = rawLines[0]
      .split(/\s+—\s+/)
      .map((p) => p.trim())
      .filter(Boolean);
    const headline = parts[0] || "";
    const keyValues = [];
    const changes = [];
    const extraLines = [];

    parts.slice(1).forEach((part) => {
      const colonIdx = part.indexOf(":");
      if (colonIdx > 0 && colonIdx < 32) {
        const label = part.slice(0, colonIdx).trim();
        const value = part.slice(colonIdx + 1).trim();
        const diff = tryParseDiffPair(label, value);
        if (diff) changes.push(diff);
        else keyValues.push({ label, value });
      } else {
        extraLines.push(part);
      }
    });

    return { headline, keyValues, changes, lines: extraLines };
  }

  const keyValues = [];
  const changes = [];
  const lines = [];
  let headline = "";
  let pendingField = null;
  let pendingOld = null;

  rawLines.forEach((line, idx) => {
    // Nested old/new format: "- Tên danh mục:" followed by "+ Cũ: ..." and "+ Mới: ..."
    if (line.startsWith("+ ")) {
      const body = line.slice(2).trim();
      const colonIdx = body.indexOf(":");
      if (colonIdx > 0 && colonIdx < 36) {
        const label = body.slice(0, colonIdx).trim();
        const value = body.slice(colonIdx + 1).trim();
        const lowLabel = label.toLowerCase();
        if (lowLabel === "cũ" && pendingField) {
          pendingOld = stripOuterQuotes(value);
          return;
        }
        if (lowLabel === "mới" && pendingField) {
          changes.push({
            field: pendingField,
            before: pendingOld ?? "Trống",
            after: stripOuterQuotes(value),
          });
          pendingField = null;
          pendingOld = null;
          return;
        }
        const diff = tryParseDiffPair(label, value);
        if (diff) {
          changes.push(diff);
          return;
        }
        keyValues.push({ label, value: stripOuterQuotes(value) });
        return;
      }
      lines.push(body);
      return;
    }

    if (line.startsWith("- ")) {
      pendingField = null;
      pendingOld = null;
      const body = line.slice(2).trim();
      const colonIdx = body.indexOf(":");
      if (colonIdx > 0 && colonIdx < 40) {
        const label = body.slice(0, colonIdx).trim();
        const value = body.slice(colonIdx + 1).trim();
        const low = label.toLowerCase();

        if (!value && low !== "thuộc tính thay đổi") {
          pendingField = label;
          return;
        }
        if (low === "thuộc tính thay đổi") {
          return;
        }
        const diff = tryParseDiffPair(label, value);
        if (diff) {
          changes.push(diff);
        } else {
          keyValues.push({ label, value });
        }
      } else {
        lines.push(body);
      }
      return;
    }

    if (idx === 0) {
      headline = line;
    } else if (!/^Chi tiết.*:?$/i.test(line)) {
      lines.push(line);
    }
  });

  return { headline, keyValues, changes, lines };
};

const REDUNDANT_AUTH_KEYS = new Set(["id", "họ tên", "vai trò", "thời gian"]);
const STRUCTURAL_META_KEYS = new Set(["trang", "thao tác", "đối tượng"]);

/**
 * Builds rich, structured, human-readable summary fields for Notification cards,
 * Activity Log table rows, and Detail Modals (who, action op, page, target, and attribute diffs).
 */
export const buildReadableActivitySummary = (item) => {
  if (!item) {
    return {
      actorName: "Hệ thống",
      actionLabel: "Hoạt động",
      actionColor: "default",
      opType: "SYSTEM",
      opMeta: getOperationMeta("SYSTEM"),
      pageLabel: "Hệ thống",
      targetLabel: "",
      route: null,
      headline: "Hoạt động hệ thống",
      detailLine: "",
      diffPreview: "",
      method: "",
      changes: [],
      highlights: [],
      deviceLabel: "Không xác định",
      deviceType: "desktop",
      ipLabel: "Không rõ IP",
      roleMeta: ROLE_BADGE_MAP.USER,
      parsed: { headline: "", keyValues: [], changes: [], lines: [] },
    };
  }

  const actionMeta = getActionMeta(item.actionType);
  const roleMeta = getRoleBadgeMeta(item);
  const actorName = item.username || item.userId || "Hệ thống";
  const parsed = parseLogSegments(item.note);
  const device = parseDeviceInfoDetailed(item.deviceInfo);
  const ipLabel = formatIpDisplay(item.ipAddress);

  const kvMap = new Map();
  parsed.keyValues.forEach(({ label, value }) => {
    kvMap.set(label.toLowerCase(), value);
  });

  const method = kvMap.get("phương thức") || "";
  const reason = kvMap.get("lý do") || kvMap.get("lý do khóa") || "";
  const isAuth = isAuthActionType(item.actionType);

  let pageLabel = kvMap.get("trang") || actionMeta.modulePage || "Hệ thống";
  let opLabelOverride = kvMap.get("thao tác") || "";
  const targetLabel = kvMap.get("đối tượng") || "";

  let opType = actionMeta.op || "SYSTEM";
  const noteLower = String(item.note || "").toLowerCase();
  if (opType === "SYSTEM") {
    if (opLabelOverride.toLowerCase().includes("xóa") || noteLower.includes("xóa") || noteLower.includes("thùng rác")) opType = "DELETE";
    else if (opLabelOverride.toLowerCase().includes("thêm") || opLabelOverride.toLowerCase().includes("tạo") || noteLower.includes("thêm mới") || noteLower.includes("tạo mới")) opType = "CREATE";
    else if (opLabelOverride.toLowerCase().includes("khôi phục") || noteLower.includes("khôi phục")) opType = "RESTORE";
    else if (opLabelOverride.toLowerCase().includes("sửa") || opLabelOverride.toLowerCase().includes("cập nhật") || noteLower.includes("cập nhật") || parsed.changes.length > 0) opType = "UPDATE";
  }
  const opMeta = {
    ...getOperationMeta(opType),
    ...(opLabelOverride ? { label: opLabelOverride } : {}),
  };

  let headline = parsed.headline || actionMeta.label;
  headline = headline.replace(/\s*\((?:GET|POST|PUT|PATCH|DELETE)\s+\/api\/[^)]+\)/i, "").trim();

  if (isAuth) {
    switch (String(item.actionType || "").toUpperCase()) {
      case "LOGIN":
        headline = method
          ? `${actorName} đăng nhập qua ${method}`
          : `${actorName} đã đăng nhập hệ thống`;
        break;
      case "LOGOUT":
        headline = `${actorName} đã đăng xuất khỏi hệ thống`;
        break;
      case "LOGIN_FAILED":
        headline = reason
          ? `${actorName} đăng nhập thất bại: ${reason}`
          : `${actorName} đăng nhập thất bại`;
        break;
      case "SIGNUP":
        headline = method
          ? `${actorName} đăng ký tài khoản (${method})`
          : `${actorName} đăng ký tài khoản mới`;
        break;
      case "RELOGIN":
        headline = `${actorName} đăng nhập lại phiên làm việc`;
        break;
      default:
        headline = `${actorName} — ${actionMeta.label}`;
        break;
    }
  }

  const highlights = parsed.keyValues.filter(({ label }) => {
    const low = label.toLowerCase();
    if (isAuth && REDUNDANT_AUTH_KEYS.has(low)) return false;
    if (STRUCTURAL_META_KEYS.has(low)) return false;
    return true;
  });

  const changes = parsed.changes || [];
  let diffPreview = "";
  if (changes.length > 0) {
    const first = changes[0];
    diffPreview = `${first.field}: ${first.before} → ${first.after}`;
    if (changes.length > 1) {
      diffPreview += ` (+${changes.length - 1} thuộc tính)`;
    }
  }

  let detailLine = "";
  if (isAuth) {
    const parts = [];
    if (reason && !headline.includes(reason)) parts.push(`Lý do: ${reason}`);
    if (item.userEmail) parts.push(item.userEmail);
    parts.push(device.label);
    if (item.ipAddress) parts.push(`IP ${ipLabel}`);
    detailLine = parts.filter(Boolean).join(" · ");
  } else {
    const summaryParts = [];
    if (diffPreview) {
      summaryParts.push(diffPreview);
    } else if (highlights.length > 0) {
      summaryParts.push(
        ...highlights.slice(0, 2).map((kv) => `${kv.label}: ${kv.value}`)
      );
    } else if (targetLabel) {
      summaryParts.push(targetLabel);
    } else if (parsed.lines.length > 0) {
      summaryParts.push(parsed.lines[0]);
    }
    detailLine = summaryParts.filter(Boolean).join(" · ") || `${actorName} · ${device.label} · IP ${ipLabel}`;
  }

  return {
    actorName,
    actionLabel: actionMeta.label,
    actionColor: actionMeta.color,
    opType,
    opMeta,
    pageLabel,
    targetLabel,
    route: actionMeta.route || null,
    headline,
    detailLine,
    diffPreview,
    method,
    changes,
    highlights,
    deviceLabel: device.label,
    deviceType: device.deviceType,
    ipLabel,
    roleMeta,
    parsed,
  };
};
