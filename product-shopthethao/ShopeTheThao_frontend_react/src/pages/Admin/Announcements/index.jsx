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
  Space,
  Tooltip,
  Row,
  Col,
  Tabs,
} from "antd";
import { ReloadOutlined } from "@ant-design/icons";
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
  Clock,
  PowerOff,
  Image as ImageIcon,
  FileCode2,
  Maximize2,
  Trash2,
} from "lucide-react";
import dayjs from "dayjs";
import announcementsApi from "api/Admin/Announcements/announcementsApi";
import uploadApi from "api/service/uploadApi";
import AnnouncementStage, { hasBuiltInCloseControl } from "components/common/AnnouncementStage";
import ActionColumn from "components/Admin/tableColumns/ActionColumn";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
} from "components/Admin";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import useClientPagination from "hooks/useClientPagination";
import {
  ANNOUNCEMENT_THEMES,
  ANNOUNCEMENT_EFFECTS,
  DISPLAY_SCOPE_OPTIONS,
  DISPLAY_FREQUENCY_OPTIONS,
  POPUP_SIZE_OPTIONS,
  getPopupSizeConfig,
  TEMPLATE_HOLIDAY_PRESETS,
  CUSTOM_CODE_PRESETS,
  parseImportedHtmlDocument,
} from "constants/announcementPresets";
import { matchesVietnamese } from "utils/vietnameseSearch";
import { toast as message } from "components/ui/Toast";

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

const looksLikeFullHtmlDoc = (text = "") =>
  /<!DOCTYPE|<html\b|<style\b|<script\b/i.test(String(text || ""));

const AdminAnnouncements = () => {
  const isMobile = useIsMobileViewport(768);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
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
  const [modeFilter, setModeFilter] = useState("ALL");

  const htmlFileInputRef = useRef(null);
  const imageFileInputRef = useRef(null);

  const [form] = Form.useForm();
  const watchedValues = Form.useWatch([], form);
  const watchedMode = Form.useWatch("renderMode", form) || "TEMPLATE";

  const fetchAnnouncements = useCallback(async () => {
    setLoading(true);
    try {
      const list = await announcementsApi.getAll();
      setItems(list);
    } catch {
      message.error("Không thể tải danh sách thông báo dịp lễ từ máy chủ.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  const stats = useMemo(() => {
    let live = 0;
    let scheduled = 0;
    let inactive = 0;
    items.forEach((item) => {
      const st = getAnnouncementStatus(item).key;
      if (st === "LIVE") live += 1;
      else if (st === "SCHEDULED") scheduled += 1;
      else inactive += 1;
    });
    return { total: items.length, live, scheduled, inactive };
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (modeFilter !== "ALL" && String(item.renderMode || "").toUpperCase() !== modeFilter) {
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
  }, [items, modeFilter, statusFilter, searchText]);

  const {
    paginatedData,
    currentPage,
    pageSize,
    totalItems,
    totalPages,
    handlePageChange,
    handlePageSizeChange,
  } = useClientPagination(filteredItems, 10);

  const openCreateModal = () => {
    setEditingItem(null);
    setActiveCodeTab("html");
    form.resetFields();
    form.setFieldsValue({
      name: "",
      renderMode: "TEMPLATE",
      popupSize: "LARGE",
      themePreset: "TET",
      effectType: "BLOSSOM",
      badgeText: "STYLESTORE · CHÀO MỪNG DỊP LỄ",
      title: "",
      subtitle: "",
      message: "",
      imageUrl: "",
      ctaLabel: "Khám phá ngay",
      ctaUrl: "/products",
      customHtml: "",
      customCss: "",
      customJs: "",
      displayScope: "HOME_ONLY",
      displayFrequency: "ONCE_PER_SESSION",
      priority: 10,
      isActive: true,
      dateRange: null,
    });
    setModalOpen(true);
  };

  const openEditModal = (record) => {
    setEditingItem(record);
    setActiveCodeTab("html");
    form.setFieldsValue({
      name: record.name,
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
      displayScope: record.displayScope || "HOME_ONLY",
      displayFrequency: record.displayFrequency || "ONCE_PER_SESSION",
      priority: Number(record.priority ?? 10),
      isActive: Boolean(record.isActive),
      dateRange:
        record.startsAt && record.endsAt
          ? [dayjs(record.startsAt), dayjs(record.endsAt)]
          : null,
    });
    setModalOpen(true);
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
      window.dispatchEvent(new Event("announcements-updated"));
      message.success(
        checked
          ? `Đã bật hiển thị "${record.name}" trên trang web.`
          : `Đã tắt thông báo "${record.name}".`
      );
    } catch (err) {
      message.error(err?.response?.data?.message || "Không thể thay đổi trạng thái hiển thị.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (id) => {
    try {
      await announcementsApi.delete(id);
      message.success("Đã xóa thông báo sự kiện.");
      window.dispatchEvent(new Event("announcements-updated"));
      fetchAnnouncements();
    } catch (err) {
      message.error(err?.response?.data?.message || "Không thể xóa thông báo.");
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const [start, end] = values.dateRange || [];

      let finalCustomHtml = values.renderMode === "CUSTOM_CODE" ? values.customHtml || "" : null;
      let finalCustomCss = values.renderMode === "CUSTOM_CODE" ? values.customCss || "" : null;
      let finalCustomJs = values.renderMode === "CUSTOM_CODE" ? values.customJs || "" : null;

      if (values.renderMode === "CUSTOM_CODE") {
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
        renderMode: values.renderMode || "TEMPLATE",
        popupSize: values.popupSize || "LARGE",
        themePreset: values.themePreset || "TET",
        effectType: values.effectType || "NONE",
        badgeText: values.badgeText?.trim() || null,
        title: values.title?.trim() || values.name?.trim() || "",
        subtitle: values.subtitle?.trim() || null,
        message: values.message || null,
        imageUrl: values.imageUrl?.trim() || null,
        ctaLabel: values.ctaLabel?.trim() || null,
        ctaUrl: values.ctaUrl?.trim() || null,
        customHtml: finalCustomHtml,
        customCss: finalCustomCss,
        customJs: finalCustomJs,
        displayScope: values.displayScope || "HOME_ONLY",
        displayFrequency: values.displayFrequency || "ONCE_PER_SESSION",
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
      window.dispatchEvent(new Event("announcements-updated"));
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
      renderMode: watchedValues?.renderMode || "TEMPLATE",
      popupSize: watchedValues?.popupSize || "LARGE",
      themePreset: watchedValues?.themePreset || "TET",
      effectType: watchedValues?.effectType || "BLOSSOM",
      badgeText: watchedValues?.badgeText || "",
      title: watchedValues?.title || "Tiêu đề thông báo dịp lễ",
      subtitle: watchedValues?.subtitle || "",
      message: watchedValues?.message || "",
      imageUrl: watchedValues?.imageUrl || "",
      ctaLabel: watchedValues?.ctaLabel || "",
      ctaUrl: watchedValues?.ctaUrl || "/products",
      customHtml: watchedValues?.customHtml || "",
      customCss: watchedValues?.customCss || "",
      customJs: watchedValues?.customJs || "",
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

  const columns = [
    {
      title: "Chiến dịch / Thông báo",
      dataIndex: "name",
      key: "name",
      width: 300,
      render: (name, record) => (
        <div className="min-w-0">
          <div className="font-semibold text-ink text-sm leading-snug">{name}</div>
          {record.renderMode === "TEMPLATE" && record.title && (
            <div className="text-xs text-ink-secondary truncate mt-0.5">{record.title}</div>
          )}
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            {record.renderMode === "CUSTOM_CODE" ? (
              <Tag color="purple" className="!m-0 !text-[11px]">
                {record.customJs?.trim() ? "HTML · CSS · JS" : "HTML · CSS"}
              </Tag>
            ) : (
              <Tag color="gold" className="!m-0 !text-[11px]">
                Mẫu: {ANNOUNCEMENT_THEMES[record.themePreset]?.label?.split(" (")[0] || record.themePreset}
              </Tag>
            )}
            <Tag color="geekblue" className="!m-0 !text-[11px]">
              Khung: {SIZE_SHORT_LABELS[record.popupSize || "LARGE"] || "Lớn"}
            </Tag>
            <Tag className="!m-0 !text-[11px]">Ưu tiên #{record.priority ?? 10}</Tag>
          </div>
        </div>
      ),
    },
    {
      title: "Phạm vi & Tần suất",
      key: "scope",
      width: 170,
      render: (_, record) => (
        <div className="flex flex-col gap-1 text-xs">
          <span className="font-medium text-ink">
            {SCOPE_LABELS[record.displayScope] || record.displayScope}
          </span>
          <span className="text-ink-muted">
            {FREQ_LABELS[record.displayFrequency] || record.displayFrequency}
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

  return (
    <div className="flex flex-col gap-5 min-w-0">
      {/* Header */}
      <div className="mb-0">
        <h1 className="page-title flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[#0B1324] text-white inline-flex items-center justify-center shrink-0 shadow-[0_4px_10px_-2px_rgba(11,19,36,0.28)]">
            <Megaphone className="w-[18px] h-[18px]" />
          </span>
          <span>Thông báo toàn trang &amp; Chào mừng Dịp lễ</span>
        </h1>
        <p className="text-xs text-ink-muted mt-1.5 m-0">
          Tùy chỉnh popup trang trí Tết, lễ hội hoặc import trọn bộ code HTML + CSS + JavaScript (pháo hoa, lì xì, tuyết rơi, hiệu ứng tương tác) với khung hiển thị lớn.
        </p>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl border border-[#0B1324]/[0.07] bg-[#FAFBFD] hover:bg-white hover:border-[#0B1324]/15 hover:shadow-[0_6px_18px_-10px_rgba(11,19,36,0.12)] transition-all duration-fast flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-ink-muted m-0">Tổng chiến dịch</p>
            <p className="text-2xl font-mono font-extrabold text-[#0B1324] mt-1.5 m-0 tabular-nums leading-none">
              {stats.total}
            </p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-[#0B1324]/[0.06] text-[#0B1324] ring-1 ring-[#0B1324]/10 flex items-center justify-center shrink-0">
            <Megaphone className="w-5 h-5" />
          </span>
        </div>

        <div className="p-4 rounded-2xl border border-[#0B1324]/[0.07] bg-[#FAFBFD] hover:bg-white hover:border-[#0B1324]/15 hover:shadow-[0_6px_18px_-10px_rgba(11,19,36,0.12)] transition-all duration-fast flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-ink-muted m-0">Đang hiển thị live</p>
            <p className="text-2xl font-mono font-extrabold text-[#047857] mt-1.5 m-0 tabular-nums leading-none">
              {stats.live}
            </p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-[#ECFDF5] text-[#047857] ring-1 ring-[#A7F3D0] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </span>
        </div>

        <div className="p-4 rounded-2xl border border-[#0B1324]/[0.07] bg-[#FAFBFD] hover:bg-white hover:border-[#0B1324]/15 hover:shadow-[0_6px_18px_-10px_rgba(11,19,36,0.12)] transition-all duration-fast flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-ink-muted m-0">Đã lên lịch lễ</p>
            <p className="text-2xl font-mono font-extrabold text-[#1D4ED8] mt-1.5 m-0 tabular-nums leading-none">
              {stats.scheduled}
            </p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#BFDBFE] flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </span>
        </div>

        <div className="p-4 rounded-2xl border border-[#0B1324]/[0.07] bg-[#FAFBFD] hover:bg-white hover:border-[#0B1324]/15 hover:shadow-[0_6px_18px_-10px_rgba(11,19,36,0.12)] transition-all duration-fast flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-ink-muted m-0">Đang tắt / Hết hạn</p>
            <p className="text-2xl font-mono font-extrabold text-ink-secondary mt-1.5 m-0 tabular-nums leading-none">
              {stats.inactive}
            </p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-white border border-[#0B1324]/[0.08] text-ink-muted flex items-center justify-center shrink-0">
            <PowerOff className="w-5 h-5" />
          </span>
        </div>
      </div>

      {/* Unified Filter & Action Toolbar */}
      <AdminPageToolbar
        className="!mb-0"
        searchValue={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Tìm theo tên chiến dịch, tiêu đề, lời chúc..."
        extra={
          <>
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              className="w-[155px] !h-[42px]"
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
              onChange={setModeFilter}
              className="w-[170px] !h-[42px]"
              options={[
                { value: "ALL", label: "Tất cả chế độ" },
                { value: "TEMPLATE", label: "Mẫu thiết kế sẵn" },
                { value: "CUSTOM_CODE", label: "Import HTML/CSS/JS" },
              ]}
            />
            <Button
              icon={<ReloadOutlined />}
              onClick={fetchAnnouncements}
              loading={loading}
              className="!h-[42px] !rounded-lg"
            >
              Làm mới
            </Button>
          </>
        }
        actionLabel="Tạo thông báo mới"
        actionIcon={<Plus className="w-4 h-4" />}
        onAction={openCreateModal}
      />

      {/* Mobile List vs Desktop Table */}
      {isMobile ? (
        <AdminMobileList
          items={paginatedData}
          loading={loading}
          emptyText="Chưa có thông báo sự kiện nào phù hợp."
          hint="Chạm vào thông báo để xem trước, bật/tắt, chỉnh sửa hoặc xóa."
          onItemClick={setMobileDetailItem}
          renderLeading={(record) => (
            <div className="w-10 h-10 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center shrink-0">
              {record.renderMode === "CUSTOM_CODE" ? (
                <Code2 className="w-4 h-4 text-[#7C3AED]" aria-hidden="true" />
              ) : (
                <Megaphone className="w-4 h-4 text-[#0B1324]" aria-hidden="true" />
              )}
            </div>
          )}
          renderTitle={(record) => record.name}
          renderSubtitle={(record) =>
            `${SCOPE_LABELS[record.displayScope] || record.displayScope} · ${FREQ_LABELS[record.displayFrequency] || record.displayFrequency}`
          }
          renderMeta={(record) => {
            const st = getAnnouncementStatus(record);
            return (
              <>
                <Tag color={st.color} className="!m-0 !text-[10.5px]">
                  {st.label}
                </Tag>
                <Tag color={record.renderMode === "CUSTOM_CODE" ? "purple" : "gold"} className="!m-0 !text-[10.5px]">
                  {record.renderMode === "CUSTOM_CODE" ? "HTML/CSS/JS" : "Mẫu sẵn"}
                </Tag>
              </>
            );
          }}
        />
      ) : (
        <div className="table-container">
          <Table
            rowKey="id"
            columns={columns}
            dataSource={paginatedData}
            loading={loading}
            pagination={false}
            scroll={{ x: 1020 }}
            locale={{
              emptyText:
                "Chưa có thông báo sự kiện nào. Nhấn 'Tạo thông báo mới' để thiết kế thông báo Tết / dịp lễ hoặc import code HTML/CSS/JS.",
            }}
          />
        </div>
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
          mobileDetailItem?.renderMode === "TEMPLATE" ? mobileDetailItem?.title : "Chế độ Import HTML/CSS/JS"
        }
        fields={[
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
        ]}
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
                await handleToggleRow(mobileDetailItem, checked);
                setMobileDetailItem((prev) => (prev ? { ...prev, isActive: checked } : prev));
              }}
            />
          </div>
        )}
      </AdminMobileSheet>
      <AdminPaginationBar
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={pageSize}
        totalItems={totalItems}
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
        itemLabel="thông báo"
      />

      {/* Full-Size Live Preview Modal */}
      <Modal
        open={Boolean(previewItem)}
        onCancel={() => setPreviewItem(null)}
        footer={null}
        closable={
          !(
            previewItem?.renderMode === "CUSTOM_CODE" &&
            hasBuiltInCloseControl(previewItem?.customHtml, previewItem?.customJs)
          )
        }
        width={previewModalSize.modalWidth}
        centered
        destroyOnClose
        styles={{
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
        }}
      >
        {previewItem && (
          <AnnouncementStage
            announcement={previewItem}
            fullViewport={
              previewItem.renderMode === "CUSTOM_CODE" &&
              previewItem.popupSize === "FULLSCREEN"
            }
            onRequestClose={() => setPreviewItem(null)}
            iframeHeight={previewModalSize.defaultHeight}
          />
        )}
      </Modal>

      {/* Create / Edit Split-View Studio Modal */}
      <Modal
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSubmit}
        confirmLoading={submitting}
        okText={editingItem ? "Lưu cập nhật" : "Tạo thông báo"}
        cancelText="Hủy"
        width={1260}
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
              <div className="flex flex-col gap-3 max-h-[72vh] overflow-y-auto pr-1">
                {/* Mode Selector */}
                <Form.Item
                  name="renderMode"
                  label="Chế độ thiết kế giao diện"
                  className="!mb-1"
                >
                  <Radio.Group optionType="button" buttonStyle="solid" className="w-full">
                    <Radio.Button value="TEMPLATE" className="w-1/2 text-center">
                      <span className="inline-flex items-center gap-1.5">
                        <LayoutTemplate className="w-3.5 h-3.5" />
                        Mẫu dịp lễ trực quan
                      </span>
                    </Radio.Button>
                    <Radio.Button value="CUSTOM_CODE" className="w-1/2 text-center">
                      <span className="inline-flex items-center gap-1.5">
                        <Code2 className="w-3.5 h-3.5" />
                        Import Code HTML · CSS · JS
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
                      <div className="flex items-center gap-2">
                        <input
                          ref={htmlFileInputRef}
                          type="file"
                          accept=".html,.htm,.txt"
                          onChange={handleImportHtmlFile}
                          className="hidden"
                        />
                        <Button
                          size="small"
                          type="primary"
                          ghost
                          icon={<UploadIcon className="w-3.5 h-3.5" />}
                          onClick={() => htmlFileInputRef.current?.click()}
                        >
                          Import file .html
                        </Button>
                        <Button
                          size="small"
                          icon={<Sparkles className="w-3.5 h-3.5" />}
                          onClick={handleManualSplitCurrentCode}
                        >
                          Tự tách HTML/CSS/JS
                        </Button>
                        <Button
                          size="small"
                          icon={<Download className="w-3.5 h-3.5" />}
                          onClick={handleExportHtmlFile}
                        >
                          Export .html
                        </Button>
                        <Button
                          size="small"
                          danger
                          icon={<Trash2 className="w-3.5 h-3.5" />}
                          onClick={handleClearCustomCode}
                        >
                          Xóa sạch code
                        </Button>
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

                {/* Display Schedule & Rules */}
                <div className="pt-2 mt-1 border-t border-line">
                  <Row gutter={12}>
                    <Col xs={24} sm={12}>
                      <Form.Item name="displayScope" label="Phạm vi hiển thị" className="!mb-1">
                        <Select options={DISPLAY_SCOPE_OPTIONS} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={12}>
                      <Form.Item name="displayFrequency" label="Tần suất xuất hiện" className="!mb-1">
                        <Select options={DISPLAY_FREQUENCY_OPTIONS} />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Row gutter={12}>
                    <Col xs={24} sm={16}>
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
                    <Col xs={12} sm={4}>
                      <Form.Item name="priority" label="Ưu tiên" className="!mb-1">
                        <InputNumber min={0} max={999} className="w-full" />
                      </Form.Item>
                    </Col>
                    <Col xs={12} sm={4}>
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
                    Xem trước trực tiếp (Chạy cả JS)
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
                <div className="rounded-2xl overflow-hidden border border-line shadow-lg bg-surface-dark">
                  <AnnouncementStage
                    announcement={livePreviewModel}
                    compact
                    iframeHeight={500}
                  />
                </div>
              </div>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
};

export default AdminAnnouncements;
