const ORDER_ACTION_TYPES = new Set([
  "CREATE_ORDER",
  "UPDATE_ORDER_STATUS",
  "CANCEL_ORDER",
]);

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

export const parseDeviceInfo = (ua) => {
  if (!ua || typeof ua !== "string" || !ua.trim()) {
    return "Không xác định";
  }

  const raw = ua.trim();
  let browser = "Trình duyệt";
  if (/Edg\//i.test(raw)) browser = "Microsoft Edge";
  else if (/OPR\/|Opera/i.test(raw)) browser = "Opera";
  else if (/Chrome\//i.test(raw) && !/Chromium/i.test(raw)) browser = "Chrome";
  else if (/Firefox\//i.test(raw)) browser = "Firefox";
  else if (/Safari\//i.test(raw) && !/Chrome/i.test(raw)) browser = "Safari";
  else if (/PostmanRuntime|curl|Java/i.test(raw)) browser = "API Client";

  let os = "";
  if (/Windows NT/i.test(raw)) os = "Windows";
  else if (/Android/i.test(raw)) os = "Android";
  else if (/iPhone|iPad|iOS/i.test(raw)) os = "iOS";
  else if (/Mac OS X|Macintosh/i.test(raw)) os = "macOS";
  else if (/Linux/i.test(raw)) os = "Linux";

  if (browser === "Trình duyệt" && !os) {
    return raw.length > 36 ? `${raw.slice(0, 36)}...` : raw;
  }
  return os ? `${browser} · ${os}` : browser;
};

export const parseLogSegments = (note) => {
  if (!note || typeof note !== "string") {
    return { headline: "", keyValues: [], lines: [] };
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
    const extraLines = [];

    parts.slice(1).forEach((part) => {
      const colonIdx = part.indexOf(":");
      if (colonIdx > 0 && colonIdx < 32) {
        keyValues.push({
          label: part.slice(0, colonIdx).trim(),
          value: part.slice(colonIdx + 1).trim(),
        });
      } else {
        extraLines.push(part);
      }
    });

    return { headline, keyValues, lines: extraLines };
  }

  const keyValues = [];
  const lines = [];
  let headline = "";

  rawLines.forEach((line, idx) => {
    if (line.startsWith("- ")) {
      const body = line.slice(2).trim();
      const colonIdx = body.indexOf(":");
      if (colonIdx > 0 && colonIdx < 32) {
        keyValues.push({
          label: body.slice(0, colonIdx).trim(),
          value: body.slice(colonIdx + 1).trim(),
        });
      } else {
        lines.push(body);
      }
    } else if (idx === 0) {
      headline = line;
    } else if (!/^Chi tiết:?$/i.test(line)) {
      lines.push(line);
    }
  });

  return { headline, keyValues, lines };
};
