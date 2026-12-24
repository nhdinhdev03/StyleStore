import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  DatePicker,
  Select,
  Radio,
  Switch,
  Tag,
  Tooltip,
  Popconfirm,
  Row,
  Col,
  Tabs,
} from "antd";
import {
  Megaphone,
  Plus,
  Sparkles,
  Code2,
  LayoutTemplate,
  Upload as UploadIcon,
  Download,
  Eye,
  Calendar,
  CheckCircle2,
  Image as ImageIcon,
  FileCode2,
  Maximize2,
  Trash2,
  PanelTop,
  Palette,
} from "lucide-react";
import dayjs from "dayjs";
import announcementsApi from "api/Admin/Announcements/announcementsApi";
import uploadApi from "api/service/uploadApi";
import AnnouncementStage, { hasBuiltInCloseControl } from "components/common/AnnouncementStage";
import AnnouncementTopBarPreview from "components/common/AnnouncementTopBarPreview";
import ActionColumn from "components/Admin/tableColumns/ActionColumn";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
} from "components/Admin";
import AdminStatStrip from "components/Admin/common/AdminStatStrip";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import useClientPagination from "hooks/useClientPagination";
import {
  ANNOUNCEMENT_THEMES,
  ANNOUNCEMENT_EFFECTS,
  DISPLAY_SCOPE_OPTIONS,
  DISPLAY_FREQUENCY_OPTIONS,
  POPUP_SIZE_OPTIONS,
  TICKER_ANIMATION_OPTIONS,
  TOP_BAR_THEMES,
  TOP_BAR_PRESETS,
  getPopupSizeConfig,
  TEMPLATE_HOLIDAY_PRESETS,
  CUSTOM_CODE_PRESETS,
  parseImportedHtmlDocument,
} from "constants/announcementPresets";
import { matchesVietnamese } from "utils/vietnameseSearch";
import { CONNECTING_MESSAGE, getFriendlyApiError } from "utils/networkStatus";
import { toast as message } from "components/ui/Toast";

const notifyAnnouncementsChanged = () => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("announcements-updated"));
  try {
    localStorage.setItem("stylestore_announcements_updated", String(Date.now()));
  } catch {
    // Ignore storage quota or private browsing errors
  }
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const channel = new BroadcastChannel("stylestore_announcements");
      channel.postMessage({ type: "UPDATED", at: Date.now() });
      channel.close();
    } catch {
      // Ignore unsupported BroadcastChannel errors
    }
  }
};

const { RangePicker } = DatePicker;
const { TextArea } = Input;

const getAnnouncementStatus = (item) => {
  if (!item?.isActive) {
    return { key: "INACTIVE", label: "Đang tắt", color: "default" };
  }
  const now = dayjs();
  const starts = item?.startsAt ? dayjs(item.startsAt) : null;
  const ends = item?.endsAt ? dayjs(item.endsAt) : null;
  if (starts && now.isBefore(starts)) {
    return { key: "SCHEDULED", label: "Đã lên lịch", color: "blue" };
  }
  if (ends && !now.isBefore(ends)) {
    return { key: "EXPIRED", label: "Hết hạn", color: "orange" };
  }
  return { key: "LIVE", label: "Đang hiển thị", color: "green" };
};

const SCOPE_LABELS = {
  HOME_ONLY: "Trang chủ (/)",
  ALL_STOREFRONT: "Toàn trang",
};

const FREQ_LABELS = {
  ONCE_PER_SESSION: "1 lần/phiên",
  ONCE_PER_DAY: "1 lần/ngày",
  EVERY_VISIT: "Mỗi lần vào",
};

const SIZE_SHORT_LABELS = {
  MEDIUM: "Vừa",
  LARGE: "Lớn",
  XLARGE: "Rất lớn",
  FULLSCREEN: "Toàn màn hình",
};

const TICKER_ANIM_LABELS = {
  FADE: "Fade",
  SLIDE: "Slide",
  MARQUEE: "Chạy chữ",
};

const isTopBarItem = (item) =>
  String(item?.displayType || "POPUP").toUpperCase() === "TOP_BAR";

const looksLikeFullHtmlDoc = (text = "") =>
  /<!DOCTYPE|<html\b|<style\b|<script\b/i.test(String(text || ""));

const AdminAnnouncements = () => {
  const isMobile = useIsMobileViewport(768);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [previewItem, setPreviewItem] = useState(null);
  const [mobileDetailItem, setMobileDetailItem] = useState(null);
  const [activeCodeTab, setActiveCodeTab] = useState("html");

  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [modeFilter, setModeFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("PRIORITY_DESC");

  const htmlFileInputRef = useRef(null);
  const imageFileInputRef = useRef(null);

  const [form] = Form.useForm();
  const watchedValues = Form.useWatch([], form);
  const watchedDisplayType = Form.useWatch("displayType", form) || "POPUP";
  const watchedMode = Form.useWatch("renderMode", form) || "TEMPLATE";

  const fetchAnnouncements = useCallback(async () => {
    setLoading(true);
    try {
      const list = await announcementsApi.getAll();
      setItems(list);
      setFetchError(null);
    } catch (err) {
      setItems([]);
      setFetchError(err);
      if (!err?.isNetworkError) {
        message.error(getFriendlyApiError(err, "Không thể tải danh sách thông báo dịp lễ."));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  useEffect(() => {
    const onReconnected = () => fetchAnnouncements();
    window.addEventListener("ss:be-reconnected", onReconnected);
    return () => window.removeEventListener("ss:be-reconnected", onReconnected);
  }, [fetchAnnouncements]);

  const stats = useMemo(() => {
    let live = 0;
    let topBars = 0;
    let popups = 0;
    items.forEach((item) => {
      const st = getAnnouncementStatus(item).key;
      if (st === "LIVE") live += 1;
      if (isTopBarItem(item)) topBars += 1;
      else popups += 1;
    });
    return { total: items.length, live, topBars, popups };
  }, [items]);

  const activeFilterCount =
    (typeFilter !== "ALL" ? 1 : 0) +
    (statusFilter !== "ALL" ? 1 : 0) +
    (modeFilter !== "ALL" ? 1 : 0) +
    (sortBy !== "PRIORITY_DESC" ? 1 : 0);

  const filteredItems = useMemo(() => {
    const list = items.filter((item) => {
      const itemType = isTopBarItem(item) ? "TOP_BAR" : "POPUP";
      if (typeFilter !== "ALL" && itemType !== typeFilter) {
        return false;
      }
      if (
        modeFilter !== "ALL" &&
        (isTopBarItem(item) || String(item.renderMode || "").toUpperCase() !== modeFilter)
      ) {
        return false;
      }
      if (statusFilter !== "ALL" && getAnnouncementStatus(item).key !== statusFilter) {
        return false;
      }
      if (searchText.trim()) {
        return matchesVietnamese(
          searchText,
          item.name,
          item.title,
          item.badgeText,
          item.subtitle
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "NEWEST") return Number(b.id || 0) - Number(a.id || 0);
      if (sortBy === "NAME_ASC") {
        return String(a.name || "").localeCompare(String(b.name || ""), "vi");
      }
      return Number(b.priority ?? 0) - Number(a.priority ?? 0);
    });
  }, [items, typeFilter, modeFilter, statusFilter, searchText, sortBy]);

  const topBarFiltered = useMemo(
    () => filteredItems.filter(isTopBarItem),
    [filteredItems]
  );

  const popupFiltered = useMemo(
    () => filteredItems.filter((item) => !isTopBarItem(item)),
    [filteredItems]
  );

  const topBarLiveCount = useMemo(
    () => items.filter((item) => isTopBarItem(item) && getAnnouncementStatus(item).key === "LIVE").length,
    [items]
  );

  const popupLiveCount = useMemo(
    () => items.filter((item) => !isTopBarItem(item) && getAnnouncementStatus(item).key === "LIVE").length,
    [items]
  );

  const topBarPagination = useClientPagination(topBarFiltered, 10);
  const popupPagination = useClientPagination(popupFiltered, 10);

  const resetAllPages = () => {
    topBarPagination.setCurrentPage(1);
    popupPagination.setCurrentPage(1);
  };

  const showTopBarSection = typeFilter !== "POPUP";
  const showPopupSection = typeFilter !== "TOP_BAR";

  const openCreateModal = (initialType) => {
    const defaultType =
      initialType || (typeFilter === "POPUP" ? "POPUP" : typeFilter === "TOP_BAR" ? "TOP_BAR" : "TOP_BAR");
    setEditingItem(null);
    setActiveCodeTab("html");
    form.resetFields();
    form.setFieldsValue({
      name: "",
      displayType: defaultType,
      renderMode: "TEMPLATE",
      popupSize: "LARGE",
      themePreset: "TET",
      effectType: "BLOSSOM",
      badgeText: defaultType === "TOP_BAR" ? "MỚI" : "STYLESTORE · CHÀO MỪNG DỊP LỄ",
      title: "",
      subtitle: "",
      message: "",
      imageUrl: "",
      ctaLabel: defaultType === "TOP_BAR" ? "Xem ngay" : "Khám phá ngay",
      ctaUrl: "/products",
      customHtml: "",
      customCss: "",
      customJs: "",
      tickerBgColor: "#0A0A0A",
      tickerTextColor: "#FFFFFF",
      tickerAccentColor: "#FACC15",
      tickerAnimation: "FADE",
      tickerSpeedSec: 4.5,
      displayScope: defaultType === "TOP_BAR" ? "ALL_STOREFRONT" : "HOME_ONLY",
      displayFrequency: defaultType === "TOP_BAR" ? "EVERY_VISIT" : "ONCE_PER_SESSION",
      priority: 50,
      isActive: true,
      dateRange: null,
    });
    setModalOpen(true);
  };

  const openEditModal = (record) => {
    const topBar = isTopBarItem(record);
    setEditingItem(record);
    setActiveCodeTab("html");
    form.setFieldsValue({
      name: record.name,
      displayType: topBar ? "TOP_BAR" : "POPUP",
      renderMode: record.renderMode || "TEMPLATE",
      popupSize: record.popupSize || "LARGE",
      themePreset: record.themePreset || "TET",
      effectType: record.effectType || "NONE",
      badgeText: record.badgeText || "",
      title: record.title || "",
      subtitle: record.subtitle || "",
      message: record.message || "",
      imageUrl: record.imageUrl || "",
      ctaLabel: record.ctaLabel || "",
      ctaUrl: record.ctaUrl || "",
      customHtml: record.customHtml || "",
      customCss: record.customCss || "",
      customJs: record.customJs || "",
      tickerBgColor: record.tickerBgColor || "#0A0A0A",
      tickerTextColor: record.tickerTextColor || "#FFFFFF",
      tickerAccentColor: record.tickerAccentColor || "#FACC15",
      tickerAnimation: record.tickerAnimation || "FADE",
      tickerSpeedSec: Number(record.tickerSpeedMs ? (record.tickerSpeedMs / 1000).toFixed(1) : 4.5),
      displayScope: record.displayScope || (topBar ? "ALL_STOREFRONT" : "HOME_ONLY"),
      displayFrequency: record.displayFrequency || (topBar ? "EVERY_VISIT" : "ONCE_PER_SESSION"),
      priority: Number(record.priority ?? 10),
      isActive: Boolean(record.isActive),
      dateRange:
        record.startsAt && record.endsAt
          ? [dayjs(record.startsAt), dayjs(record.endsAt)]
          : null,
    });
    setModalOpen(true);
  };

  const applyTopBarPreset = (preset) => {
    form.setFieldsValue({
      displayType: "TOP_BAR",
      ...preset.values,
      tickerSpeedSec: Number(((preset.values.tickerSpeedMs || 4500) / 1000).toFixed(1)),
    });
    message.success(`Đã nạp mẫu thanh thông báo "${preset.label}".`);
  };

  const applyTopBarTheme = (theme) => {
    form.setFieldsValue({
      tickerBgColor: theme.bg,
      tickerTextColor: theme.text,
      tickerAccentColor: theme.accent,
    });
  };

  const applyTemplatePreset = (preset) => {
    form.setFieldsValue({
      ...preset.values,
    });
    message.success(`Đã nạp mẫu "${preset.label}" — bạn có thể tùy chỉnh thêm.`);
  };

  const applyCustomCodePreset = (preset) => {
    form.setFieldsValue({
      name: form.getFieldValue("name") || preset.name,
      renderMode: "CUSTOM_CODE",
      popupSize: preset.popupSize || form.getFieldValue("popupSize") || "LARGE",
      customHtml: preset.customHtml || "",
      customCss: preset.customCss || "",
      customJs: preset.customJs || "",
    });
    message.success(`Đã nạp mẫu HTML + CSS + JS "${preset.label}".`);
  };

  const handleImportHtmlFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === "string" ? reader.result : "";
      const { customHtml, customCss, customJs, suggestedPopupSize } =
        parseImportedHtmlDocument(raw);
      if (!customHtml) {
        message.error("File không chứa nội dung HTML hợp lệ.");
        return;
      }
      form.setFieldsValue({
        renderMode: "CUSTOM_CODE",
        popupSize: suggestedPopupSize || "LARGE",
        name:
          form.getFieldValue("name") ||
          file.name.replace(/\.(html?|txt)$/i, ""),
        customHtml,
        customCss: customCss || "",
        customJs: customJs || "",
      });
      const parts = ["HTML", customCss ? "CSS" : null, customJs ? "JS" : null]
        .filter(Boolean)
        .join(" + ");
      const sizeNote =
        suggestedPopupSize === "FULLSCREEN"
          ? " · Tự chọn Toàn màn hình tự do (không khung sẵn)."
          : "";
      message.success(`Đã import ${parts} từ "${file.name}"${sizeNote}`);
    };
    reader.onerror = () => {
      message.error("Không thể đọc file HTML đã chọn.");
    };
    reader.readAsText(file, "UTF-8");
    event.target.value = "";
  };

  const handleClearCustomCode = () => {
    form.setFieldsValue({
      customHtml: "",
      customCss: "",
      customJs: "",
    });
    message.info("Đã xóa sạch toàn bộ mã HTML, CSS và JS.");
  };

  const handleSplitPastedDocument = (rawText, sourceField = "customHtml") => {
    const parsed = parseImportedHtmlDocument(rawText);
    if (!parsed.customHtml && !parsed.customCss && !parsed.customJs) {
      return false;
    }
    const existingHtml = form.getFieldValue("customHtml") || "";
    const existingCss = form.getFieldValue("customCss") || "";
    const existingJs = form.getFieldValue("customJs") || "";

    const nextHtml =
      parsed.customHtml ||
      (sourceField !== "customHtml" && !looksLikeFullHtmlDoc(existingHtml) ? existingHtml : "");
    const nextCss =
      parsed.customCss ||
      (sourceField !== "customCss" && !looksLikeFullHtmlDoc(existingCss) ? existingCss : "");
    const nextJs = parsed.customJs || existingJs;

    form.setFieldsValue({
      renderMode: "CUSTOM_CODE",
      customHtml: nextHtml,
      customCss: nextCss,
      customJs: nextJs,
    });

    const parts = [
      parsed.customHtml ? "HTML" : null,
      parsed.customCss ? "CSS" : null,
      parsed.customJs ? "JS" : null,
    ]
      .filter(Boolean)
      .join(" + ");
    message.success(`Đã tự động tách ${parts || "mã nguồn"} vào đúng tab HTML / CSS / JS.`);
    return true;
  };

  const handleManualSplitCurrentCode = () => {
    const currentHtml = form.getFieldValue("customHtml") || "";
    const currentCss = form.getFieldValue("customCss") || "";
    const currentJs = form.getFieldValue("customJs") || "";
    if (looksLikeFullHtmlDoc(currentHtml)) {
      handleSplitPastedDocument(currentHtml, "customHtml");
      return;
    }
    if (looksLikeFullHtmlDoc(currentCss)) {
      handleSplitPastedDocument(currentCss, "customCss");
      return;
    }
    if (looksLikeFullHtmlDoc(currentJs)) {
      handleSplitPastedDocument(currentJs, "customJs");
      return;
    }
    message.info("Mã hiện tại đã được tách gọn theo từng tab HTML / CSS / JS.");
  };

  const handleCodePaste = (fieldName) => (event) => {
    const pasted = event.clipboardData?.getData("text") || "";
    if (!looksLikeFullHtmlDoc(pasted)) return;
    event.preventDefault();
    handleSplitPastedDocument(pasted, fieldName);
  };

  const handleExportHtmlFile = () => {
    const html = form.getFieldValue("customHtml") || "";
    const css = form.getFieldValue("customCss") || "";
    const js = form.getFieldValue("customJs") || "";
    const title = form.getFieldValue("name") || "stylestore-announcement";
    if (!html.trim()) {
      message.warning("Chưa có mã HTML để xuất file.");
      return;
    }
    const fullDoc = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <style>
${css}
  </style>
</head>
<body>
${html}
${js.trim() ? `<script>\n${js}\n</script>` : ""}
</body>
</html>`;
    const blob = new Blob([fullDoc], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/gi, "-") || "announcement"}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadBannerImage = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const uploadedName = await uploadApi.post(file);
      if (uploadedName) {
        form.setFieldsValue({ imageUrl: uploadedName });
        message.success("Đã tải ảnh trang trí lên máy chủ.");
      }
    } catch {
      message.error("Không thể tải ảnh lên. Vui lòng thử lại.");
    } finally {
      setUploadingImage(false);
      event.target.value = "";
    }
  };

  const handleToggleRow = async (record, checked) => {
    setTogglingId(record.id);
    try {
      const updated = await announcementsApi.toggleActive(record.id, checked);
      setItems((prev) => prev.map((it) => (it.id === record.id ? updated : it)));
      notifyAnnouncementsChanged();
      message.success(
        checked
          ? `Đã bật hiển thị "${record.name}" trên trang web.`
          : `Đã tắt thông báo "${record.name}".`
      );
      return true;
    } catch (err) {
      message.error(err?.response?.data?.message || "Không thể thay đổi trạng thái hiển thị.");
      return false;
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (id) => {
    try {
      await announcementsApi.delete(id);
      message.success("Đã xóa thông báo sự kiện.");
      notifyAnnouncementsChanged();
      fetchAnnouncements();
    } catch (err) {
      message.error(err?.response?.data?.message || "Không thể xóa thông báo.");
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const [start, end] = values.dateRange || [];
      const isTopBar = values.displayType === "TOP_BAR";

      let finalCustomHtml =
        !isTopBar && values.renderMode === "CUSTOM_CODE" ? values.customHtml || "" : null;
      let finalCustomCss =
        !isTopBar && values.renderMode === "CUSTOM_CODE" ? values.customCss || "" : null;
      let finalCustomJs =
        !isTopBar && values.renderMode === "CUSTOM_CODE" ? values.customJs || "" : null;

      if (!isTopBar && values.renderMode === "CUSTOM_CODE") {
        if (looksLikeFullHtmlDoc(finalCustomJs)) {
          const rescuedJsDoc = parseImportedHtmlDocument(
            String(finalCustomJs || "").replace(/<\\\/script/gi, "</script")
          );
          if (!finalCustomHtml?.trim() && rescuedJsDoc.customHtml) finalCustomHtml = rescuedJsDoc.customHtml;
          if (!finalCustomCss?.trim() && rescuedJsDoc.customCss) finalCustomCss = rescuedJsDoc.customCss;
          finalCustomJs = rescuedJsDoc.customJs || "";
        }
        if (looksLikeFullHtmlDoc(finalCustomCss)) {
          const rescued = parseImportedHtmlDocument(
            String(finalCustomCss || "").replace(/<\\\/style/gi, "</style")
          );
          if (!finalCustomHtml?.trim() && rescued.customHtml) finalCustomHtml = rescued.customHtml;
          finalCustomCss = rescued.customCss || "";
          if (!finalCustomJs?.trim() && rescued.customJs) finalCustomJs = rescued.customJs;
        }
        if (looksLikeFullHtmlDoc(finalCustomHtml)) {
          const split = parseImportedHtmlDocument(finalCustomHtml);
          finalCustomHtml = split.customHtml || finalCustomHtml;
          if (!finalCustomCss?.trim() && split.customCss) finalCustomCss = split.customCss;
          if (!finalCustomJs?.trim() && split.customJs) finalCustomJs = split.customJs;
        }
      }

      const payload = {
        name: values.name?.trim(),
        displayType: isTopBar ? "TOP_BAR" : "POPUP",
        renderMode: isTopBar ? "TEMPLATE" : values.renderMode || "TEMPLATE",
        popupSize: values.popupSize || "LARGE",
        themePreset: values.themePreset || "TET",
        effectType: isTopBar ? "NONE" : values.effectType || "NONE",
        badgeText: values.badgeText?.trim() || null,
        title: values.title?.trim() || values.name?.trim() || "",
        subtitle: isTopBar ? null : values.subtitle?.trim() || null,
        message: isTopBar ? null : values.message || null,
        imageUrl: isTopBar ? null : values.imageUrl?.trim() || null,
        ctaLabel: values.ctaLabel?.trim() || null,
        ctaUrl: values.ctaUrl?.trim() || null,
        customHtml: finalCustomHtml,
        customCss: finalCustomCss,
        customJs: finalCustomJs,
        tickerBgColor: isTopBar ? values.tickerBgColor?.trim() || "#0A0A0A" : null,
        tickerTextColor: isTopBar ? values.tickerTextColor?.trim() || "#FFFFFF" : null,
        tickerAccentColor: isTopBar ? values.tickerAccentColor?.trim() || "#FACC15" : null,
        tickerAnimation: isTopBar ? values.tickerAnimation || "FADE" : "FADE",
        tickerSpeedMs: isTopBar
          ? Math.max(2000, Math.min(15000, Math.round(Number(values.tickerSpeedSec ?? 4.5) * 1000)))
          : 4500,
        displayScope: values.displayScope || (isTopBar ? "ALL_STOREFRONT" : "HOME_ONLY"),
        displayFrequency: isTopBar ? "EVERY_VISIT" : values.displayFrequency || "ONCE_PER_SESSION",
        priority: Number(values.priority ?? 10),
        isActive: Boolean(values.isActive),
        startsAt: start ? start.format("YYYY-MM-DDTHH:mm:ss") : null,
        endsAt: end ? end.format("YYYY-MM-DDTHH:mm:ss") : null,
      };

      setSubmitting(true);
      if (editingItem) {
        await announcementsApi.update(editingItem.id, payload);
        message.success(`Đã cập nhật thông báo "${payload.name}".`);
      } else {
        await announcementsApi.create(payload);
        message.success(`Đã tạo mới thông báo "${payload.name}".`);
      }
      setModalOpen(false);
      notifyAnnouncementsChanged();
      fetchAnnouncements();
    } catch (err) {
      if (err?.errorFields) return;
      message.error(err?.response?.data?.message || "Không thể lưu thông báo sự kiện.");
    } finally {
      setSubmitting(false);
    }
  };

  const livePreviewModel = useMemo(
    () => ({
      name: watchedValues?.name || "Xem trước thông báo",
      displayType: watchedValues?.displayType || "POPUP",
      renderMode: watchedValues?.renderMode || "TEMPLATE",
      popupSize: watchedValues?.popupSize || "LARGE",
      themePreset: watchedValues?.themePreset || "TET",
      effectType: watchedValues?.effectType || "BLOSSOM",
      badgeText: watchedValues?.badgeText || "",
      title: watchedValues?.title || "Tiêu đề thông báo",
      subtitle: watchedValues?.subtitle || "",
      message: watchedValues?.message || "",
      imageUrl: watchedValues?.imageUrl || "",
      ctaLabel: watchedValues?.ctaLabel || "",
      ctaUrl: watchedValues?.ctaUrl || "/products",
      customHtml: watchedValues?.customHtml || "",
      customCss: watchedValues?.customCss || "",
      customJs: watchedValues?.customJs || "",
      tickerBgColor: watchedValues?.tickerBgColor || "#0A0A0A",
      tickerTextColor: watchedValues?.tickerTextColor || "#FFFFFF",
      tickerAccentColor: watchedValues?.tickerAccentColor || "#FACC15",
      tickerAnimation: watchedValues?.tickerAnimation || "FADE",
      tickerSpeedMs: Math.round(Number(watchedValues?.tickerSpeedSec ?? 4.5) * 1000),
    }),
    [watchedValues]
  );

  const previewModalSize = useMemo(
    () => getPopupSizeConfig(previewItem?.popupSize),
    [previewItem?.popupSize]
  );

  const htmlLen = (watchedValues?.customHtml || "").length;
  const cssLen = (watchedValues?.customCss || "").length;
  const jsLen = (watchedValues?.customJs || "").length;

  const buildColumns = (sectionType) => {
    const isTopBarSection = sectionType === "TOP_BAR";
    return [
      {
        title: isTopBarSection ? "Thanh thông báo đầu trang" : "Chiến dịch Popup dịp lễ",
        dataIndex: "name",
        key: "name",
        width: 340,
        render: (name, record) => {
          const topBar = isTopBarItem(record);
          return (
            <div className="min-w-0">
              <div className="font-semibold text-ink text-sm leading-snug flex items-center gap-2">
                {topBar && (
                  <span
                    className="w-3 h-3 rounded-full shrink-0 border border-black/15"
                    style={{ backgroundColor: record.tickerBgColor || "#0A0A0A" }}
                    title={`Màu thanh: ${record.tickerBgColor || "#0A0A0A"}`}
                  />
                )}
                <span className="truncate">{name}</span>
              </div>
              {(topBar || record.renderMode === "TEMPLATE") && record.title && (
                <div className="text-xs text-ink-secondary truncate mt-0.5">{record.title}</div>
              )}
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                {topBar ? (
                  <>
                    <Tag color="cyan" className="!m-0 !text-[11px]">
                      Thanh đầu trang
                    </Tag>
                    <Tag className="!m-0 !text-[11px]">
                      {TICKER_ANIM_LABELS[record.tickerAnimation] || "Fade"} ·{" "}
                      {((record.tickerSpeedMs || 4500) / 1000).toFixed(1)}s
                    </Tag>
                  </>
                ) : record.renderMode === "CUSTOM_CODE" ? (
                  <>
                    <Tag color="purple" className="!m-0 !text-[11px]">
                      {record.customJs?.trim() ? "Popup · HTML/CSS/JS" : "Popup · HTML/CSS"}
                    </Tag>
                    <Tag color="geekblue" className="!m-0 !text-[11px]">
                      Khung: {SIZE_SHORT_LABELS[record.popupSize || "LARGE"] || "Lớn"}
                    </Tag>
                  </>
                ) : (
                  <>
                    <Tag color="gold" className="!m-0 !text-[11px]">
                      Popup · {ANNOUNCEMENT_THEMES[record.themePreset]?.label?.split(" (")[0] || record.themePreset}
                    </Tag>
                    <Tag color="geekblue" className="!m-0 !text-[11px]">
                      Khung: {SIZE_SHORT_LABELS[record.popupSize || "LARGE"] || "Lớn"}
                    </Tag>
                  </>
                )}
                <Tag className="!m-0 !text-[11px]">Ưu tiên #{record.priority ?? 10}</Tag>
              </div>
            </div>
          );
        },
      },
      {
        title: isTopBarSection ? "Phạm vi hiển thị" : "Phạm vi & Tần suất",
        key: "scope",
        width: 170,
        render: (_, record) => (
          <div className="flex flex-col gap-1 text-xs">
            <span className="font-medium text-ink">
              {SCOPE_LABELS[record.displayScope] || record.displayScope}
            </span>
            <span className="text-ink-muted">
              {isTopBarItem(record)
                ? "Luân phiên trên Header"
                : FREQ_LABELS[record.displayFrequency] || record.displayFrequency}
            </span>
          </div>
        ),
      },
      {
        title: "Lịch hiển thị",
        key: "schedule",
        width: 190,
        render: (_, record) => {
          if (!record.startsAt && !record.endsAt) {
            return <span className="text-xs text-ink-secondary">Luôn hiệu lực khi bật</span>;
          }
          return (
            <div className="flex flex-col gap-0.5 text-xs tabular-nums">
              <span className="inline-flex items-center gap-1 text-ink">
                <Calendar className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                Từ: {record.startsAt ? dayjs(record.startsAt).format("DD/MM/YYYY HH:mm") : "Ngay lập tức"}
              </span>
              <span className="text-ink-secondary pl-4">
                Đến: {record.endsAt ? dayjs(record.endsAt).format("DD/MM/YYYY HH:mm") : "Không giới hạn"}
              </span>
            </div>
          );
        },
      },
      {
        title: "Trạng thái",
        key: "status",
        width: 175,
        render: (_, record) => {
          const st = getAnnouncementStatus(record);
          return (
            <div className="flex items-center gap-2.5">
              <Switch
                size="small"
                checked={Boolean(record.isActive)}
                loading={togglingId === record.id}
                onChange={(checked) => handleToggleRow(record, checked)}
              />
              <Tag color={st.color} className="!m-0">
                {st.label}
              </Tag>
            </div>
          );
        },
      },
      ActionColumn(openEditModal, handleDelete, {
        onView: (record) => setPreviewItem(record),
        viewTooltip: "Xem trước kích thước thật",
        deleteDescription: "Thông báo sẽ bị xóa vĩnh viễn và ngừng hiển thị trên trang web.",
        isMobile,
      }),
    ].filter(Boolean);
  };

  const topBarColumns = buildColumns("TOP_BAR");
  const popupColumns = buildColumns("POPUP");

  const renderSectionList = ({
    data,
    pagination,
    columns,
    emptyText,
    itemLabel,
  }) =>
    isMobile ? (
      <>
        <AdminMobileList
          items={pagination.paginatedData}
          loading={loading}
          emptyText={emptyText}
          hint="Chạm vào thông báo để xem trước, bật/tắt, chỉnh sửa hoặc xóa."
          onItemClick={setMobileDetailItem}
          renderLeading={(record) => (
            <div
              className="w-10 h-10 rounded-lg border border-[#E2E8F0] flex items-center justify-center shrink-0"
              style={
                isTopBarItem(record)
                  ? {
                      backgroundColor: record.tickerBgColor || "#0A0A0A",
                      color: record.tickerTextColor || "#FFFFFF",
                    }
                  : { backgroundColor: "#F1F5F9" }
              }
            >
              {isTopBarItem(record) ? (
                <PanelTop className="w-4 h-4" aria-hidden="true" />
              ) : record.renderMode === "CUSTOM_CODE" ? (
                <Code2 className="w-4 h-4 text-[#7C3AED]" aria-hidden="true" />
              ) : (
                <Megaphone className="w-4 h-4 text-[#0B1324]" aria-hidden="true" />
              )}
            </div>
          )}
          renderTitle={(record) => record.name}
          renderSubtitle={(record) =>
            isTopBarItem(record)
              ? record.title
              : `${SCOPE_LABELS[record.displayScope] || record.displayScope} · ${FREQ_LABELS[record.displayFrequency] || record.displayFrequency}`
          }
          renderMeta={(record) => {
            const st = getAnnouncementStatus(record);
            const topBar = isTopBarItem(record);
            return (
              <>
                <Tag color={st.color} className="!m-0 !text-[10.5px]">
                  {st.label}
                </Tag>
                {topBar ? (
                  <Tag color="cyan" className="!m-0 !text-[10.5px]">
                    Thanh đầu trang
                  </Tag>
                ) : (
                  <Tag
                    color={record.renderMode === "CUSTOM_CODE" ? "purple" : "gold"}
                    className="!m-0 !text-[10.5px]"
                  >
                    {record.renderMode === "CUSTOM_CODE" ? "HTML/CSS/JS" : "Popup"}
                  </Tag>
                )}
              </>
            );
          }}
        />
        {data.length > 0 && (
          <div className="px-3 pb-3">
            <AdminPaginationBar
              currentPage={pagination.currentPage}
              totalPages={pagination.totalPages}
              pageSize={pagination.pageSize}
              totalItems={pagination.totalItems}
              setCurrentPage={pagination.setCurrentPage}
              handlePageSizeChange={pagination.handlePageSizeChange}
              itemLabel={itemLabel}
            />
          </div>
        )}
      </>
    ) : (
      <>
        <div className="table-container !rounded-none !border-0 !shadow-none">
          <Table
            rowKey="id"
            columns={columns}
            dataSource={pagination.paginatedData}
            loading={loading}
            pagination={false}
            scroll={{ x: 1020 }}
            locale={{ emptyText }}
          />
        </div>
        {data.length > 0 && (
          <div className="px-4 py-2.5 border-t border-[#0B1324]/[0.06] bg-[#F8FAFC]/60">
            <AdminPaginationBar
              currentPage={pagination.currentPage}
              totalPages={pagination.totalPages}
              pageSize={pagination.pageSize}
              pageSizes={[5, 10, 20]}
              totalItems={pagination.totalItems}
              setCurrentPage={pagination.setCurrentPage}
              handlePageSizeChange={pagination.handlePageSizeChange}
              itemLabel={itemLabel}
            />
          </div>
        )}
      </>
    );

  return (
    <div className="flex flex-col gap-5 min-w-0">
      {/* Header */}
      <div className="mb-0">
        <h1 className="page-title flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[#0B1324] text-white inline-flex items-center justify-center shrink-0 shadow-[0_4px_10px_-2px_rgba(11,19,36,0.28)]">
            <Megaphone className="w-[18px] h-[18px]" />
          </span>
          <span>Thông báo đầu trang &amp; Popup Dịp lễ</span>
        </h1>
        <p className="text-xs text-ink-muted mt-1.5 m-0">
          Quản lý đa dạng thanh thông báo chạy trên Header (màu sắc, nhãn, link, hiệu ứng Fade/Slide/Marquee) và popup chào mừng dịp lễ hoặc import code HTML · CSS · JS.
        </p>
      </div>

      {/* 4 Clickable KPI Stat Cards */}
      <AdminStatStrip
        activeKey={typeFilter !== "ALL" ? typeFilter : statusFilter === "LIVE" ? "LIVE" : "ALL"}
        loading={loading && stats.total === 0}
        className="!mb-0"
        items={[
          {
            key: "ALL",
            label: "Tổng thông báo",
            value: stats.total,
            hint: "Thanh đầu trang & popup lễ",
            icon: Megaphone,
            tone: "neutral",
            onClick: () => {
              setTypeFilter("ALL");
              setStatusFilter("ALL");
            },
          },
          {
            key: "LIVE",
            label: "Đang hiển thị live",
            value: stats.live,
            hint: "Đang chạy trên storefront",
            icon: CheckCircle2,
            tone: "green",
            dot: stats.live > 0,
            pulse: stats.live > 0,
            onClick: () => {
              setTypeFilter("ALL");
              setStatusFilter("LIVE");
            },
          },
          {
            key: "TOP_BAR",
            label: "Thanh đầu trang",
            value: stats.topBars,
            hint: "Chạy chữ trên Header",
            icon: PanelTop,
            tone: "blue",
            onClick: () => {
              setTypeFilter("TOP_BAR");
              setStatusFilter("ALL");
            },
          },
          {
            key: "POPUP",
            label: "Popup dịp lễ",
            value: stats.popups,
            hint: "Mẫu có sẵn / HTML·CSS·JS",
            icon: Sparkles,
            tone: "purple",
            onClick: () => {
              setTypeFilter("POPUP");
              setStatusFilter("ALL");
            },
          },
        ]}
      />

      {/* Unified Filter & Action Toolbar */}
      <AdminPageToolbar
        className="!mb-0"
        searchValue={searchText}
        onSearchChange={(val) => {
          setSearchText(val);
          resetAllPages();
        }}
        searchPlaceholder="Tìm theo tên chiến dịch, tiêu đề, nhãn..."
        extra={
          <>
            <Select
              value={typeFilter}
              onChange={(val) => {
                setTypeFilter(val);
                resetAllPages();
              }}
              className="w-full sm:w-[160px] !h-[42px]"
              options={[
                { value: "ALL", label: "Hiển thị cả 2 phần" },
                { value: "TOP_BAR", label: "Chỉ thanh đầu trang" },
                { value: "POPUP", label: "Chỉ Popup dịp lễ" },
              ]}
            />
            <Select
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val);
                resetAllPages();
              }}
              className="w-full sm:w-[155px] !h-[42px]"
              options={[
                { value: "ALL", label: "Tất cả trạng thái" },
                { value: "LIVE", label: "Đang hiển thị" },
                { value: "SCHEDULED", label: "Đã lên lịch" },
                { value: "INACTIVE", label: "Đang tắt" },
                { value: "EXPIRED", label: "Hết hạn" },
              ]}
            />
            <Select
              value={modeFilter}
              onChange={(val) => {
                setModeFilter(val);
                resetAllPages();
              }}
              className="w-full sm:w-[165px] !h-[42px]"
              options={[
                { value: "ALL", label: "Tất cả chế độ" },
                { value: "TEMPLATE", label: "Mẫu thiết kế sẵn" },
                { value: "CUSTOM_CODE", label: "Import HTML/CSS/JS" },
              ]}
            />
          </>
        }
        sortValue={sortBy}
        onSortChange={(val) => {
          setSortBy(val);
          resetAllPages();
        }}
        sortOptions={[
          { value: "PRIORITY_DESC", label: "Ưu tiên cao nhất" },
          { value: "NEWEST", label: "Mới tạo nhất" },
          { value: "NAME_ASC", label: "Tên A → Z" },
        ]}
        activeFilterCount={activeFilterCount}
        onResetFilters={() => {
          setSearchText("");
          setTypeFilter("ALL");
          setStatusFilter("ALL");
          setModeFilter("ALL");
          setSortBy("PRIORITY_DESC");
          resetAllPages();
        }}
        resultText={
          activeFilterCount > 0 || searchText.trim()
            ? `Tìm thấy ${filteredItems.length} / ${items.length} thông báo (${topBarFiltered.length} thanh đầu trang · ${popupFiltered.length} popup)`
            : null
        }
        onRefresh={fetchAnnouncements}
        refreshLoading={loading}
        actionLabel="Tạo thông báo mới"
        actionIcon={<Plus className="w-4 h-4" />}
        onAction={() => openCreateModal()}
      />

      {/* Phần 1: Thanh thông báo đầu trang (Header Top Bar) */}
      {showTopBarSection && (
        <section
          aria-labelledby="topbar-section-heading"
          className="rounded-xl bg-white border border-[#0B1324]/[0.09] shadow-sm overflow-hidden"
        >
          <div className="px-4 sm:px-5 py-3.5 bg-[#F0FDFA]/70 border-b border-[#0D9488]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-lg bg-[#0D9488] text-white inline-flex items-center justify-center shrink-0">
                <PanelTop className="w-[18px] h-[18px]" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="topbar-section-heading"
                    className="text-[15px] font-display font-extrabold text-[#0B1324] m-0"
                  >
                    1. Thanh thông báo đầu trang (Header)
                  </h2>
                  <Tag color="cyan" className="!m-0 font-mono text-[11px] font-bold">
                    {topBarFiltered.length} mục
                  </Tag>
                  <Tag color={topBarLiveCount > 0 ? "green" : "default"} className="!m-0 text-[11px]">
                    {topBarLiveCount} đang bật
                  </Tag>
                </div>
                <p className="text-[12px] text-[#475569] m-0 mt-0.5">
                  Chạy luân phiên trên dải thông báo phía trên thanh điều hướng (hiệu ứng Fade / Slide / Chạy chữ).
                </p>
              </div>
            </div>
            <Button
              type="primary"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => openCreateModal("TOP_BAR")}
              className="shrink-0"
            >
              Thêm thanh đầu trang
            </Button>
          </div>
          {renderSectionList({
            data: topBarFiltered,
            pagination: topBarPagination,
            columns: topBarColumns,
            emptyText: fetchError
              ? CONNECTING_MESSAGE
              : "Chưa có thanh thông báo đầu trang nào phù hợp.",
            itemLabel: "thanh đầu trang",
          })}
        </section>
      )}

      {/* Phần 2: Popup Dịp lễ & Toàn trang */}
      {showPopupSection && (
        <section
          aria-labelledby="popup-section-heading"
          className="rounded-xl bg-white border border-[#0B1324]/[0.09] shadow-sm overflow-hidden"
        >
          <div className="px-4 sm:px-5 py-3.5 bg-[#F5F3FF]/80 border-b border-[#7C3AED]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-lg bg-[#7C3AED] text-white inline-flex items-center justify-center shrink-0">
                <Sparkles className="w-[18px] h-[18px]" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="popup-section-heading"
                    className="text-[15px] font-display font-extrabold text-[#0B1324] m-0"
                  >
                    2. Popup Dịp lễ &amp; Toàn trang
                  </h2>
                  <Tag color="purple" className="!m-0 font-mono text-[11px] font-bold">
                    {popupFiltered.length} mục
                  </Tag>
                  <Tag color={popupLiveCount > 0 ? "green" : "default"} className="!m-0 text-[11px]">
                    {popupLiveCount} đang bật
                  </Tag>
                </div>
                <p className="text-[12px] text-[#475569] m-0 mt-0.5">
                  Cửa sổ chào mừng dịp lễ, khuyến mãi lớn hoặc mã HTML · CSS · JS toàn màn hình.
                </p>
              </div>
            </div>
            <Button
              type="primary"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => openCreateModal("POPUP")}
              className="shrink-0"
            >
              Thêm Popup dịp lễ
            </Button>
          </div>
          {renderSectionList({
            data: popupFiltered,
            pagination: popupPagination,
            columns: popupColumns,
            emptyText: fetchError
              ? CONNECTING_MESSAGE
              : "Chưa có popup dịp lễ nào phù hợp.",
            itemLabel: "popup dịp lễ",
          })}
        </section>
      )}

      <AdminMobileSheet
        open={Boolean(mobileDetailItem)}
        onClose={() => setMobileDetailItem(null)}
        code={mobileDetailItem?.id}
        badge={
          mobileDetailItem ? (
            <Tag color={getAnnouncementStatus(mobileDetailItem).color} className="!m-0 !text-[11px]">
              {getAnnouncementStatus(mobileDetailItem).label}
            </Tag>
          ) : null
        }
        title={mobileDetailItem?.name}
        subtitle={
          mobileDetailItem
            ? isTopBarItem(mobileDetailItem)
              ? mobileDetailItem.title
              : mobileDetailItem.renderMode === "TEMPLATE"
                ? mobileDetailItem.title
                : "Chế độ Import HTML/CSS/JS"
            : ""
        }
        fields={
          mobileDetailItem && isTopBarItem(mobileDetailItem)
            ? [
                { label: "Vị trí", value: "Thanh thông báo đầu trang" },
                {
                  label: "Hiệu ứng & tốc độ",
                  value: `${TICKER_ANIM_LABELS[mobileDetailItem.tickerAnimation] || "Fade"} · ${((mobileDetailItem.tickerSpeedMs || 4500) / 1000).toFixed(1)}s`,
                },
                {
                  label: "Phạm vi hiển thị",
                  value: SCOPE_LABELS[mobileDetailItem.displayScope] || mobileDetailItem.displayScope,
                },
                { label: "Ưu tiên", value: `#${mobileDetailItem.priority ?? 10}`, mono: true },
                {
                  label: "Lịch hiển thị",
                  value:
                    mobileDetailItem.startsAt || mobileDetailItem.endsAt
                      ? `${mobileDetailItem.startsAt ? dayjs(mobileDetailItem.startsAt).format("DD/MM/YYYY HH:mm") : "Ngay lập tức"} → ${
                          mobileDetailItem.endsAt ? dayjs(mobileDetailItem.endsAt).format("DD/MM/YYYY HH:mm") : "Không giới hạn"
                        }`
                      : "Luôn hiệu lực khi bật",
                  fullWidth: true,
                },
              ]
            : [
                {
                  label: "Phạm vi hiển thị",
                  value: mobileDetailItem
                    ? SCOPE_LABELS[mobileDetailItem.displayScope] || mobileDetailItem.displayScope
                    : "—",
                },
                {
                  label: "Tần suất",
                  value: mobileDetailItem
                    ? FREQ_LABELS[mobileDetailItem.displayFrequency] || mobileDetailItem.displayFrequency
                    : "—",
                },
                {
                  label: "Kích thước khung",
                  value: mobileDetailItem
                    ? SIZE_SHORT_LABELS[mobileDetailItem.popupSize || "LARGE"] || "Lớn"
                    : "—",
                },
                {
                  label: "Ưu tiên",
                  value: mobileDetailItem ? `#${mobileDetailItem.priority ?? 10}` : "—",
                  mono: true,
                },
                {
                  label: "Lịch hiển thị",
                  value:
                    mobileDetailItem && (mobileDetailItem.startsAt || mobileDetailItem.endsAt)
                      ? `${mobileDetailItem.startsAt ? dayjs(mobileDetailItem.startsAt).format("DD/MM/YYYY HH:mm") : "Ngay lập tức"} → ${
                          mobileDetailItem.endsAt ? dayjs(mobileDetailItem.endsAt).format("DD/MM/YYYY HH:mm") : "Không giới hạn"
                        }`
                      : "Luôn hiệu lực khi bật",
                  fullWidth: true,
                },
              ]
        }
        extraActions={
          mobileDetailItem ? (
            <Button
              icon={<Eye className="w-4 h-4" />}
              onClick={() => {
                const target = mobileDetailItem;
                setMobileDetailItem(null);
                setPreviewItem(target);
              }}
              className="!h-[42px] !px-3.5 !rounded-lg !font-semibold shrink-0"
            >
              Xem trước
            </Button>
          ) : null
        }
        onEdit={mobileDetailItem ? () => openEditModal(mobileDetailItem) : null}
        onDelete={mobileDetailItem ? () => handleDelete(mobileDetailItem.id) : null}
        softDelete={false}
        deleteOkText="Xóa vĩnh viễn"
        deleteTitle={`Xóa thông báo "${mobileDetailItem?.name}"?`}
      >
        {mobileDetailItem && (
          <div className="flex items-center justify-between p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
            <div>
              <p className="text-[13px] font-bold text-[#0B1324] m-0">Bật hiển thị trên web</p>
              <p className="text-[11.5px] text-[#64748B] m-0">Tắt hoặc bật tức thì không cần mở form sửa</p>
            </div>
            <Switch
              checked={Boolean(mobileDetailItem.isActive)}
              loading={togglingId === mobileDetailItem.id}
              onChange={async (checked) => {
                const ok = await handleToggleRow(mobileDetailItem, checked);
                if (ok) {
                  setMobileDetailItem((prev) => (prev ? { ...prev, isActive: checked } : prev));
                }
              }}
            />
          </div>
        )}
      </AdminMobileSheet>

      {/* Full-Size Live Preview Modal */}
      <Modal
        open={Boolean(previewItem)}
        onCancel={() => setPreviewItem(null)}
        footer={null}
        closable={
          isTopBarItem(previewItem)
            ? true
            : !(
                previewItem?.renderMode === "CUSTOM_CODE" &&
                hasBuiltInCloseControl(previewItem?.customHtml, previewItem?.customJs)
              )
        }
        width={isTopBarItem(previewItem) ? 860 : previewModalSize.modalWidth}
        centered
        destroyOnClose
        title={isTopBarItem(previewItem) ? `Xem trước thanh thông báo: ${previewItem?.name || ""}` : null}
        styles={
          isTopBarItem(previewItem)
            ? undefined
            : {
                content: {
                  padding: 0,
                  background: "transparent",
                  boxShadow: "none",
                },
                body: {
                  padding: 0,
                  overflow: "hidden",
                  borderRadius: 16,
                  height:
                    previewItem?.renderMode === "CUSTOM_CODE" &&
                    previewItem?.popupSize === "FULLSCREEN"
                      ? "84vh"
                      : "auto",
                },
              }
        }
      >
        {previewItem &&
          (isTopBarItem(previewItem) ? (
            <div className="pt-2">
              <AnnouncementTopBarPreview item={previewItem} />
            </div>
          ) : (
            <AnnouncementStage
              announcement={previewItem}
              fullViewport={
                previewItem.renderMode === "CUSTOM_CODE" &&
                previewItem.popupSize === "FULLSCREEN"
              }
              onRequestClose={() => setPreviewItem(null)}
              iframeHeight={previewModalSize.defaultHeight}
            />
          ))}
      </Modal>

      {/* Create / Edit Split-View Studio Modal */}
      <Modal
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSubmit}
        confirmLoading={submitting}
        okText={editingItem ? "Lưu cập nhật" : "Tạo thông báo"}
        cancelText="Hủy"
        width="min(1260px, 96vw)"
        centered
        destroyOnClose
        title={
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-accent" />
            <span>
              {editingItem
                ? `Chỉnh sửa thông báo: ${editingItem.name}`
                : "Thiết kế Thông báo Toàn trang / Import HTML · CSS · JS"}
            </span>
          </div>
        }
      >
        <Form form={form} layout="vertical" className="mt-3">
          <Row gutter={[20, 16]}>
            {/* Left Column: Controls & Code Studio */}
            <Col xs={24} lg={13}>
              <div className="flex flex-col gap-3 lg:max-h-[72dvh] lg:overflow-y-auto lg:pr-1">
                {/* Position Selector: TOP_BAR vs POPUP */}
                <Form.Item
                  name="displayType"
                  label="Vị trí hiển thị trên website"
                  className="!mb-1"
                >
                  <Radio.Group
                    optionType="button"
                    buttonStyle="solid"
                    className="w-full !flex flex-col sm:flex-row"
                  >
                    <Radio.Button value="TOP_BAR" className="w-full sm:w-1/2 text-center !h-auto !py-1.5">
                      <span className="inline-flex items-center justify-center gap-1.5">
                        <PanelTop className="w-3.5 h-3.5 shrink-0" />
                        <span>Thanh đầu trang (Header)</span>
                      </span>
                    </Radio.Button>
                    <Radio.Button value="POPUP" className="w-full sm:w-1/2 text-center !h-auto !py-1.5">
                      <span className="inline-flex items-center justify-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span>Popup Dịp lễ / Toàn trang</span>
                      </span>
                    </Radio.Button>
                  </Radio.Group>
                </Form.Item>

                {watchedDisplayType === "TOP_BAR" ? (
                  <>
                    {/* Quick Top-Bar Presets */}
                    <div className="p-3 rounded-lg bg-surface-subtle border border-line">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary mb-2 m-0">
                        Nạp nhanh mẫu thanh thông báo
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {TOP_BAR_PRESETS.map((preset) => (
                          <button
                            key={preset.key}
                            type="button"
                            onClick={() => applyTopBarPreset(preset)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-surface hover:bg-brand hover:text-white text-ink border border-line transition-colors cursor-pointer"
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: preset.values.tickerBgColor }}
                            />
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <Row gutter={12}>
                      <Col xs={24} sm={14}>
                        <Form.Item
                          name="name"
                          label="Tên chiến dịch quản trị"
                          rules={[{ required: true, message: "Vui lòng nhập tên quản trị." }]}
                          className="!mb-1"
                        >
                          <Input placeholder="VD: Thanh Freeship 500K" maxLength={120} />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={10}>
                        <Form.Item name="badgeText" label="Nhãn nhỏ (Badge)" className="!mb-1">
                          <Input placeholder="VD: FREESHIP, HOT, MỚI" maxLength={100} />
                        </Form.Item>
                      </Col>
                    </Row>

                    <Form.Item
                      name="title"
                      label="Nội dung hiển thị trên thanh thông báo"
                      rules={[{ required: true, message: "Vui lòng nhập nội dung hiển thị." }]}
                      className="!mb-1"
                    >
                      <Input
                        placeholder="VD: Miễn phí vận chuyển toàn quốc cho đơn hàng từ 500.000₫"
                        maxLength={200}
                        showCount
                      />
                    </Form.Item>

                    <Row gutter={12}>
                      <Col xs={24} sm={10}>
                        <Form.Item name="ctaLabel" label="Chữ nút / liên kết ngắn" className="!mb-1">
                          <Input placeholder="VD: Mua ngay, Xem ngay" maxLength={80} />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={14}>
                        <Form.Item name="ctaUrl" label="Đường dẫn khi bấm" className="!mb-1">
                          <Input placeholder="VD: /products hoặc https://..." maxLength={300} />
                        </Form.Item>
                      </Col>
                    </Row>

                    {/* Theme Swatches & Custom Colors */}
                    <div className="p-3 rounded-lg bg-surface-subtle border border-line flex flex-col gap-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                          <Palette className="w-3.5 h-3.5" />
                          Bảng màu nhanh
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {TOP_BAR_THEMES.map((theme) => (
                          <button
                            key={theme.key}
                            type="button"
                            onClick={() => applyTopBarTheme(theme)}
                            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11.5px] font-medium bg-surface hover:border-ink border border-line transition-colors cursor-pointer"
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-sm border border-black/15 shrink-0 inline-flex items-center justify-center"
                              style={{ backgroundColor: theme.bg }}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ backgroundColor: theme.accent }}
                              />
                            </span>
                            {theme.label}
                          </button>
                        ))}
                      </div>
                      <Row gutter={10}>
                        <Col xs={24} sm={8}>
                          <Form.Item name="tickerBgColor" label="Màu nền" className="!mb-0">
                            <Input
                              prefix={
                                <input
                                  type="color"
                                  value={
                                    /^#([0-9a-fA-F]{6})$/.test(watchedValues?.tickerBgColor || "")
                                      ? watchedValues.tickerBgColor
                                      : "#0A0A0A"
                                  }
                                  onChange={(e) =>
                                    form.setFieldsValue({ tickerBgColor: e.target.value.toUpperCase() })
                                  }
                                  className="w-5 h-5 p-0 border-0 bg-transparent cursor-pointer"
                                />
                              }
                              placeholder="#0A0A0A"
                              className="font-mono text-xs"
                            />
                          </Form.Item>
                        </Col>
                        <Col xs={24} sm={8}>
                          <Form.Item name="tickerTextColor" label="Màu chữ" className="!mb-0">
                            <Input
                              prefix={
                                <input
                                  type="color"
                                  value={
                                    /^#([0-9a-fA-F]{6})$/.test(watchedValues?.tickerTextColor || "")
                                      ? watchedValues.tickerTextColor
                                      : "#FFFFFF"
                                  }
                                  onChange={(e) =>
                                    form.setFieldsValue({ tickerTextColor: e.target.value.toUpperCase() })
                                  }
                                  className="w-5 h-5 p-0 border-0 bg-transparent cursor-pointer"
                                />
                              }
                              placeholder="#FFFFFF"
                              className="font-mono text-xs"
                            />
                          </Form.Item>
                        </Col>
                        <Col xs={24} sm={8}>
                          <Form.Item name="tickerAccentColor" label="Màu nhấn" className="!mb-0">
                            <Input
                              prefix={
                                <input
                                  type="color"
                                  value={
                                    /^#([0-9a-fA-F]{6})$/.test(watchedValues?.tickerAccentColor || "")
                                      ? watchedValues.tickerAccentColor
                                      : "#FACC15"
                                  }
                                  onChange={(e) =>
                                    form.setFieldsValue({ tickerAccentColor: e.target.value.toUpperCase() })
                                  }
                                  className="w-5 h-5 p-0 border-0 bg-transparent cursor-pointer"
                                />
                              }
                              placeholder="#FACC15"
                              className="font-mono text-xs"
                            />
                          </Form.Item>
                        </Col>
                      </Row>
                    </div>

                    <Row gutter={12}>
                      <Col xs={24} sm={14}>
                        <Form.Item name="tickerAnimation" label="Hiệu ứng chuyển động" className="!mb-1">
                          <Select options={TICKER_ANIMATION_OPTIONS} />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={10}>
                        <Form.Item
                          name="tickerSpeedSec"
                          label="Thời gian chuyển (giây)"
                          className="!mb-1"
                        >
                          <InputNumber min={2} max={15} step={0.5} className="w-full" />
                        </Form.Item>
                      </Col>
                    </Row>
                  </>
                ) : (
                  <>
                {/* Mode Selector */}
                <Form.Item
                  name="renderMode"
                  label="Chế độ thiết kế giao diện"
                  className="!mb-1"
                >
                  <Radio.Group
                    optionType="button"
                    buttonStyle="solid"
                    className="w-full !flex flex-col sm:flex-row"
                  >
                    <Radio.Button value="TEMPLATE" className="w-full sm:w-1/2 text-center !h-auto !py-1.5">
                      <span className="inline-flex items-center justify-center gap-1.5">
                        <LayoutTemplate className="w-3.5 h-3.5 shrink-0" />
                        <span>Mẫu dịp lễ trực quan</span>
                      </span>
                    </Radio.Button>
                    <Radio.Button value="CUSTOM_CODE" className="w-full sm:w-1/2 text-center !h-auto !py-1.5">
                      <span className="inline-flex items-center justify-center gap-1.5">
                        <Code2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Import Code HTML · CSS · JS</span>
                      </span>
                    </Radio.Button>
                  </Radio.Group>
                </Form.Item>

                {/* Quick Presets Strip */}
                {watchedMode === "TEMPLATE" ? (
                  <div className="p-3 rounded-lg bg-surface-subtle border border-line">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary mb-2 m-0">
                      Nạp nhanh mẫu dịp lễ có sẵn
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {TEMPLATE_HOLIDAY_PRESETS.map((preset) => (
                        <button
                          key={preset.key}
                          type="button"
                          onClick={() => applyTemplatePreset(preset)}
                          className="px-2.5 py-1 rounded-full text-xs font-medium bg-surface hover:bg-brand hover:text-white text-ink border border-line transition-colors cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-lg bg-surface-subtle border border-line flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                        Import file .html (tự tách HTML + CSS + JS) hoặc nạp mẫu sẵn
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          ref={htmlFileInputRef}
                          type="file"
                          accept=".html,.htm,.txt"
                          onChange={handleImportHtmlFile}
                          className="hidden"
                        />
                        <Button
                          size="middle"
                          type="primary"
                          ghost
                          icon={<UploadIcon className="w-3.5 h-3.5" />}
                          onClick={() => htmlFileInputRef.current?.click()}
                        >
                          Import file .html
                        </Button>
                        <Button
                          size="middle"
                          icon={<Sparkles className="w-3.5 h-3.5" />}
                          onClick={handleManualSplitCurrentCode}
                        >
                          Tự tách HTML/CSS/JS
                        </Button>
                        <Button
                          size="middle"
                          icon={<Download className="w-3.5 h-3.5" />}
                          onClick={handleExportHtmlFile}
                        >
                          Export .html
                        </Button>
                        <Popconfirm
                          title="Xóa sạch toàn bộ code?"
                          description="Thao tác này sẽ xóa nội dung HTML, CSS và JS đang soạn."
                          okText="Xóa sạch"
                          cancelText="Hủy"
                          okButtonProps={{ danger: true }}
                          onConfirm={handleClearCustomCode}
                        >
                          <Button
                            size="middle"
                            danger
                            icon={<Trash2 className="w-3.5 h-3.5" />}
                          >
                            Xóa sạch code
                          </Button>
                        </Popconfirm>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {CUSTOM_CODE_PRESETS.map((preset) => (
                        <button
                          key={preset.key}
                          type="button"
                          onClick={() => applyCustomCodePreset(preset)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-surface hover:bg-brand hover:text-white text-ink border border-line transition-colors cursor-pointer"
                        >
                          <FileCode2 className="w-3 h-3" />
                          {preset.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-ink-muted m-0">
                      Hỗ trợ đầy đủ HTML, SVG, Canvas pháo hoa, CSS animation &amp; JavaScript tương tác (như mở lì xì, đếm ngược, tuyết rơi). Gọi <code>window.closeAnnouncement()</code> trong JS nếu muốn tạo nút đóng riêng. Chạy trong sandbox cô lập hoàn toàn khỏi cookie/JWT.
                    </p>
                  </div>
                )}

                <Row gutter={12}>
                  <Col xs={24} sm={15}>
                    <Form.Item
                      name="name"
                      label="Tên chiến dịch quản trị"
                      rules={[{ required: true, message: "Vui lòng nhập tên chiến dịch." }]}
                      className="!mb-1"
                    >
                      <Input placeholder="VD: Chúc Mừng Năm Mới — Mở Lì Xì Đầu Xuân" maxLength={120} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={9}>
                    <Form.Item
                      name="popupSize"
                      label="Kích thước khung hiển thị"
                      className="!mb-1"
                    >
                      <Select options={POPUP_SIZE_OPTIONS} />
                    </Form.Item>
                  </Col>
                </Row>

                {watchedMode === "TEMPLATE" ? (
                  <>
                    <Row gutter={12}>
                      <Col xs={24} sm={12}>
                        <Form.Item name="themePreset" label="Chủ đề màu sắc" className="!mb-1">
                          <Select
                            options={Object.values(ANNOUNCEMENT_THEMES).map((t) => ({
                              value: t.key,
                              label: t.label,
                            }))}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12}>
                        <Form.Item name="effectType" label="Hiệu ứng trang trí rơi" className="!mb-1">
                          <Select options={ANNOUNCEMENT_EFFECTS} />
                        </Form.Item>
                      </Col>
                    </Row>

                    <Form.Item name="badgeText" label="Nhãn sự kiện (trên tiêu đề)" className="!mb-1">
                      <Input placeholder="VD: CHÚC MỪNG NĂM MỚI · XUÂN 2027" maxLength={100} />
                    </Form.Item>

                    <Form.Item
                      name="title"
                      label="Tiêu đề chính"
                      rules={[{ required: true, message: "Vui lòng nhập tiêu đề hiển thị." }]}
                      className="!mb-1"
                    >
                      <Input placeholder="VD: An Khang Thịnh Vượng — Vạn Sự Như Ý" maxLength={200} />
                    </Form.Item>

                    <Form.Item name="subtitle" label="Phụ đề / Lời chào nổi bật" className="!mb-1">
                      <Input placeholder="VD: StyleStore kính chúc Quý Khách năm mới bứt phá!" maxLength={260} />
                    </Form.Item>

                    <Form.Item name="message" label="Nội dung lời chúc / thông báo chi tiết" className="!mb-1">
                      <TextArea
                        rows={3}
                        placeholder="Nhập lời chúc hoặc nội dung thông báo (nhấn Enter để xuống dòng)..."
                      />
                    </Form.Item>

                    <Form.Item label="Ảnh trang trí / Banner (tùy chọn)" className="!mb-1">
                      <div className="flex gap-2">
                        <Form.Item name="imageUrl" noStyle>
                          <Input placeholder="Dán URL ảnh hoặc tải ảnh lên..." />
                        </Form.Item>
                        <input
                          ref={imageFileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleUploadBannerImage}
                          className="hidden"
                        />
                        <Tooltip title="Tải ảnh từ máy tính">
                          <Button
                            icon={<ImageIcon className="w-4 h-4" />}
                            loading={uploadingImage}
                            onClick={() => imageFileInputRef.current?.click()}
                          >
                            Tải ảnh
                          </Button>
                        </Tooltip>
                      </div>
                    </Form.Item>

                    <Row gutter={12}>
                      <Col xs={24} sm={12}>
                        <Form.Item name="ctaLabel" label="Nhãn nút hành động (CTA)" className="!mb-1">
                          <Input placeholder="VD: Khám phá Bộ Sưu Tập Xuân" maxLength={80} />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12}>
                        <Form.Item name="ctaUrl" label="Đường dẫn khi bấm nút" className="!mb-1">
                          <Input placeholder="VD: /products?sort=newest" maxLength={300} />
                        </Form.Item>
                      </Col>
                    </Row>
                  </>
                ) : (
                  <Tabs
                    activeKey={activeCodeTab}
                    onChange={setActiveCodeTab}
                    destroyInactiveTabPane={false}
                    size="small"
                    items={[
                      {
                        key: "html",
                        forceRender: true,
                        label: (
                          <span className="font-mono text-xs">
                            HTML {htmlLen > 0 ? `(${htmlLen})` : ""}
                          </span>
                        ),
                        children: (
                          <Form.Item
                            name="customHtml"
                            rules={[
                              { required: true, message: "Vui lòng nhập hoặc import mã HTML." },
                            ]}
                            className="!mb-1"
                          >
                            <TextArea
                              rows={11}
                              onPaste={handleCodePaste("customHtml")}
                              placeholder="<div class='tet-stage'><h1>Chúc Mừng Năm Mới</h1>...</div> (Dán trọn file HTML sẽ tự tách HTML/CSS/JS)"
                              className="font-mono text-xs"
                            />
                          </Form.Item>
                        ),
                      },
                      {
                        key: "css",
                        forceRender: true,
                        label: (
                          <span className="font-mono text-xs">
                            CSS {cssLen > 0 ? `(${cssLen})` : ""}
                          </span>
                        ),
                        children: (
                          <Form.Item name="customCss" className="!mb-1">
                            <TextArea
                              rows={11}
                              onPaste={handleCodePaste("customCss")}
                              placeholder=".tet-stage { background: radial-gradient(...); }"
                              className="font-mono text-xs"
                            />
                          </Form.Item>
                        ),
                      },
                      {
                        key: "js",
                        forceRender: true,
                        label: (
                          <span className="font-mono text-xs">
                            JavaScript (Hiệu ứng) {jsLen > 0 ? `(${jsLen})` : ""}
                          </span>
                        ),
                        children: (
                          <Form.Item name="customJs" className="!mb-1">
                            <TextArea
                              rows={11}
                              onPaste={handleCodePaste("customJs")}
                              placeholder="// Viết JS hiệu ứng pháo hoa Canvas, mở lì xì, tuyết rơi, đếm ngược..."
                              className="font-mono text-xs"
                            />
                          </Form.Item>
                        ),
                      },
                    ]}
                  />
                )}
                  </>
                )}

                {/* Display Schedule & Rules */}
                <div className="pt-2 mt-1 border-t border-line">
                  <Row gutter={12}>
                    <Col xs={24} sm={watchedDisplayType === "TOP_BAR" ? 24 : 12}>
                      <Form.Item name="displayScope" label="Phạm vi hiển thị" className="!mb-1">
                        <Select options={DISPLAY_SCOPE_OPTIONS} />
                      </Form.Item>
                    </Col>
                    {watchedDisplayType !== "TOP_BAR" && (
                      <Col xs={24} sm={12}>
                        <Form.Item name="displayFrequency" label="Tần suất xuất hiện" className="!mb-1">
                          <Select options={DISPLAY_FREQUENCY_OPTIONS} />
                        </Form.Item>
                      </Col>
                    )}
                  </Row>

                  <Row gutter={[12, 8]}>
                    <Col xs={24} md={12}>
                      <Form.Item
                        name="dateRange"
                        label="Lịch tự động hiển thị (để trống = chạy ngay khi bật)"
                        className="!mb-1"
                      >
                        <RangePicker
                          showTime={{ format: "HH:mm" }}
                          format="DD/MM/YYYY HH:mm"
                          className="w-full"
                          placeholder={["Bắt đầu", "Kết thúc"]}
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={12} md={6}>
                      <Form.Item name="priority" label="Ưu tiên" className="!mb-1">
                        <InputNumber min={0} max={999} className="w-full" />
                      </Form.Item>
                    </Col>
                    <Col xs={12} md={6}>
                      <Form.Item
                        name="isActive"
                        label="Hiển thị"
                        valuePropName="checked"
                        className="!mb-1"
                      >
                        <Switch checkedChildren="Bật" unCheckedChildren="Tắt" />
                      </Form.Item>
                    </Col>
                  </Row>
                </div>
              </div>
            </Col>

            {/* Right Column: Live WYSIWYG Preview */}
            <Col xs={24} lg={11}>
              <div className="sticky top-0 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-ink-secondary">
                    <Eye className="w-3.5 h-3.5 text-accent" />
                    {watchedDisplayType === "TOP_BAR"
                      ? "Xem trước trên Header (Desktop & Mobile)"
                      : "Xem trước trực tiếp (Chạy cả JS)"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="small"
                      icon={<Maximize2 className="w-3.5 h-3.5" />}
                      onClick={() => setPreviewItem(livePreviewModel)}
                    >
                      Phóng to
                    </Button>
                    <Tag color={watchedValues?.isActive ? "green" : "default"} className="!m-0">
                      {watchedValues?.isActive ? "Sẵn sàng" : "Đang tắt"}
                    </Tag>
                  </div>
                </div>
                {watchedDisplayType === "TOP_BAR" ? (
                  <AnnouncementTopBarPreview item={livePreviewModel} />
                ) : (
                  <div className="rounded-2xl overflow-hidden border border-line shadow-lg bg-surface-dark">
                    <AnnouncementStage
                      announcement={livePreviewModel}
                      compact
                      iframeHeight={500}
                    />
                  </div>
                )}
              </div>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
};

export default AdminAnnouncements;
