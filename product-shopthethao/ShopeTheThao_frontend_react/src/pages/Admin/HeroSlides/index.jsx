import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, Col, DatePicker, Form, Input, InputNumber, Modal, Radio, Row, Select, Slider, Switch, Table, Tabs, Tag, Tooltip } from "components/ui/shadcn";
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Image as ImageIcon,
  Layers,
  Monitor,
  Play,
  Plus,
  PowerOff,
  Smartphone,
  Sparkles,
  Tablet,
  Upload as UploadIcon,
} from "lucide-react";
import dayjs from "dayjs";
import heroSlidesApi from "api/Admin/HeroSlides/heroSlidesApi";
import uploadApi from "api/service/uploadApi";
import { useShop } from "context/ShopContext";
import HeroSlideshow from "components/common/HeroSlideshow";
import ActionColumn from "components/Admin/tableColumns/ActionColumn";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
} from "components/Admin";
import UserStatCard from "components/Admin/Accounts/UserStatCard";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import useClientPagination from "hooks/useClientPagination";
import {
  ACCENT_COLOR_SWATCHES,
  BUILTIN_HERO_IMAGES,
  CTA_URL_SUGGESTIONS,
  FOCAL_POINT_OPTIONS,
  HERO_CAMPAIGN_TEMPLATES,
  OVERLAY_STYLE_OPTIONS,
  TEXT_ALIGN_OPTIONS,
  TEXT_THEME_OPTIONS,
  TRANSITION_EFFECT_OPTIONS,
  resolveHeroImageUrl,
} from "constants/heroSlidePresets";
import { matchesVietnamese } from "utils/vietnameseSearch";
import { CONNECTING_MESSAGE, getFriendlyApiError } from "utils/networkStatus";
import { toast as message } from "components/ui/Toast";

const notifyHeroSlidesChanged = () => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("stylestore_hero_slides_updated", String(Date.now()));
  } catch {
    // Ignore storage quota or private browsing errors
  }
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const channel = new BroadcastChannel("stylestore_hero_slides");
      channel.postMessage({ type: "UPDATED", at: Date.now() });
      channel.close();
    } catch {
      // Ignore unsupported BroadcastChannel errors
    }
  }
};

const { RangePicker } = DatePicker;
const { TextArea } = Input;

const getSlideStatus = (slide) => {
  if (!slide?.isActive) {
    return { key: "INACTIVE", label: "Đang tắt", color: "default" };
  }
  const now = dayjs();
  const starts = slide?.startsAt ? dayjs(slide.startsAt) : null;
  const ends = slide?.endsAt ? dayjs(slide.endsAt) : null;
  if (starts && now.isBefore(starts)) {
    return { key: "SCHEDULED", label: "Đã lên lịch", color: "blue" };
  }
  if (ends && !now.isBefore(ends)) {
    return { key: "EXPIRED", label: "Hết hạn", color: "orange" };
  }
  return { key: "LIVE", label: "Đang hiển thị", color: "green" };
};

const TRANSITION_LABELS = {
  KEN_BURNS: "Ken Burns",
  FADE: "Fade mượt",
  SLIDE_LEFT: "Trượt ngang",
  ZOOM_OUT: "Zoom Out",
};

const OVERLAY_LABELS = {
  DARK_GRADIENT: "Obsidian tối",
  CRIMSON_GLOW: "Ánh đỏ",
  NAVY_BLUE: "Navy sâu",
  SOFT_LIGHT: "Sáng mờ",
  NONE: "Không phủ",
};

const ALIGN_LABELS = {
  LEFT: "Trái",
  CENTER: "Giữa",
  RIGHT: "Phải",
};

const formatLocalDateTime = (d) =>
  d ? dayjs(d).format("YYYY-MM-DDTHH:mm:ss") : null;

const AdminHeroSlides = () => {
  const isMobile = useIsMobileViewport(768);
  const { products } = useShop();

  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [reordering, setReordering] = useState(false);
  const [uploadingField, setUploadingField] = useState(null); // "desktop" | "mobile" | null

  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("ORDER_ASC");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSlide, setEditingSlide] = useState(null);
  const [mobileDetailSlide, setMobileDetailSlide] = useState(null);
  const [editorTab, setEditorTab] = useState("content");
  const [editorPreviewDevice, setEditorPreviewDevice] = useState("desktop");

  const [previewSlides, setPreviewSlides] = useState(null); // null or array of slides
  const [previewDevice, setPreviewDevice] = useState("desktop");
  const [previewTitle, setPreviewTitle] = useState("Xem trước Slideshow Trang chủ");

  const desktopFileInputRef = useRef(null);
  const mobileFileInputRef = useRef(null);

  const [form] = Form.useForm();
  const watchedValues = Form.useWatch([], form);

  const fetchSlides = useCallback(async () => {
    setLoading(true);
    try {
      const list = await heroSlidesApi.getAll();
      setSlides(list);
      setFetchError(null);
    } catch (err) {
      setSlides([]);
      setFetchError(err);
      if (!err?.isNetworkError) {
        message.error(getFriendlyApiError(err, "Không thể tải danh sách banner slideshow."));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSlides();
  }, [fetchSlides]);

  useEffect(() => {
    const handleReconnect = () => fetchSlides();
    window.addEventListener("ss:be-reconnected", handleReconnect);
    return () => window.removeEventListener("ss:be-reconnected", handleReconnect);
  }, [fetchSlides]);

  const stats = useMemo(() => {
    let live = 0;
    let scheduled = 0;
    let inactive = 0;
    slides.forEach((item) => {
      const st = getSlideStatus(item).key;
      if (st === "LIVE") live += 1;
      else if (st === "SCHEDULED") scheduled += 1;
      else inactive += 1;
    });
    return { total: slides.length, live, scheduled, inactive };
  }, [slides]);

  const isCustomOrderActive =
    sortBy !== "ORDER_ASC" || statusFilter !== "ALL" || Boolean(searchText.trim());
  const activeFilterCount =
    (statusFilter !== "ALL" ? 1 : 0) + (sortBy !== "ORDER_ASC" ? 1 : 0);

  const filteredSlides = useMemo(() => {
    const list = slides.filter((item) => {
      if (
        statusFilter !== "ALL" &&
        getSlideStatus(item).key !== statusFilter
      ) {
        return false;
      }
      if (!searchText.trim()) return true;
      return matchesVietnamese(
        searchText,
        item.name,
        item.eyebrow,
        item.headline,
        item.accentLine,
        item.subtitle
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "NEWEST") return Number(b.id || 0) - Number(a.id || 0);
      if (sortBy === "NAME_ASC") {
        return String(a.name || "").localeCompare(String(b.name || ""), "vi");
      }
      return Number(a.sortOrder ?? 9999) - Number(b.sortOrder ?? 9999);
    });
  }, [slides, statusFilter, searchText, sortBy]);

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    handlePageSizeChange,
    totalItems,
    totalPages,
    paginatedData,
  } = useClientPagination(filteredSlides, 10);

  const openCreateModal = () => {
    setEditingSlide(null);
    setEditorTab("content");
    setEditorPreviewDevice("desktop");
    const nextOrder =
      slides.reduce((max, s) => Math.max(max, Number(s.sortOrder) || 0), 0) + 1;
    form.resetFields();
    form.setFieldsValue({
      name: "",
      eyebrow: "BỘ SƯU TẬP MỚI 2026",
      headline: "Chuyển động chuẩn xác.",
      accentLine: "Phong cách bền bỉ.",
      subtitle:
        "Khám phá trang bị thể thao chính hãng tại StyleStore — giao nhanh toàn quốc, đổi size tận nhà 30 ngày.",
      imageUrl: "/images/hero-flagship.jpg",
      mobileImageUrl: "",
      imageAlt: "",
      focalPoint: "CENTER",
      textAlign: "LEFT",
      overlayStyle: "DARK_GRADIENT",
      overlayOpacity: 74,
      accentColor: "#E12D39",
      textTheme: "LIGHT",
      primaryCtaLabel: "Mua sắm ngay",
      primaryCtaUrl: "/products",
      secondaryCtaLabel: "Hàng mới về",
      secondaryCtaUrl: "/products?sort=newest",
      showSpotlight: true,
      spotlightProductId: undefined,
      transitionEffect: "KEN_BURNS",
      autoplayDurationMs: 6500,
      sortOrder: nextOrder,
      isActive: true,
      scheduleRange: null,
    });
    setModalOpen(true);
  };

  const openEditModal = (record) => {
    setEditingSlide(record);
    setEditorTab("content");
    setEditorPreviewDevice("desktop");
    form.resetFields();
    form.setFieldsValue({
      name: record.name || "",
      eyebrow: record.eyebrow || "",
      headline: record.headline || "",
      accentLine: record.accentLine || "",
      subtitle: record.subtitle || "",
      imageUrl: record.imageUrl || "",
      mobileImageUrl: record.mobileImageUrl || "",
      imageAlt: record.imageAlt || "",
      focalPoint: record.focalPoint || "CENTER",
      textAlign: record.textAlign || "LEFT",
      overlayStyle: record.overlayStyle || "DARK_GRADIENT",
      overlayOpacity:
        record.overlayOpacity !== null && record.overlayOpacity !== undefined
          ? Number(record.overlayOpacity)
          : 72,
      accentColor: record.accentColor || "#E12D39",
      textTheme: record.textTheme || "LIGHT",
      primaryCtaLabel: record.primaryCtaLabel || "",
      primaryCtaUrl: record.primaryCtaUrl || "",
      secondaryCtaLabel: record.secondaryCtaLabel || "",
      secondaryCtaUrl: record.secondaryCtaUrl || "",
      showSpotlight: record.showSpotlight !== false,
      spotlightProductId: record.spotlightProductId ?? undefined,
      transitionEffect: record.transitionEffect || "KEN_BURNS",
      autoplayDurationMs: Number(record.autoplayDurationMs) || 6500,
      sortOrder: Number(record.sortOrder) || 1,
      isActive: Boolean(record.isActive),
      scheduleRange:
        record.startsAt && record.endsAt
          ? [dayjs(record.startsAt), dayjs(record.endsAt)]
          : null,
    });
    setModalOpen(true);
  };

  const handleApplyTemplate = (tpl) => {
    form.setFieldsValue({
      ...tpl.values,
      name: form.getFieldValue("name") || tpl.label,
    });
    message.success(`Đã áp dụng mẫu "${tpl.label}"`);
  };

  const handleImageUpload = async (file, fieldKey) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      message.warning("Dung lượng ảnh tối đa là 5MB.");
      return;
    }
    setUploadingField(fieldKey);
    try {
      const uploadedName = await uploadApi.post(file);
      if (uploadedName) {
        form.setFieldsValue({
          [fieldKey === "mobile" ? "mobileImageUrl" : "imageUrl"]: uploadedName,
        });
        message.success(
          fieldKey === "mobile"
            ? "Đã tải ảnh Mobile lên máy chủ."
            : "Đã tải ảnh Banner lên máy chủ."
        );
      }
    } catch {
      message.error("Tải ảnh lên thất bại. Vui lòng thử lại.");
    } finally {
      setUploadingField(null);
    }
  };

  const handleSave = async () => {
    try {
      await form.validateFields();
      const values = form.getFieldsValue(true);
      setSubmitting(true);

      const hasSchedule =
        Array.isArray(values.scheduleRange) &&
        values.scheduleRange[0] &&
        values.scheduleRange[1];
      const [starts, ends] = hasSchedule ? values.scheduleRange : [null, null];

      const resolvedIsActive =
        values.isActive !== undefined
          ? Boolean(values.isActive)
          : editingSlide?.isActive !== undefined
          ? Boolean(editingSlide.isActive)
          : true;

      const resolvedShowSpotlight =
        values.showSpotlight !== undefined
          ? values.showSpotlight !== false
          : editingSlide?.showSpotlight !== false;

      const payload = {
        name: values.name?.trim(),
        eyebrow: values.eyebrow?.trim() || null,
        headline: values.headline?.trim(),
        accentLine: values.accentLine?.trim() || null,
        subtitle: values.subtitle?.trim() || null,
        imageUrl: values.imageUrl?.trim(),
        mobileImageUrl: values.mobileImageUrl?.trim() || null,
        imageAlt: values.imageAlt?.trim() || values.headline?.trim() || null,
        focalPoint: values.focalPoint || editingSlide?.focalPoint || "CENTER",
        textAlign: values.textAlign || editingSlide?.textAlign || "LEFT",
        overlayStyle:
          values.overlayStyle || editingSlide?.overlayStyle || "DARK_GRADIENT",
        overlayOpacity:
          values.overlayOpacity !== undefined
            ? Number(values.overlayOpacity)
            : editingSlide?.overlayOpacity !== undefined &&
              editingSlide?.overlayOpacity !== null
            ? Number(editingSlide.overlayOpacity)
            : 72,
        accentColor:
          values.accentColor?.trim() || editingSlide?.accentColor || "#E12D39",
        textTheme: values.textTheme || editingSlide?.textTheme || "LIGHT",
        primaryCtaLabel: values.primaryCtaLabel?.trim() || null,
        primaryCtaUrl: values.primaryCtaUrl?.trim() || null,
        secondaryCtaLabel: values.secondaryCtaLabel?.trim() || null,
        secondaryCtaUrl: values.secondaryCtaUrl?.trim() || null,
        showSpotlight: resolvedShowSpotlight,
        spotlightProductId:
          values.spotlightProductId !== undefined
            ? values.spotlightProductId || null
            : editingSlide?.spotlightProductId ?? null,
        transitionEffect:
          values.transitionEffect || editingSlide?.transitionEffect || "KEN_BURNS",
        autoplayDurationMs:
          Number(values.autoplayDurationMs) ||
          Number(editingSlide?.autoplayDurationMs) ||
          6500,
        sortOrder:
          values.sortOrder !== undefined && values.sortOrder !== null
            ? Number(values.sortOrder)
            : Number(editingSlide?.sortOrder) || 1,
        isActive: resolvedIsActive,
        startsAt:
          values.scheduleRange === undefined && editingSlide?.startsAt
            ? editingSlide.startsAt
            : formatLocalDateTime(starts),
        endsAt:
          values.scheduleRange === undefined && editingSlide?.endsAt
            ? editingSlide.endsAt
            : formatLocalDateTime(ends),
      };

      if (editingSlide?.id) {
        await heroSlidesApi.update(editingSlide.id, payload);
        message.success("Đã cập nhật slide banner thành công.");
      } else {
        await heroSlidesApi.create(payload);
        message.success("Đã tạo slide banner mới thành công.");
      }
      notifyHeroSlidesChanged();
      setModalOpen(false);
      await fetchSlides();
    } catch (err) {
      if (err?.errorFields) {
        setEditorTab("content");
        return;
      }
      const msg =
        err?.response?.data?.message ||
        "Không thể lưu slide. Vui lòng kiểm tra lại thông tin.";
      message.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleRow = async (record, checked) => {
    setTogglingId(record.id);
    try {
      await heroSlidesApi.toggleActive(record.id, checked);
      setSlides((prev) =>
        prev.map((s) => (s.id === record.id ? { ...s, isActive: checked } : s))
      );
      notifyHeroSlidesChanged();
      message.success(
        checked ? "Đã bật hiển thị slide trên Trang chủ." : "Đã tạm tắt slide."
      );
      return true;
    } catch {
      message.error("Không thể cập nhật trạng thái slide.");
      return false;
    } finally {
      setTogglingId(null);
    }
  };

  const handleMove = async (record, delta) => {
    const idx = slides.findIndex((s) => s.id === record.id);
    const targetIdx = idx + delta;
    if (idx < 0 || targetIdx < 0 || targetIdx >= slides.length) return;
    const nextOrder = [...slides];
    const [moved] = nextOrder.splice(idx, 1);
    nextOrder.splice(targetIdx, 0, moved);
    setSlides(nextOrder.map((item, i) => ({ ...item, sortOrder: i + 1 })));
    setReordering(true);
    try {
      const updated = await heroSlidesApi.reorder(nextOrder.map((s) => s.id));
      if (updated.length > 0) setSlides(updated);
      notifyHeroSlidesChanged();
      message.success("Đã cập nhật thứ tự hiển thị slideshow.");
    } catch {
      message.error("Không thể sắp xếp lại thứ tự slide.");
      fetchSlides();
    } finally {
      setReordering(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await heroSlidesApi.delete(id);
      notifyHeroSlidesChanged();
      message.success("Đã xóa slide banner.");
      await fetchSlides();
    } catch {
      message.error("Không thể xóa slide lúc này.");
    }
  };

  const liveEditorSlide = useMemo(
    () => ({
      id: editingSlide?.id ?? "editor-preview",
      name: watchedValues?.name || "Xem trước",
      eyebrow: watchedValues?.eyebrow || "",
      headline: watchedValues?.headline || "Tiêu đề banner của bạn",
      accentLine: watchedValues?.accentLine || "",
      subtitle: watchedValues?.subtitle || "",
      imageUrl: watchedValues?.imageUrl || "",
      mobileImageUrl: watchedValues?.mobileImageUrl || "",
      imageAlt: watchedValues?.imageAlt || "",
      focalPoint: watchedValues?.focalPoint || "CENTER",
      textAlign: watchedValues?.textAlign || "LEFT",
      overlayStyle: watchedValues?.overlayStyle || "DARK_GRADIENT",
      overlayOpacity:
        watchedValues?.overlayOpacity !== undefined
          ? Number(watchedValues.overlayOpacity)
          : 72,
      accentColor: watchedValues?.accentColor || "#E12D39",
      textTheme: watchedValues?.textTheme || "LIGHT",
      primaryCtaLabel: watchedValues?.primaryCtaLabel || "",
      primaryCtaUrl: watchedValues?.primaryCtaUrl || "/products",
      secondaryCtaLabel: watchedValues?.secondaryCtaLabel || "",
      secondaryCtaUrl: watchedValues?.secondaryCtaUrl || "/products",
      showSpotlight: watchedValues?.showSpotlight !== false,
      spotlightProductId: watchedValues?.spotlightProductId || null,
      transitionEffect: watchedValues?.transitionEffect || "KEN_BURNS",
      autoplayDurationMs: Number(watchedValues?.autoplayDurationMs) || 6500,
    }),
    [editingSlide?.id, watchedValues]
  );

  const openFullSlideshowPreview = () => {
    const activeOnly = slides.filter((s) => getSlideStatus(s).key === "LIVE");
    const target = activeOnly.length > 0 ? activeOnly : slides;
    if (target.length === 0) {
      message.info("Chưa có slide nào để xem trước.");
      return;
    }
    setPreviewTitle(
      activeOnly.length > 0
        ? `Xem trước ${activeOnly.length} slide đang hiển thị`
        : `Xem trước toàn bộ ${slides.length} slide`
    );
    setPreviewDevice("desktop");
    setPreviewSlides(target);
  };

  const productOptions = useMemo(
    () =>
      (products || []).map((p) => ({
        value: Number(p.id),
        label: `#${p.id} · ${p.name}`,
      })),
    [products]
  );

  const columns = [
    {
      title: "Thứ tự",
      key: "order",
      width: 96,
      align: "center",
      render: (_, record) => {
        const globalIdx = slides.findIndex((s) => s.id === record.id);
        return (
          <div className="inline-flex items-center gap-1">
            <span className="font-mono font-bold text-xs text-ink w-5 text-center tabular-nums">
              {record.sortOrder ?? globalIdx + 1}
            </span>
            <div className="flex flex-col gap-0.5">
              <Tooltip title={isCustomOrderActive ? "Đưa bộ lọc/sắp xếp về Mặc định để đổi thứ tự" : "Đưa lên trước"}>
                <button
                  type="button"
                  disabled={reordering || isCustomOrderActive || globalIdx <= 0}
                  onClick={() => handleMove(record, -1)}
                  aria-label="Đưa slide lên trước"
                  className="w-6 h-5 rounded border border-[#e4e4e7] bg-white hover:border-[#18181b] text-ink disabled:opacity-30 inline-flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                >
                  <ArrowUp size={11} />
                </button>
              </Tooltip>
              <Tooltip title={isCustomOrderActive ? "Đưa bộ lọc/sắp xếp về Mặc định để đổi thứ tự" : "Đưa xuống sau"}>
                <button
                  type="button"
                  disabled={reordering || isCustomOrderActive || globalIdx === slides.length - 1}
                  onClick={() => handleMove(record, 1)}
                  aria-label="Đưa slide xuống sau"
                  className="w-6 h-5 rounded border border-[#e4e4e7] bg-white hover:border-[#18181b] text-ink disabled:opacity-30 inline-flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                >
                  <ArrowDown size={11} />
                </button>
              </Tooltip>
            </div>
          </div>
        );
      },
    },
    {
      title: "Ảnh banner",
      key: "preview",
      width: 158,
      render: (_, record) => {
        const src = resolveHeroImageUrl(record.imageUrl);
        return (
          <div className="relative w-32 h-[72px] rounded-lg overflow-hidden bg-[#18181b] border border-[#e4e4e7] shrink-0">
            {src ? (
              <img
                src={src}
                alt={record.imageAlt || record.name}
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                  const fallback = e.currentTarget.nextElementSibling;
                  if (fallback) fallback.style.display = "flex";
                }}
                className="w-full h-full object-cover"
              />
            ) : null}
            <div
              style={{ display: src ? "none" : "flex" }}
              className="w-full h-full items-center justify-center flex-col gap-0.5 text-white/60 bg-[#18181b]"
            >
              <ImageIcon size={16} />
              <span className="text-[9px] font-mono">No img</span>
            </div>
            {record.mobileImageUrl && (
              <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-[#18181b]/80 text-white text-[9px] font-mono font-bold">
                +Mobile
              </span>
            )}
          </div>
        );
      },
    },
    {
      title: "Thông điệp & Chiến dịch",
      key: "message",
      width: 280,
      render: (_, record) => (
        <div className="min-w-0 flex flex-col gap-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-ink text-sm">{record.name}</span>
            {record.eyebrow && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#f4f4f5] text-[10px] font-mono font-semibold text-ink-secondary">
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: record.accentColor || "#E12D39" }}
                />
                {record.eyebrow}
              </span>
            )}
          </div>
          <p className="text-xs font-semibold text-ink-secondary m-0 truncate">
            {record.headline}
            {record.accentLine ? ` ${record.accentLine}` : ""}
          </p>
          {record.subtitle && (
            <p className="text-[11px] text-ink-muted m-0 line-clamp-1">
              {record.subtitle}
            </p>
          )}
        </div>
      ),
    },
    {
      title: "Hiệu ứng & Bố cục",
      key: "style",
      width: 195,
      render: (_, record) => (
        <div className="flex flex-col gap-1 text-xs">
          <div className="flex flex-wrap gap-1">
            <Tag color="geekblue" style={{ margin: 0 }}>
              {TRANSITION_LABELS[record.transitionEffect] || "Ken Burns"}
            </Tag>
            <Tag style={{ margin: 0 }}>
              {((Number(record.autoplayDurationMs) || 6500) / 1000).toFixed(1)}s
            </Tag>
          </div>
          <span className="text-[11px] text-ink-muted">
            Phủ: {OVERLAY_LABELS[record.overlayStyle] || "Obsidian"} (
            {record.overlayOpacity ?? 72}%) · Căn{" "}
            {ALIGN_LABELS[record.textAlign] || "Trái"}
          </span>
        </div>
      ),
    },
    {
      title: "Trạng thái & Lịch",
      key: "status",
      width: 190,
      render: (_, record) => {
        const st = getSlideStatus(record);
        return (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <Switch
                size="small"
                checked={Boolean(record.isActive)}
                loading={togglingId === record.id}
                onChange={(checked) => handleToggleRow(record, checked)}
              />
              <Tag color={st.color} style={{ margin: 0 }}>
                {st.label}
              </Tag>
            </div>
            {(record.startsAt || record.endsAt) && (
              <span className="inline-flex items-center gap-1 text-[10.5px] font-mono text-ink-muted">
                <Calendar size={11} />
                {record.startsAt ? dayjs(record.startsAt).format("DD/MM") : "—"} →{" "}
                {record.endsAt ? dayjs(record.endsAt).format("DD/MM/YYYY") : "∞"}
              </span>
            )}
          </div>
        );
      },
    },
    ActionColumn(openEditModal, handleDelete, {
      onView: (record) => {
        setPreviewTitle(`Xem trước: ${record.name}`);
        setPreviewDevice("desktop");
        setPreviewSlides([record]);
      },
      viewTooltip: "Xem trước banner",
      deleteDescription:
        "Slide banner sẽ bị xóa khỏi cơ sở dữ liệu và ngừng hiển thị trên Trang chủ.",
      isMobile,
    }),
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-5 min-w-0">
      {/* Header */}
      <div className="mb-0">
        <h1 className="page-title flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[#18181b] text-white inline-flex items-center justify-center shrink-0 shadow-[0_4px_10px_-2px_rgba(0,0,0,0.08)]">
            <Layers className="w-[18px] h-[18px]" />
          </span>
          <span>Slideshow &amp; Banner Trang chủ</span>
        </h1>
        <p className="text-xs text-ink-muted mt-1.5 m-0">
          Tùy chỉnh hình ảnh Desktop/Mobile, thông điệp, nút hành động, lớp phủ, hiệu ứng chuyển cảnh mượt mà và xem trước trực tiếp ngay trong trang quản trị.
        </p>
      </div>

      {/* KPI Cards */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <UserStatCard
            title="Tổng số slide"
            value={stats.total}
            subtitle="Lưu trữ trong cơ sở dữ liệu"
            tone="neutral"
            loading={loading}
            icon={<Layers size={18} strokeWidth={2} />}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <UserStatCard
            title="Đang hiển thị"
            value={stats.live}
            subtitle="Đang chạy trên Trang chủ"
            tone="success"
            loading={loading}
            icon={<CheckCircle2 size={18} strokeWidth={2} />}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <UserStatCard
            title="Đã lên lịch"
            value={stats.scheduled}
            subtitle="Chờ đến ngày bắt đầu"
            tone="info"
            loading={loading}
            icon={<Clock size={18} strokeWidth={2} />}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <UserStatCard
            title="Đang tắt / Hết hạn"
            value={stats.inactive}
            subtitle="Không hiển thị với khách"
            tone="warning"
            loading={loading}
            icon={<PowerOff size={18} strokeWidth={2} />}
          />
        </Col>
      </Row>

      {/* Unified Toolbar */}
      <AdminPageToolbar
        className="!mb-0"
        searchValue={searchText}
        onSearchChange={(val) => {
          setSearchText(val);
          setCurrentPage(1);
        }}
        searchPlaceholder="Tìm kiếm theo tên slide, tiêu đề, mô tả..."
        extra={
          <>
            <Select
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val);
                setCurrentPage(1);
              }}
              className="w-full sm:w-[172px] !h-[40px]"
              options={[
                { value: "ALL", label: "Tất cả trạng thái" },
                { value: "LIVE", label: "Đang hiển thị" },
                { value: "SCHEDULED", label: "Đã lên lịch" },
                { value: "EXPIRED", label: "Hết hạn" },
                { value: "INACTIVE", label: "Đang tắt" },
              ]}
            />
            <Button
              icon={<Play className="w-3.5 h-3.5" />}
              onClick={openFullSlideshowPreview}
              className="w-full sm:w-auto !h-[40px] !rounded-lg"
            >
              Xem trước
            </Button>
          </>
        }
        sortValue={sortBy}
        onSortChange={(val) => {
          setSortBy(val);
          setCurrentPage(1);
        }}
        sortOptions={[
          { value: "ORDER_ASC", label: "Thứ tự hiển thị" },
          { value: "NEWEST", label: "Mới tạo nhất" },
          { value: "NAME_ASC", label: "Tên A → Z" },
        ]}
        activeFilterCount={activeFilterCount}
        onResetFilters={() => {
          setSearchText("");
          setStatusFilter("ALL");
          setSortBy("ORDER_ASC");
          setCurrentPage(1);
        }}
        resultText={
          isCustomOrderActive
            ? `Tìm thấy ${filteredSlides.length} / ${slides.length} slide${
                sortBy !== "ORDER_ASC" || statusFilter !== "ALL" || searchText.trim()
                  ? " (đã khóa nút đổi thứ tự khi đang lọc/sắp xếp)"
                  : ""
              }`
            : null
        }
        onRefresh={fetchSlides}
        refreshLoading={loading}
        actionLabel="Thêm slide mới"
        actionIcon={<Plus className="w-4 h-4" />}
        onAction={openCreateModal}
      />

      {/* Mobile List vs Desktop Table */}
      {isMobile ? (
        <AdminMobileList
          items={paginatedData}
          loading={loading}
          emptyText={
            fetchError
              ? CONNECTING_MESSAGE
              : "Chưa có banner nào. Nhấn 'Thêm slide mới' để tạo slideshow đầu tiên."
          }
          hint="Chạm vào slide để xem trước, bật/tắt, đổi thứ tự, sửa hoặc xóa."
          onItemClick={setMobileDetailSlide}
          renderLeading={(record) => {
            const src = resolveHeroImageUrl(record.imageUrl);
            return (
              <div className="w-16 h-11 rounded-lg overflow-hidden bg-[#18181b] border border-[#e4e4e7] shrink-0 flex items-center justify-center">
                {src ? (
                  <img
                    src={src}
                    alt={record.imageAlt || record.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <ImageIcon size={16} className="text-white/50" />
                )}
              </div>
            );
          }}
          renderTitle={(record) => record.name}
          renderSubtitle={(record) =>
            `${record.headline || ""}${record.accentLine ? ` ${record.accentLine}` : ""}`.trim() || "—"
          }
          renderMeta={(record) => {
            const st = getSlideStatus(record);
            return (
              <>
                <Tag color={st.color} className="!m-0 !text-[10.5px]">
                  {st.label}
                </Tag>
                <span className="text-[11px] font-mono text-[#71717a]">
                  #{record.sortOrder ?? 1} · {TRANSITION_LABELS[record.transitionEffect] || "Ken Burns"}
                </span>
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
            scroll={{ x: 1120 }}
            locale={{
              emptyText: fetchError
                ? CONNECTING_MESSAGE
                : "Chưa có banner nào. Nhấn 'Thêm slide mới' để tạo slideshow đầu tiên.",
            }}
          />
        </div>
      )}

      <AdminMobileSheet
        open={Boolean(mobileDetailSlide)}
        onClose={() => setMobileDetailSlide(null)}
        code={mobileDetailSlide ? `SLIDE-${mobileDetailSlide.sortOrder ?? mobileDetailSlide.id}` : ""}
        badge={
          mobileDetailSlide ? (
            <Tag color={getSlideStatus(mobileDetailSlide).color} className="!m-0 !text-[11px]">
              {getSlideStatus(mobileDetailSlide).label}
            </Tag>
          ) : null
        }
        title={mobileDetailSlide?.name}
        subtitle={
          mobileDetailSlide
            ? `${mobileDetailSlide.headline || ""}${mobileDetailSlide.accentLine ? ` ${mobileDetailSlide.accentLine}` : ""}`.trim()
            : undefined
        }
        fields={[
          {
            label: "Hiệu ứng chuyển cảnh",
            value: mobileDetailSlide
              ? TRANSITION_LABELS[mobileDetailSlide.transitionEffect] || "Ken Burns"
              : "—",
          },
          {
            label: "Thời lượng",
            value: mobileDetailSlide
              ? `${((Number(mobileDetailSlide.autoplayDurationMs) || 6500) / 1000).toFixed(1)}s`
              : "—",
            mono: true,
          },
          {
            label: "Lớp phủ / Căn lề",
            value: mobileDetailSlide
              ? `${OVERLAY_LABELS[mobileDetailSlide.overlayStyle] || "Obsidian"} (${mobileDetailSlide.overlayOpacity ?? 72}%) · ${ALIGN_LABELS[mobileDetailSlide.textAlign] || "Trái"}`
              : "—",
            fullWidth: true,
          },
        ]}
        extraActions={
          mobileDetailSlide ? (
            <Button
              icon={<Eye className="w-4 h-4" />}
              onClick={() => {
                const target = mobileDetailSlide;
                setMobileDetailSlide(null);
                setPreviewTitle(`Xem trước: ${target.name}`);
                setPreviewDevice("mobile");
                setPreviewSlides([target]);
              }}
              className="!h-[42px] !px-3.5 !rounded-lg !font-semibold shrink-0"
            >
              Xem trước
            </Button>
          ) : null
        }
        onEdit={mobileDetailSlide ? () => openEditModal(mobileDetailSlide) : null}
        onDelete={mobileDetailSlide ? () => handleDelete(mobileDetailSlide.id) : null}
        softDelete={false}
        deleteOkText="Xóa vĩnh viễn"
        deleteTitle={`Xóa slide "${mobileDetailSlide?.name}"?`}
      >
        {mobileDetailSlide && (
          <div className="flex flex-col gap-3">
            {resolveHeroImageUrl(mobileDetailSlide.imageUrl) && (
              <div className="w-full h-36 rounded-lg overflow-hidden bg-[#18181b] border border-[#e4e4e7]">
                <img
                  src={resolveHeroImageUrl(mobileDetailSlide.imageUrl)}
                  alt={mobileDetailSlide.imageAlt || mobileDetailSlide.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="flex items-center justify-between p-3 rounded-lg bg-[#fafafa] border border-[#e4e4e7]">
              <div>
                <p className="text-[13px] font-bold text-[#09090b] m-0">Bật hiển thị trên Trang chủ</p>
                <p className="text-[11.5px] text-[#71717a] m-0">Đổi trạng thái ngay lập tức</p>
              </div>
              <Switch
                checked={Boolean(mobileDetailSlide.isActive)}
                loading={togglingId === mobileDetailSlide.id}
                onChange={async (checked) => {
                  const ok = await handleToggleRow(mobileDetailSlide, checked);
                  if (ok) {
                    setMobileDetailSlide((prev) => (prev ? { ...prev, isActive: checked } : prev));
                  }
                }}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button
                icon={<ArrowUp size={14} />}
                disabled={
                  reordering ||
                  slides.findIndex((s) => s.id === mobileDetailSlide.id) <= 0
                }
                onClick={() => handleMove(mobileDetailSlide, -1)}
                className="flex-1 !h-[38px] !rounded-lg"
              >
                Đưa lên trước
              </Button>
              <Button
                icon={<ArrowDown size={14} />}
                disabled={
                  reordering ||
                  slides.findIndex((s) => s.id === mobileDetailSlide.id) === slides.length - 1
                }
                onClick={() => handleMove(mobileDetailSlide, 1)}
                className="flex-1 !h-[38px] !rounded-lg"
              >
                Đưa xuống sau
              </Button>
            </div>
          </div>
        )}
      </AdminMobileSheet>

      <AdminPaginationBar
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={pageSize}
        totalItems={totalItems}
        setCurrentPage={setCurrentPage}
        handlePageSizeChange={handlePageSizeChange}
        itemLabel="slide banner"
      />

      {/* Hidden File Inputs */}
      <input
        ref={desktopFileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleImageUpload(f, "desktop");
          e.target.value = "";
        }}
      />
      <input
        ref={mobileFileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleImageUpload(f, "mobile");
          e.target.value = "";
        }}
      />

      {/* Create / Edit Modal with Real-time Split Preview */}
      <Modal
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        confirmLoading={submitting}
        okText={editingSlide ? "Lưu thay đổi" : "Tạo slide banner"}
        cancelText="Hủy"
        width="min(1260px, 96vw)"
        centered
        title={
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-accent" />
            <span>
              {editingSlide
                ? `Chỉnh sửa slide: ${editingSlide.name}`
                : "Tạo slide banner Trang chủ mới"}
            </span>
          </div>
        }
      >
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 pt-2">
          {/* Left Form Column */}
          <div className="xl:col-span-7 min-w-0">
            <Form form={form} layout="vertical" requiredMark="optional" preserve>
              <Tabs
                activeKey={editorTab}
                onChange={setEditorTab}
                size="small"
                items={[
                  {
                    key: "content",
                    label: "Ảnh & Thông điệp",
                    forceRender: true,
                    children: (
                      <div className="flex flex-col gap-1 lg:max-h-[62dvh] lg:overflow-y-auto lg:pr-1">
                        {/* Quick 1-click presets */}
                        <div className="mb-3">
                          <p className="text-[11px] font-mono font-bold uppercase tracking-[0.1em] text-ink-muted mb-2 m-0">
                            Mẫu thiết kế nhanh (1 chạm)
                          </p>
                          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-4 gap-2">
                            {HERO_CAMPAIGN_TEMPLATES.map((tpl) => (
                              <button
                                key={tpl.key}
                                type="button"
                                onClick={() => handleApplyTemplate(tpl)}
                                className="text-left p-2.5 rounded-lg border border-[#e4e4e7] bg-[#fafafa] hover:border-[#18181b] hover:bg-white transition-all cursor-pointer"
                              >
                                <p className="text-xs font-bold text-ink m-0 truncate">
                                  {tpl.label}
                                </p>
                                <p className="text-[10.5px] text-ink-muted m-0 mt-0.5 truncate">
                                  {tpl.desc}
                                </p>
                              </button>
                            ))}
                          </div>
                        </div>

                        <Row gutter={12}>
                          <Col xs={24} sm={12}>
                            <Form.Item
                              name="name"
                              label="Tên quản trị slide"
                              rules={[
                                {
                                  required: true,
                                  message: "Vui lòng nhập tên slide!",
                                },
                              ]}
                            >
                              <Input placeholder="VD: Chiến dịch Chạy bộ Mùa Hè" />
                            </Form.Item>
                          </Col>
                          <Col xs={24} sm={12}>
                            <Form.Item
                              name="eyebrow"
                              label="Nhãn nhỏ trên đầu (Eyebrow)"
                            >
                              <Input placeholder="VD: BỘ SƯU TẬP HIỆU SUẤT 2026" />
                            </Form.Item>
                          </Col>
                        </Row>

                        <Row gutter={12}>
                          <Col xs={24} sm={12}>
                            <Form.Item
                              name="headline"
                              label="Tiêu đề chính (Dòng 1)"
                              rules={[
                                {
                                  required: true,
                                  message: "Vui lòng nhập tiêu đề chính!",
                                },
                              ]}
                            >
                              <Input placeholder="VD: Chuyển động chuẩn xác." />
                            </Form.Item>
                          </Col>
                          <Col xs={24} sm={12}>
                            <Form.Item
                              name="accentLine"
                              label="Tiêu đề phụ nhấn (Dòng 2)"
                            >
                              <Input placeholder="VD: Phong cách bền bỉ." />
                            </Form.Item>
                          </Col>
                        </Row>

                        <Form.Item
                          name="subtitle"
                          label="Thông điệp / Mô tả ngắn trên ảnh"
                        >
                          <TextArea
                            rows={2}
                            maxLength={500}
                            showCount
                            placeholder="Nhập thông điệp khuyến mãi hoặc giới thiệu bộ sưu tập..."
                          />
                        </Form.Item>

                        {/* Desktop Image */}
                        <Form.Item
                          label="Hình ảnh Banner Desktop (bắt buộc)"
                          required
                        >
                          <div className="flex flex-col gap-2">
                            <div className="flex gap-2">
                              <Form.Item
                                name="imageUrl"
                                noStyle
                                rules={[
                                  {
                                    required: true,
                                    message: "Vui lòng tải ảnh hoặc dán URL!",
                                  },
                                ]}
                              >
                                <Input placeholder="URL ảnh, /images/... hoặc bấm Tải ảnh" />
                              </Form.Item>
                              <Button
                                icon={<UploadIcon className="w-4 h-4" />}
                                loading={uploadingField === "desktop"}
                                onClick={() =>
                                  desktopFileInputRef.current?.click()
                                }
                              >
                                Tải ảnh
                              </Button>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {BUILTIN_HERO_IMAGES.map((img) => (
                                <button
                                  key={img.url}
                                  type="button"
                                  onClick={() =>
                                    form.setFieldsValue({ imageUrl: img.url })
                                  }
                                  className={`px-2 py-1 rounded text-[11px] border cursor-pointer transition-colors ${
                                    watchedValues?.imageUrl === img.url
                                      ? "bg-[#18181b] text-white border-[#18181b]"
                                      : "bg-white text-ink-secondary border-[#e4e4e7] hover:border-[#18181b]"
                                  }`}
                                >
                                  {img.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </Form.Item>

                        {/* Mobile Image (optional) */}
                        <Row gutter={12}>
                          <Col xs={24} sm={14}>
                            <Form.Item label="Ảnh riêng cho Mobile (tùy chọn)">
                              <div className="flex gap-2">
                                <Form.Item name="mobileImageUrl" noStyle>
                                  <Input placeholder="Để trống sẽ dùng ảnh Desktop" />
                                </Form.Item>
                                <Button
                                  icon={<UploadIcon className="w-4 h-4" />}
                                  loading={uploadingField === "mobile"}
                                  onClick={() =>
                                    mobileFileInputRef.current?.click()
                                  }
                                >
                                  Tải
                                </Button>
                              </div>
                            </Form.Item>
                          </Col>
                          <Col xs={24} sm={10}>
                            <Form.Item
                              name="imageAlt"
                              label="Mô tả ảnh (SEO Alt)"
                            >
                              <Input placeholder="Tự lấy theo tiêu đề nếu trống" />
                            </Form.Item>
                          </Col>
                        </Row>

                        {/* CTAs */}
                        <Row gutter={12}>
                          <Col xs={24} sm={10}>
                            <Form.Item
                              name="primaryCtaLabel"
                              label="Chữ nút chính"
                            >
                              <Input placeholder="VD: Mua sắm bộ sưu tập" />
                            </Form.Item>
                          </Col>
                          <Col xs={24} sm={14}>
                            <Form.Item
                              name="primaryCtaUrl"
                              label="Đường dẫn nút chính"
                            >
                              <Input placeholder="/products" />
                            </Form.Item>
                          </Col>
                        </Row>

                        <Row gutter={12}>
                          <Col xs={24} sm={10}>
                            <Form.Item
                              name="secondaryCtaLabel"
                              label="Chữ nút phụ"
                            >
                              <Input placeholder="VD: Hàng mới về" />
                            </Form.Item>
                          </Col>
                          <Col xs={24} sm={14}>
                            <Form.Item
                              name="secondaryCtaUrl"
                              label="Đường dẫn nút phụ"
                            >
                              <Input placeholder="/products?sort=newest" />
                            </Form.Item>
                          </Col>
                        </Row>

                        <div className="flex flex-wrap gap-1.5 -mt-2 mb-2">
                          <span className="text-[11px] text-ink-muted mr-1 self-center">
                            Gán nhanh link nút chính:
                          </span>
                          {CTA_URL_SUGGESTIONS.map((s) => (
                            <button
                              key={s.value}
                              type="button"
                              onClick={() =>
                                form.setFieldsValue({
                                  primaryCtaUrl: s.value,
                                })
                              }
                              className="px-2 py-0.5 rounded bg-[#f4f4f5] hover:bg-[#e4e4e7] border-0 text-[11px] text-ink-secondary cursor-pointer"
                            >
                              {s.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ),
                  },
                  {
                    key: "style",
                    label: "Giao diện & Hiệu ứng",
                    forceRender: true,
                    children: (
                      <div className="flex flex-col gap-1 lg:max-h-[62dvh] lg:overflow-y-auto lg:pr-1">
                        <Row gutter={12}>
                          <Col xs={24} sm={12}>
                            <Form.Item
                              name="focalPoint"
                              label="Điểm lấy nét khung ảnh"
                            >
                              <Select options={FOCAL_POINT_OPTIONS} />
                            </Form.Item>
                          </Col>
                          <Col xs={24} sm={12}>
                            <Form.Item
                              name="textAlign"
                              label="Căn lề thông điệp"
                            >
                              <Radio.Group
                                optionType="button"
                                buttonStyle="solid"
                                className="w-full"
                                options={TEXT_ALIGN_OPTIONS}
                              />
                            </Form.Item>
                          </Col>
                        </Row>

                        <Row gutter={12}>
                          <Col xs={24} sm={12}>
                            <Form.Item
                              name="overlayStyle"
                              label="Kiểu lớp phủ nền"
                            >
                              <Select options={OVERLAY_STYLE_OPTIONS} />
                            </Form.Item>
                          </Col>
                          <Col xs={24} sm={12}>
                            <Form.Item
                              name="textTheme"
                              label="Tông màu chữ"
                            >
                              <Select options={TEXT_THEME_OPTIONS} />
                            </Form.Item>
                          </Col>
                        </Row>

                        <Form.Item
                          name="overlayOpacity"
                          label={`Độ đậm lớp phủ: ${watchedValues?.overlayOpacity ?? 72}%`}
                        >
                          <Slider min={0} max={95} />
                        </Form.Item>

                        <Form.Item label="Màu nhấn (chấm nhãn & điểm nhấn)">
                          <div className="flex flex-wrap items-center gap-2">
                            {ACCENT_COLOR_SWATCHES.map((sw) => {
                              const active =
                                String(
                                  watchedValues?.accentColor || ""
                                ).toUpperCase() === sw.value.toUpperCase();
                              return (
                                <button
                                  key={sw.value}
                                  type="button"
                                  title={sw.label}
                                  onClick={() =>
                                    form.setFieldsValue({
                                      accentColor: sw.value,
                                    })
                                  }
                                  className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                                    active
                                      ? "scale-110 border-[#18181b]"
                                      : "border-white shadow"
                                  }`}
                                  style={{ backgroundColor: sw.value }}
                                />
                              );
                            })}
                            <Form.Item name="accentColor" noStyle>
                              <Input
                                className="w-28 font-mono text-xs"
                                placeholder="#E12D39"
                              />
                            </Form.Item>
                          </div>
                        </Form.Item>

                        <Row gutter={12}>
                          <Col xs={24} sm={12}>
                            <Form.Item
                              name="transitionEffect"
                              label="Hiệu ứng chuyển cảnh"
                            >
                              <Select options={TRANSITION_EFFECT_OPTIONS} />
                            </Form.Item>
                          </Col>
                          <Col xs={24} sm={12}>
                            <Form.Item
                              name="autoplayDurationMs"
                              label={`Thời gian hiển thị: ${(
                                (Number(watchedValues?.autoplayDurationMs) ||
                                  6500) / 1000
                              ).toFixed(1)}s`}
                            >
                              <Slider min={2500} max={15000} step={500} />
                            </Form.Item>
                          </Col>
                        </Row>

                        <Row gutter={12} align="middle">
                          <Col xs={24} sm={9}>
                            <Form.Item
                              name="showSpotlight"
                              label="Hiện thẻ sản phẩm nổi bật"
                              valuePropName="checked"
                            >
                              <Switch />
                            </Form.Item>
                          </Col>
                          <Col xs={24} sm={15}>
                            <Form.Item
                              name="spotlightProductId"
                              label="Chọn sản phẩm ghim (để trống = tự xoay)"
                            >
                              <Select
                                allowClear
                                showSearch
                                optionFilterProp="label"
                                disabled={watchedValues?.showSpotlight === false}
                                placeholder="Tự động xoay vòng sản phẩm sẵn kho"
                                options={productOptions}
                              />
                            </Form.Item>
                          </Col>
                        </Row>
                      </div>
                    ),
                  },
                  {
                    key: "schedule",
                    label: (
                      <span className="inline-flex items-center gap-1.5">
                        <span>Lịch & Hiển thị</span>
                        <span
                          className={`inline-block w-2 h-2 rounded-full ${
                            (watchedValues?.isActive ?? editingSlide?.isActive ?? true)
                              ? "bg-[#16A34A]"
                              : "bg-[#94A3B8]"
                          }`}
                          aria-hidden="true"
                        />
                      </span>
                    ),
                    forceRender: true,
                    children: (
                      <div className="flex flex-col gap-2 py-2">
                        <Row gutter={12}>
                          <Col xs={24} sm={12}>
                            <Form.Item
                              name="sortOrder"
                              label="Thứ tự hiển thị (nhỏ hiển thị trước)"
                            >
                              <InputNumber min={1} className="w-full" />
                            </Form.Item>
                          </Col>
                          <Col xs={24} sm={12}>
                            <Form.Item
                              name="isActive"
                              label="Bật hiển thị trên Trang chủ"
                              valuePropName="checked"
                            >
                              <Switch
                                checkedChildren="Đang bật"
                                unCheckedChildren="Tạm tắt"
                              />
                            </Form.Item>
                          </Col>
                        </Row>

                        <Form.Item
                          name="scheduleRange"
                          label="Khoảng thời gian lên lịch (để trống = luôn hiển thị)"
                        >
                          <RangePicker
                            showTime={{ format: "HH:mm" }}
                            format="DD/MM/YYYY HH:mm"
                            className="w-full"
                            placeholder={["Bắt đầu", "Kết thúc"]}
                          />
                        </Form.Item>
                      </div>
                    ),
                  },
                ]}
              />
            </Form>
          </div>

          {/* Right Live Preview Column */}
          <div className="xl:col-span-5 min-w-0">
            <div className="xl:sticky xl:top-2 flex flex-col gap-2.5 p-3 rounded-2xl bg-[#F4F6FA] border border-[#e4e4e7]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink">
                  <Eye className="w-3.5 h-3.5 text-accent" />
                  Xem trước trực tiếp
                </span>
                <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-white border border-[#e4e4e7]">
                  {[
                    { key: "desktop", Icon: Monitor, label: "Desktop" },
                    { key: "tablet", Icon: Tablet, label: "Tablet" },
                    { key: "mobile", Icon: Smartphone, label: "Mobile" },
                  ].map(({ key, Icon, label }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setEditorPreviewDevice(key)}
                      title={label}
                      className={`px-2 py-1 rounded-md border-0 inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                        editorPreviewDevice === key
                          ? "bg-[#18181b] text-white"
                          : "bg-transparent text-ink-secondary hover:text-ink"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-center overflow-hidden rounded-xl border border-[#e4e4e7] bg-[#18181b]">
                <div
                  className="transition-all duration-base"
                  style={{
                    width:
                      editorPreviewDevice === "mobile"
                        ? "320px"
                        : editorPreviewDevice === "tablet"
                        ? "768px"
                        : "100%",
                    maxWidth: "100%",
                  }}
                >
                  <HeroSlideshow
                    slides={[liveEditorSlide]}
                    products={products}
                    previewMode
                    previewDevice={editorPreviewDevice}
                    autoPlay={false}
                  />
                </div>
              </div>

              <p className="text-[11px] text-ink-muted m-0">
                Mọi thay đổi về ảnh, thông điệp, màu nhấn, lớp phủ, căn lề và sản phẩm nổi bật đều cập nhật tức thì tại đây.
              </p>
            </div>
          </div>
        </div>
      </Modal>

      {/* Full Multi-Device Slideshow Preview Modal */}
      <Modal
        open={Boolean(previewSlides)}
        onCancel={() => setPreviewSlides(null)}
        footer={null}
        width="min(1220px, 96vw)"
        centered
        title={
          <div className="flex flex-wrap items-center justify-between gap-3 pr-6">
            <span className="font-bold text-ink">{previewTitle}</span>
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#f4f4f5] border border-[#e4e4e7]">
              {[
                { key: "desktop", Icon: Monitor, label: "Desktop" },
                { key: "tablet", Icon: Tablet, label: "Tablet" },
                { key: "mobile", Icon: Smartphone, label: "Mobile" },
              ].map(({ key, Icon, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPreviewDevice(key)}
                  className={`px-2.5 py-1 rounded-md border-0 inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                    previewDevice === key
                      ? "bg-[#18181b] text-white"
                      : "bg-transparent text-ink-secondary hover:text-ink"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        }
      >
        <div className="pt-2 flex justify-center bg-[#F4F6FA] rounded-xl p-3 border border-[#e4e4e7]">
          <div
            className="rounded-xl overflow-hidden shadow-lg transition-all duration-base"
            style={{
              width:
                previewDevice === "mobile"
                  ? "390px"
                  : previewDevice === "tablet"
                  ? "768px"
                  : "100%",
              maxWidth: "100%",
            }}
          >
            {previewSlides && (
              <HeroSlideshow
                slides={previewSlides}
                products={products}
                previewMode
                previewDevice={previewDevice}
                autoPlay
              />
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AdminHeroSlides;
