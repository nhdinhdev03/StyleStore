import React, { useCallback, useEffect, useMemo, useState } from "react";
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
  Tag,
  Tooltip,
} from "antd";
import {
  Ticket,
  Plus,
  Copy,
  Check,
  Sparkles,
  Clock,
  CheckCircle2,
  XCircle,
  Wand2,
  Calendar,
} from "lucide-react";
import dayjs from "dayjs";
import vouchersApi from "api/Admin/Vouchers/vouchersApi";
import ActionColumn from "components/Admin/tableColumns/ActionColumn";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
} from "components/Admin";
import AdminStatStrip from "components/Admin/common/AdminStatStrip";
import useClientPagination from "hooks/useClientPagination";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import { useShop, formatVND } from "context/ShopContext";
import { ADMIN_ACTIONS } from "hooks/roles";
import { canPerformAction, getStoredRoles } from "utils/roleManager";
import { matchesVietnamese } from "utils/vietnameseSearch";
import { getFriendlyApiError } from "utils/networkStatus";
import { toast as message } from "components/ui/Toast";

const { RangePicker } = DatePicker;

const HOLIDAY_PRESETS = [
  {
    name: "Tết Nguyên Đán",
    code: `TET${new Date().getFullYear()}`,
    discountType: "AMOUNT",
    discountValue: 150000,
    minOrderAmount: 800000,
    usageLimit: 200,
    days: 15,
  },
  {
    name: "Lễ 30/4 - 1/5",
    code: "LE3004",
    discountType: "AMOUNT",
    discountValue: 100000,
    minOrderAmount: 500000,
    usageLimit: 150,
    days: 7,
  },
  {
    name: "Quốc Khánh 2/9",
    code: "QUOCKHANH29",
    discountType: "PERCENT",
    discountValue: 15,
    maxDiscount: 300000,
    minOrderAmount: 600000,
    usageLimit: 200,
    days: 7,
  },
  {
    name: "Black Friday",
    code: "BLACKFRIDAY",
    discountType: "PERCENT",
    discountValue: 25,
    maxDiscount: 500000,
    minOrderAmount: 1000000,
    usageLimit: 300,
    days: 5,
  },
  {
    name: "Giáng Sinh",
    code: "NOEL100K",
    discountType: "AMOUNT",
    discountValue: 100000,
    minOrderAmount: 400000,
    usageLimit: 200,
    days: 10,
  },
  {
    name: "Flash Sale Cuối Tuần",
    code: "WEEKEND50K",
    discountType: "AMOUNT",
    discountValue: 50000,
    minOrderAmount: 0,
    usageLimit: 100,
    days: 3,
  },
];

const getVoucherStatus = (voucher) => {
  const now = dayjs();
  const starts = voucher?.startsAt ? dayjs(voucher.startsAt) : null;
  const ends = voucher?.endsAt ? dayjs(voucher.endsAt) : null;
  const limit = voucher?.usageLimit;
  const used = Number(voucher?.usedCount || 0);

  if (limit !== null && limit !== undefined && used >= Number(limit)) {
    return { key: "EXHAUSTED", label: "Hết lượt", color: "volcano" };
  }
  if (starts && now.isBefore(starts)) {
    return { key: "UPCOMING", label: "Sắp diễn ra", color: "blue" };
  }
  if (ends && !now.isBefore(ends)) {
    return { key: "EXPIRED", label: "Đã hết hạn", color: "default" };
  }
  return { key: "ACTIVE", label: "Đang hoạt động", color: "green" };
};

const generateRandomCode = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i += 1) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `STYLE${suffix}`;
};

const AdminVouchers = () => {
  const isMobile = useIsMobileViewport(768);
  const { refreshCatalog } = useShop();
  const roles = getStoredRoles();
  const canWrite = canPerformAction(roles, ADMIN_ACTIONS.VOUCHERS_WRITE);
  const canDelete = canPerformAction(roles, ADMIN_ACTIONS.VOUCHERS_DELETE);

  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState(null);
  const [mobileDetailVoucher, setMobileDetailVoucher] = useState(null);
  const [copiedCode, setCopiedCode] = useState(null);

  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("NEWEST");

  const [form] = Form.useForm();
  const watchedType = Form.useWatch("discountType", form) || "AMOUNT";
  const watchedValue = Form.useWatch("discountValue", form);
  const watchedMaxDiscount = Form.useWatch("maxDiscount", form);
  const watchedMinOrder = Form.useWatch("minOrderAmount", form);
  const watchedCode = Form.useWatch("code", form);

  const fetchVouchers = useCallback(async () => {
    setLoading(true);
    try {
      const list = await vouchersApi.getAll();
      setVouchers(list);
    } catch (err) {
      if (!err?.isNetworkError) {
        message.error(getFriendlyApiError(err, "Không thể tải danh sách mã giảm giá."));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVouchers();
  }, [fetchVouchers]);

  const stats = useMemo(() => {
    let active = 0;
    let upcoming = 0;
    let ended = 0;
    vouchers.forEach((v) => {
      const st = getVoucherStatus(v).key;
      if (st === "ACTIVE") active += 1;
      else if (st === "UPCOMING") upcoming += 1;
      else ended += 1;
    });
    return { total: vouchers.length, active, upcoming, ended };
  }, [vouchers]);

  const activeFilterCount =
    (statusFilter !== "ALL" ? 1 : 0) +
    (typeFilter !== "ALL" ? 1 : 0) +
    (sortBy !== "NEWEST" ? 1 : 0);

  const filteredVouchers = useMemo(() => {
    const list = vouchers.filter((v) => {
      if (typeFilter !== "ALL" && String(v.discountType).toUpperCase() !== typeFilter) {
        return false;
      }
      const st = getVoucherStatus(v).key;
      if (statusFilter === "ACTIVE" && st !== "ACTIVE") return false;
      if (statusFilter === "UPCOMING" && st !== "UPCOMING") return false;
      if (statusFilter === "ENDED" && st !== "EXPIRED" && st !== "EXHAUSTED") return false;

      if (searchText.trim()) {
        const hit = matchesVietnamese(
          searchText,
          v.code,
          v.discountType === "AMOUNT" ? "tien co dinh" : "phan tram",
          String(v.discountValue)
        );
        if (!hit) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "ENDING_SOON") {
        const aEnd = a.endsAt ? dayjs(a.endsAt).valueOf() : Number.MAX_SAFE_INTEGER;
        const bEnd = b.endsAt ? dayjs(b.endsAt).valueOf() : Number.MAX_SAFE_INTEGER;
        return aEnd - bEnd;
      }
      if (sortBy === "VALUE_DESC") {
        return Number(b.discountValue || 0) - Number(a.discountValue || 0);
      }
      if (sortBy === "USED_DESC") {
        return Number(b.usedCount || 0) - Number(a.usedCount || 0);
      }
      if (sortBy === "CODE_ASC") {
        return String(a.code || "").localeCompare(String(b.code || ""), "vi");
      }
      return Number(b.id || 0) - Number(a.id || 0);
    });
  }, [vouchers, searchText, statusFilter, typeFilter, sortBy]);

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    handlePageSizeChange,
    totalItems,
    totalPages,
    paginatedData,
    resetPage,
  } = useClientPagination(filteredVouchers, 10);

  const handleOpenCreate = () => {
    setEditingVoucher(null);
    form.resetFields();
    form.setFieldsValue({
      discountType: "AMOUNT",
      discountValue: 50000,
      minOrderAmount: 0,
      maxDiscount: null,
      usageLimit: 100,
      dateRange: [dayjs().startOf("day"), dayjs().add(7, "day").endOf("day")],
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (record) => {
    setEditingVoucher(record);
    form.setFieldsValue({
      code: record.code,
      discountType: String(record.discountType || "AMOUNT").toUpperCase(),
      discountValue: Number(record.discountValue || 0),
      maxDiscount: record.maxDiscount != null ? Number(record.maxDiscount) : null,
      minOrderAmount: Number(record.minOrderAmount || 0),
      usageLimit: record.usageLimit != null ? Number(record.usageLimit) : null,
      dateRange:
        record.startsAt && record.endsAt
          ? [dayjs(record.startsAt), dayjs(record.endsAt)]
          : null,
    });
    setModalOpen(true);
  };

  const applyHolidayPreset = (preset) => {
    form.setFieldsValue({
      code: preset.code,
      discountType: preset.discountType,
      discountValue: preset.discountValue,
      maxDiscount: preset.maxDiscount ?? null,
      minOrderAmount: preset.minOrderAmount ?? 0,
      usageLimit: preset.usageLimit ?? null,
      dateRange: [
        dayjs().startOf("day"),
        dayjs().add(preset.days, "day").endOf("day"),
      ],
    });
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      const [startDt, endDt] = values.dateRange || [];
      if (!startDt || !endDt || !endDt.isAfter(startDt)) {
        message.error("Thời gian kết thúc phải sau thời gian bắt đầu.");
        return;
      }

      const payload = {
        code: String(values.code || "").trim().toUpperCase(),
        discountType: values.discountType,
        discountValue: Number(values.discountValue),
        maxDiscount:
          values.discountType === "PERCENT" && values.maxDiscount
            ? Number(values.maxDiscount)
            : null,
        minOrderAmount: Number(values.minOrderAmount || 0),
        usageLimit:
          values.usageLimit !== undefined && values.usageLimit !== null && values.usageLimit !== ""
            ? Number(values.usageLimit)
            : null,
        startsAt: startDt.format("YYYY-MM-DDTHH:mm:ss"),
        endsAt: endDt.format("YYYY-MM-DDTHH:mm:ss"),
      };

      setSubmitting(true);
      if (editingVoucher) {
        await vouchersApi.update(editingVoucher.id, payload);
        message.success(`Đã cập nhật mã giảm giá ${payload.code}.`);
      } else {
        await vouchersApi.create(payload);
        message.success(`Đã tạo mã giảm giá ${payload.code} thành công!`);
      }

      setModalOpen(false);
      setEditingVoucher(null);
      form.resetFields();
      await fetchVouchers();
      refreshCatalog?.();
    } catch (err) {
      if (err?.errorFields) return;
      const msg =
        err?.response?.data?.message ||
        (typeof err?.response?.data === "string" ? err.response.data : null) ||
        "Không thể lưu mã giảm giá. Vui lòng kiểm tra lại thông tin.";
      message.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await vouchersApi.delete(id);
      message.success("Đã xóa mã giảm giá.");
      await fetchVouchers();
      refreshCatalog?.();
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        "Không thể xóa mã giảm giá này.";
      message.error(msg);
    }
  };

  const handleCopyCode = (code) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(code);
    message.success(`Đã sao chép mã ${code}`);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  // Live deduction preview inside Create/Edit modal
  const livePreview = useMemo(() => {
    const minOrd = Math.max(0, Number(watchedMinOrder) || 0);
    const sampleSubtotal = Math.max(1000000, minOrd);
    const val = Math.max(0, Number(watchedValue) || 0);
    let discount = 0;
    if (watchedType === "AMOUNT") {
      discount = Math.min(sampleSubtotal, Math.round(val));
    } else {
      const raw = Math.round((sampleSubtotal * Math.min(100, val)) / 100);
      const cap = Math.max(0, Number(watchedMaxDiscount) || 0);
      discount = cap > 0 ? Math.min(raw, cap) : raw;
      discount = Math.min(sampleSubtotal, discount);
    }
    return {
      sampleSubtotal,
      discount,
      finalPrice: Math.max(0, sampleSubtotal - discount),
    };
  }, [watchedType, watchedValue, watchedMaxDiscount, watchedMinOrder]);

  const actionCol = ActionColumn(handleOpenEdit, handleDelete, {
    canEdit: canWrite,
    canDelete,
    deleteTitle: "Xóa vĩnh viễn mã voucher?",
    deleteDescription: "Mã voucher sẽ bị xóa khỏi hệ thống (không chuyển vào Thùng rác).",
    deleteOkText: "Xóa vĩnh viễn",
  });

  const columns = [
    {
      title: "Mã Voucher",
      dataIndex: "code",
      key: "code",
      width: 175,
      render: (code) => (
        <div className="inline-flex items-center gap-1.5">
          <span className="px-2.5 py-1 rounded bg-[#0b1324] text-white font-mono text-xs font-bold tracking-wider">
            {code}
          </span>
          <Tooltip title="Sao chép mã">
            <button
              type="button"
              onClick={() => handleCopyCode(code)}
              aria-label={`Sao chép mã ${code}`}
              className="w-7 h-7 inline-flex items-center justify-center rounded border border-line bg-surface hover:border-brand text-ink-secondary hover:text-ink cursor-pointer transition-colors"
            >
              {copiedCode === code ? (
                <Check size={13} className="text-[var(--ss-success)]" />
              ) : (
                <Copy size={13} />
              )}
            </button>
          </Tooltip>
        </div>
      ),
    },
    {
      title: "Loại & Mức giảm",
      key: "discount",
      width: 215,
      render: (_, record) => {
        const isPercent = String(record.discountType).toUpperCase() === "PERCENT";
        return (
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1.5">
              <Tag color={isPercent ? "purple" : "red"} style={{ margin: 0, fontWeight: 700 }}>
                {isPercent
                  ? `-${Number(record.discountValue)}%`
                  : `-${formatVND(record.discountValue)}`}
              </Tag>
              <span className="text-[11px] text-ink-muted">
                {isPercent ? "Theo %" : "Trừ tiền trực tiếp"}
              </span>
            </div>
            {isPercent && Number(record.maxDiscount) > 0 && (
              <span className="text-[11px] text-ink-secondary">
                Tối đa: <strong className="font-mono">{formatVND(record.maxDiscount)}</strong>
              </span>
            )}
          </div>
        );
      },
    },
    {
      title: "Đơn tối thiểu",
      dataIndex: "minOrderAmount",
      key: "minOrderAmount",
      width: 140,
      align: "right",
      render: (val) => (
        <span className="font-mono text-xs font-semibold tabular-nums text-ink">
          {Number(val) > 0 ? formatVND(val) : "Mọi đơn (0₫)"}
        </span>
      ),
    },
    {
      title: "Lượt sử dụng",
      key: "usage",
      width: 155,
      render: (_, record) => {
        const used = Number(record.usedCount || 0);
        const limit = record.usageLimit;
        const pct = limit ? Math.min(100, Math.round((used / Number(limit)) * 100)) : 0;
        return (
          <div className="flex flex-col gap-1">
            <span className="font-mono text-xs font-semibold tabular-nums">
              {used.toLocaleString("vi-VN")} /{" "}
              {limit ? Number(limit).toLocaleString("vi-VN") : "∞"}
            </span>
            {limit ? (
              <div className="w-full h-1.5 rounded-full bg-surface-subtle overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    pct >= 95 ? "bg-red-600" : pct >= 70 ? "bg-amber-500" : "bg-emerald-600"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            ) : (
              <span className="text-[11px] text-ink-muted">Không giới hạn</span>
            )}
          </div>
        );
      },
    },
    {
      title: "Thời gian áp dụng",
      key: "window",
      width: 225,
      render: (_, record) => (
        <div className="flex flex-col gap-0.5 text-xs font-mono">
          <span className="text-ink">
            BĐ: {record.startsAt ? dayjs(record.startsAt).format("DD/MM/YYYY HH:mm") : "—"}
          </span>
          <span className="text-ink-secondary">
            KT: {record.endsAt ? dayjs(record.endsAt).format("DD/MM/YYYY HH:mm") : "—"}
          </span>
        </div>
      ),
    },
    {
      title: "Trạng thái",
      key: "status",
      width: 135,
      render: (_, record) => {
        const st = getVoucherStatus(record);
        return (
          <Tag color={st.color} style={{ fontWeight: 600 }}>
            {st.label}
          </Tag>
        );
      },
    },
    ...(actionCol ? [actionCol] : []),
  ];

  const kpiCards = [
    { label: "Tổng số Voucher", value: stats.total, Icon: Ticket, tone: "text-ink" },
    { label: "Đang hoạt động", value: stats.active, Icon: CheckCircle2, tone: "text-emerald-700" },
    { label: "Sắp diễn ra", value: stats.upcoming, Icon: Clock, tone: "text-blue-700" },
    { label: "Hết hạn / Hết lượt", value: stats.ended, Icon: XCircle, tone: "text-red-700" },
  ];

  return (
    <div className="size-page">
      <div className="content-wrapper flex flex-col gap-5 min-w-0">
        {/* Header */}
        <div className="mb-1">
          <h2 className="page-title !mb-1">Quản lý Mã giảm giá (Voucher)</h2>
          <p className="text-xs text-ink-muted m-0">
            Tạo linh hoạt chương trình ưu đãi cho ngày lễ, Flash Sale theo số tiền cố định (₫) hoặc phần trăm (%) cùng khung giờ hiệu lực chính xác.
          </p>
        </div>

        {/* Clickable KPI Strip */}
        <AdminStatStrip
          activeKey={statusFilter}
          loading={loading && stats.total === 0}
          className="!mb-0"
          items={[
            {
              key: "ALL",
              label: "Tổng số Voucher",
              value: stats.total,
              hint: "Toàn bộ chương trình ưu đãi",
              icon: Ticket,
              tone: "neutral",
              onClick: () => {
                setStatusFilter("ALL");
                resetPage();
              },
            },
            {
              key: "ACTIVE",
              label: "Đang hoạt động",
              value: stats.active,
              hint: "Khách hàng có thể áp dụng",
              icon: CheckCircle2,
              tone: "green",
              dot: stats.active > 0,
              pulse: stats.active > 0,
              onClick: () => {
                setStatusFilter("ACTIVE");
                resetPage();
              },
            },
            {
              key: "UPCOMING",
              label: "Sắp diễn ra",
              value: stats.upcoming,
              hint: "Đã lên lịch tự động bật",
              icon: Clock,
              tone: "blue",
              onClick: () => {
                setStatusFilter("UPCOMING");
                resetPage();
              },
            },
            {
              key: "ENDED",
              label: "Hết hạn / Hết lượt",
              value: stats.ended,
              hint: "Đã kết thúc chương trình",
              icon: XCircle,
              tone: "red",
              onClick: () => {
                setStatusFilter("ENDED");
                resetPage();
              },
            },
          ]}
        />

        {/* Unified Toolbar */}
        <AdminPageToolbar
          className="!mb-0"
          searchValue={searchText}
          onSearchChange={(val) => {
            setSearchText(val);
            resetPage();
          }}
          searchPlaceholder="Tìm theo mã voucher (VD: TET, NOEL, SPORT10)..."
          onRefresh={fetchVouchers}
          refreshLoading={loading}
          extra={
            <>
              <Select
                className="w-full sm:w-[155px] !h-[42px]"
                value={statusFilter}
                onChange={(val) => {
                  setStatusFilter(val);
                  resetPage();
                }}
                options={[
                  { value: "ALL", label: "Tất cả trạng thái" },
                  { value: "ACTIVE", label: "Đang hoạt động" },
                  { value: "UPCOMING", label: "Sắp diễn ra" },
                  { value: "ENDED", label: "Hết hạn / Hết lượt" },
                ]}
              />
              <Select
                className="w-full sm:w-[155px] !h-[42px]"
                value={typeFilter}
                onChange={(val) => {
                  setTypeFilter(val);
                  resetPage();
                }}
                options={[
                  { value: "ALL", label: "Tất cả loại giảm" },
                  { value: "AMOUNT", label: "Tiền cố định (₫)" },
                  { value: "PERCENT", label: "Phần trăm (%)" },
                ]}
              />
            </>
          }
          sortValue={sortBy}
          onSortChange={(val) => {
            setSortBy(val);
            resetPage();
          }}
          sortOptions={[
            { value: "NEWEST", label: "Mới tạo nhất" },
            { value: "ENDING_SOON", label: "Sắp hết hạn" },
            { value: "VALUE_DESC", label: "Mức giảm cao nhất" },
            { value: "USED_DESC", label: "Dùng nhiều nhất" },
            { value: "CODE_ASC", label: "Mã A → Z" },
          ]}
          activeFilterCount={activeFilterCount}
          onResetFilters={() => {
            setSearchText("");
            setStatusFilter("ALL");
            setTypeFilter("ALL");
            setSortBy("NEWEST");
            resetPage();
          }}
          resultText={
            activeFilterCount > 0 || searchText.trim()
              ? `Tìm thấy ${filteredVouchers.length} / ${vouchers.length} mã giảm giá phù hợp`
              : null
          }
          actionLabel={canWrite ? "Tạo Voucher mới" : undefined}
          actionIcon={<Plus size={15} strokeWidth={2.2} />}
          onAction={canWrite ? handleOpenCreate : undefined}
        />

        {/* Mobile List vs Desktop Table */}
        {isMobile ? (
          <AdminMobileList
            items={paginatedData}
            loading={loading}
            emptyText="Chưa có mã giảm giá nào phù hợp."
            hint="Chạm vào mã voucher để sao chép, xem chi tiết hoặc chỉnh sửa."
            onItemClick={setMobileDetailVoucher}
            renderLeading={(record) => {
              const isPercent = String(record.discountType).toUpperCase() === "PERCENT";
              return (
                <div className="min-w-[54px] h-11 px-2 rounded-lg bg-[#0B1324] text-white flex items-center justify-center shrink-0">
                  <span className="font-mono text-[11px] font-bold">
                    {isPercent ? `-${Number(record.discountValue)}%` : `${Math.round(Number(record.discountValue) / 1000)}K`}
                  </span>
                </div>
              );
            }}
            renderTitle={(record) => record.code}
            renderSubtitle={(record) => {
              const used = Number(record.usedCount || 0);
              const limit = record.usageLimit;
              return `Đã dùng: ${used}/${limit ?? "∞"} · Đơn tối thiểu ${Number(record.minOrderAmount) > 0 ? formatVND(record.minOrderAmount) : "0₫"}`;
            }}
            renderMeta={(record) => {
              const st = getVoucherStatus(record);
              return (
                <>
                  <Tag color={st.color} className="!m-0 !text-[10.5px] !font-semibold">
                    {st.label}
                  </Tag>
                  {record.endsAt && (
                    <span className="text-[11px] font-mono text-[#64748B]">
                      HSD: {dayjs(record.endsAt).format("DD/MM/YY")}
                    </span>
                  )}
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
              scroll={{ x: 1080 }}
            />
          </div>
        )}

        <AdminMobileSheet
          open={Boolean(mobileDetailVoucher)}
          onClose={() => setMobileDetailVoucher(null)}
          code={mobileDetailVoucher?.id}
          badge={
            mobileDetailVoucher ? (
              <Tag color={getVoucherStatus(mobileDetailVoucher).color} className="!m-0 !text-[11px] !font-semibold">
                {getVoucherStatus(mobileDetailVoucher).label}
              </Tag>
            ) : null
          }
          title={mobileDetailVoucher?.code}
          subtitle={
            mobileDetailVoucher
              ? String(mobileDetailVoucher.discountType).toUpperCase() === "PERCENT"
                ? `Giảm ${Number(mobileDetailVoucher.discountValue)}% theo giá trị đơn hàng`
                : `Giảm trực tiếp ${formatVND(mobileDetailVoucher.discountValue)}`
              : undefined
          }
          fields={[
            {
              label: "Mức giảm",
              value: mobileDetailVoucher
                ? String(mobileDetailVoucher.discountType).toUpperCase() === "PERCENT"
                  ? `-${Number(mobileDetailVoucher.discountValue)}%`
                  : `-${formatVND(mobileDetailVoucher.discountValue)}`
                : "—",
              mono: true,
              valueClassName: "text-[#b83b23]",
            },
            {
              label: "Giảm tối đa",
              value:
                mobileDetailVoucher &&
                String(mobileDetailVoucher.discountType).toUpperCase() === "PERCENT" &&
                Number(mobileDetailVoucher.maxDiscount) > 0
                  ? formatVND(mobileDetailVoucher.maxDiscount)
                  : "Không giới hạn",
              mono: true,
            },
            {
              label: "Đơn tối thiểu",
              value:
                Number(mobileDetailVoucher?.minOrderAmount) > 0
                  ? formatVND(mobileDetailVoucher.minOrderAmount)
                  : "Mọi đơn (0₫)",
              mono: true,
            },
            {
              label: "Lượt sử dụng",
              value: mobileDetailVoucher
                ? `${Number(mobileDetailVoucher.usedCount || 0).toLocaleString("vi-VN")} / ${
                    mobileDetailVoucher.usageLimit
                      ? Number(mobileDetailVoucher.usageLimit).toLocaleString("vi-VN")
                      : "∞"
                  }`
                : "—",
              mono: true,
            },
            {
              label: "Thời gian hiệu lực",
              value: mobileDetailVoucher
                ? `${mobileDetailVoucher.startsAt ? dayjs(mobileDetailVoucher.startsAt).format("DD/MM/YYYY HH:mm") : "—"} → ${
                    mobileDetailVoucher.endsAt ? dayjs(mobileDetailVoucher.endsAt).format("DD/MM/YYYY HH:mm") : "—"
                  }`
                : "—",
              mono: true,
              fullWidth: true,
            },
          ]}
          extraActions={
            mobileDetailVoucher ? (
              <Button
                icon={copiedCode === mobileDetailVoucher.code ? <Check size={15} /> : <Copy size={15} />}
                onClick={() => handleCopyCode(mobileDetailVoucher.code)}
                className="!h-[42px] !px-3.5 !rounded-lg !font-semibold shrink-0"
              >
                Sao chép
              </Button>
            ) : null
          }
          onEdit={mobileDetailVoucher && canWrite ? () => handleOpenEdit(mobileDetailVoucher) : null}
          onDelete={mobileDetailVoucher && canDelete ? () => handleDelete(mobileDetailVoucher.id) : null}
          softDelete={false}
          deleteOkText="Xóa vĩnh viễn"
          deleteTitle={`Xóa vĩnh viễn mã giảm giá ${mobileDetailVoucher?.code}?`}
        />

        {/* Unified Admin Pagination */}
        <AdminPaginationBar
          totalPages={totalPages}
          totalItems={totalItems}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          pageSize={pageSize}
          handlePageSizeChange={handlePageSizeChange}
          itemLabel="mã giảm giá"
        />
      </div>

      {/* Create / Edit Voucher Modal */}
      <Modal
        open={modalOpen}
        title={
          <div className="flex items-center gap-2">
            <Ticket size={18} className="text-accent" />
            <span>
              {editingVoucher
                ? `Cập nhật Voucher ${editingVoucher.code}`
                : "Tạo Mã giảm giá (Voucher) mới"}
            </span>
          </div>
        }
        onCancel={() => {
          setModalOpen(false);
          setEditingVoucher(null);
        }}
        onOk={handleSave}
        confirmLoading={submitting}
        okText={editingVoucher ? "Lưu thay đổi" : "Tạo Voucher"}
        cancelText="Hủy"
        width={720}
        centered
        destroyOnClose
      >
        {/* Quick Holiday Presets (Create mode only) */}
        {!editingVoucher && (
          <div className="mb-4 p-3 rounded-md bg-[#fafaf8] border border-[#e7e5e0]">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ink mb-2">
              <Sparkles size={14} className="text-accent" />
              <span>Mẫu nhanh cho các dịp lễ &amp; Flash Sale (bấm để điền nhanh, có thể chỉnh sửa tự do):</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {HOLIDAY_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => applyHolidayPreset(preset)}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white border border-line hover:border-brand hover:text-accent text-ink-secondary cursor-pointer transition-colors"
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <Form form={form} layout="vertical">
          <div className="grid grid-cols-1 sm:grid-cols-[1.35fr_1fr] gap-x-4">
            <Form.Item
              name="code"
              label="Mã Voucher (In hoa, không dấu)"
              rules={[
                { required: true, message: "Vui lòng nhập mã voucher." },
                {
                  pattern: /^[A-Za-z0-9_-]{3,30}$/,
                  message: "Chỉ gồm chữ không dấu, số, '-' hoặc '_' (3–30 ký tự).",
                },
              ]}
            >
              <Input
                placeholder="VD: TET2026, LE3004, GIAM100K"
                maxLength={30}
                style={{ textTransform: "uppercase", fontFamily: "var(--ss-font-mono, monospace)", fontWeight: 700 }}
                suffix={
                  <Tooltip title="Tạo mã ngẫu nhiên">
                    <button
                      type="button"
                      onClick={() => form.setFieldValue("code", generateRandomCode())}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline bg-transparent border-0 cursor-pointer"
                    >
                      <Wand2 size={12} />
                      <span>Tạo mã</span>
                    </button>
                  </Tooltip>
                }
              />
            </Form.Item>

            <Form.Item
              name="discountType"
              label="Hình thức giảm giá"
              rules={[{ required: true }]}
            >
              <Radio.Group
                optionType="button"
                buttonStyle="solid"
                style={{ width: "100%", display: "flex" }}
                onChange={(e) => {
                  if (e.target.value === "AMOUNT") {
                    form.setFieldValue("maxDiscount", null);
                    if ((form.getFieldValue("discountValue") || 0) <= 100) {
                      form.setFieldValue("discountValue", 50000);
                    }
                  } else if ((form.getFieldValue("discountValue") || 0) > 100) {
                    form.setFieldValue("discountValue", 10);
                  }
                }}
              >
                <Radio.Button value="AMOUNT" style={{ flex: 1, textAlign: "center" }}>
                  Số tiền (₫)
                </Radio.Button>
                <Radio.Button value="PERCENT" style={{ flex: 1, textAlign: "center" }}>
                  Phần trăm (%)
                </Radio.Button>
              </Radio.Group>
            </Form.Item>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
            <Form.Item
              name="discountValue"
              label={watchedType === "AMOUNT" ? "Số tiền giảm (₫)" : "Phần trăm giảm (%)"}
              rules={[
                { required: true, message: "Vui lòng nhập mức giảm." },
                {
                  validator: (_, val) => {
                    const n = Number(val);
                    if (Number.isNaN(n) || n <= 0) {
                      return Promise.reject(new Error("Giá trị giảm phải lớn hơn 0."));
                    }
                    if (watchedType === "PERCENT" && n > 100) {
                      return Promise.reject(new Error("Phần trăm giảm tối đa là 100%."));
                    }
                    return Promise.resolve();
                  },
                },
              ]}
            >
              <InputNumber
                style={{ width: "100%" }}
                min={1}
                max={watchedType === "PERCENT" ? 100 : 100000000}
                step={watchedType === "AMOUNT" ? 10000 : 5}
                formatter={(v) =>
                  v ? `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : ""
                }
                parser={(v) => (v ? v.replace(/\./g, "") : "")}
                addonAfter={watchedType === "AMOUNT" ? "₫" : "%"}
              />
            </Form.Item>

            {watchedType === "PERCENT" && (
              <Form.Item
                name="maxDiscount"
                label="Giảm tối đa (₫)"
                tooltip="Bỏ trống nếu không giới hạn mức giảm tối đa"
              >
                <InputNumber
                  style={{ width: "100%" }}
                  min={0}
                  step={50000}
                  placeholder="Bỏ trống = không giới hạn"
                  formatter={(v) =>
                    v ? `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : ""
                  }
                  parser={(v) => (v ? v.replace(/\./g, "") : "")}
                  addonAfter="₫"
                />
              </Form.Item>
            )}

            <Form.Item
              name="minOrderAmount"
              label="Đơn hàng tối thiểu (₫)"
              tooltip="Nhập 0 hoặc bỏ trống để áp dụng cho mọi đơn hàng"
            >
              <InputNumber
                style={{ width: "100%" }}
                min={0}
                step={50000}
                placeholder="0 = Áp dụng mọi đơn"
                formatter={(v) =>
                  v !== undefined && v !== null
                    ? `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".")
                    : ""
                }
                parser={(v) => (v ? v.replace(/\./g, "") : "")}
                addonAfter="₫"
              />
            </Form.Item>

            <Form.Item
              name="usageLimit"
              label="Giới hạn lượt sử dụng"
              tooltip="Bỏ trống nếu không giới hạn tổng số lượt dùng"
              className={watchedType === "PERCENT" ? "" : "sm:col-span-2"}
            >
              <InputNumber
                style={{ width: "100%" }}
                min={editingVoucher?.usedCount ? Math.max(1, editingVoucher.usedCount) : 1}
                placeholder="Bỏ trống = không giới hạn"
              />
            </Form.Item>
          </div>

          <Form.Item
            name="dateRange"
            label={
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={13} />
                <span>Thời gian hiệu lực (Ngày bắt đầu → Ngày kết thúc)</span>
              </span>
            }
            rules={[
              { required: true, message: "Vui lòng chọn ngày bắt đầu và ngày kết thúc." },
              {
                validator: (_, val) => {
                  if (Array.isArray(val) && val[0] && val[1] && !val[1].isAfter(val[0])) {
                    return Promise.reject(
                      new Error("Thời gian kết thúc phải sau thời gian bắt đầu.")
                    );
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            <RangePicker
              showTime={{ format: "HH:mm" }}
              format="DD/MM/YYYY HH:mm"
              style={{ width: "100%" }}
              placeholder={["Ngày & giờ bắt đầu", "Ngày & giờ kết thúc"]}
            />
          </Form.Item>

          {/* Live Price Deduction Preview */}
          <div className="rounded-md border border-[var(--ss-success-border)] bg-[var(--ss-success-bg)] p-3.5 text-xs">
            <div className="font-semibold text-[var(--ss-success)] mb-1">
              Xem trước liên kết trừ giá sản phẩm ({(watchedCode || "MÃ MỚI").toUpperCase()})
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-ink">
              <span>
                Đơn mẫu <strong className="font-mono">{formatVND(livePreview.sampleSubtotal)}</strong>
                {" "}→ Trừ{" "}
                <strong className="font-mono text-[var(--ss-success)]">
                  -{formatVND(livePreview.discount)}
                </strong>
              </span>
              <span className="font-mono font-bold text-accent">
                Còn thanh toán: {formatVND(livePreview.finalPrice)}
              </span>
            </div>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default AdminVouchers;
