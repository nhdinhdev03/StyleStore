import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Modal,
  Switch,
  InputNumber,
  Select,
  Button,
  Popconfirm,
  Spin,
  Tag,
} from "antd";
import dayjs from "dayjs";
import {
  Clock,
  Database,
  Play,
  Save,
  Trash2,
  ShieldCheck,
} from "lucide-react";
import { userHistoryApi } from "api/Admin";
import { toast as message } from "components/ui/Toast";

const DEFAULT_POLICY = {
  enabled: true,
  retentionValue: 30,
  retentionUnit: "DAYS",
  cleanupIntervalMinutes: 60,
  scope: "ALL",
  batchSize: 5000,
};

const QUICK_PRESETS = [
  { label: "24 giờ", value: 24, unit: "HOURS" },
  { label: "3 ngày", value: 3, unit: "DAYS" },
  { label: "7 ngày", value: 7, unit: "DAYS" },
  { label: "14 ngày", value: 14, unit: "DAYS" },
  { label: "30 ngày", value: 30, unit: "DAYS" },
  { label: "90 ngày", value: 90, unit: "DAYS" },
];

const INTERVAL_OPTIONS = [
  { value: 15, label: "Mỗi 15 phút" },
  { value: 30, label: "Mỗi 30 phút" },
  { value: 60, label: "Mỗi 1 giờ" },
  { value: 360, label: "Mỗi 6 giờ" },
  { value: 720, label: "Mỗi 12 giờ" },
  { value: 1440, label: "Mỗi 24 giờ" },
];

const SCOPE_OPTIONS = [
  { value: "ALL", label: "Tất cả nhật ký cũ hơn mốc" },
  { value: "READ_ONLY", label: "Chỉ xóa bản ghi đã xem" },
  { value: "AUTH_ONLY", label: "Chỉ xóa lịch sử đăng nhập / đăng xuất" },
];

const BATCH_OPTIONS = [
  { value: 1000, label: "1.000 dòng / lô (nhẹ)" },
  { value: 2500, label: "2.500 dòng / lô" },
  { value: 5000, label: "5.000 dòng / lô (khuyên dùng)" },
  { value: 10000, label: "10.000 dòng / lô (nhanh)" },
];

const formatNumber = (num) => Number(num || 0).toLocaleString("vi-VN");

const RetentionSettingsModal = ({ open, onClose, onCleaned }) => {
  const [loading, setLoading] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [policy, setPolicy] = useState(DEFAULT_POLICY);
  const [status, setStatus] = useState(null);
  const initialLoadedRef = useRef(false);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await userHistoryApi.getRetentionStatus();
      const data = res?.data;
      if (data) {
        setStatus(data);
        setPolicy({ ...DEFAULT_POLICY, ...(data.policy || {}) });
      }
      initialLoadedRef.current = true;
    } catch {
      message.error("Không thể tải cấu hình tự động dọn rác.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      initialLoadedRef.current = false;
      loadStatus();
    }
  }, [open, loadStatus]);

  // Debounced live preview whenever draft retention settings change
  useEffect(() => {
    if (!open || !initialLoadedRef.current) return;
    const timer = setTimeout(async () => {
      setPreviewing(true);
      try {
        const res = await userHistoryApi.previewRetentionPolicy(policy);
        if (res?.data) {
          setStatus(res.data);
        }
      } catch {
        // Silently skip transient preview errors while typing
      } finally {
        setPreviewing(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [
    open,
    policy.retentionValue,
    policy.retentionUnit,
    policy.scope,
    policy.enabled,
    policy.cleanupIntervalMinutes,
    policy.batchSize,
  ]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await userHistoryApi.updateRetentionPolicy(policy);
      if (res?.data) {
        setStatus(res.data);
        setPolicy({ ...DEFAULT_POLICY, ...(res.data.policy || {}) });
      }
      message.success("Đã lưu cấu hình tự động dọn rác định kỳ.");
    } catch {
      message.error("Không thể lưu cấu hình tự động dọn rác.");
    } finally {
      setSaving(false);
    }
  };

  const handleCleanupNow = async () => {
    setCleaning(true);
    try {
      const res = await userHistoryApi.runRetentionCleanupNow(policy);
      const data = res?.data;
      if (data?.skippedBecauseRunning) {
        message.warning("Hệ thống đang chạy một lượt dọn rác khác, vui lòng chờ.");
      } else {
        const deleted = Number(data?.deletedCount || 0);
        if (deleted > 0) {
          message.success(
            `Đã dọn sạch ${formatNumber(deleted)} bản ghi trong ${data.durationMs || 0} ms.`
          );
        } else {
          message.info("Không có bản ghi nào đủ điều kiện xóa ở thời điểm hiện tại.");
        }
        await loadStatus();
        if (typeof onCleaned === "function") {
          onCleaned();
        }
      }
    } catch {
      message.error("Không thể thực hiện dọn rác ngay lúc này.");
    } finally {
      setCleaning(false);
    }
  };

  const maxRetention = policy.retentionUnit === "HOURS" ? 720 : 3650;
  const eligibleCount = Number(status?.eligibleCount || 0);
  const totalCount = Number(status?.totalCount || 0);

  return (
    <Modal
      open={open}
      onCancel={onClose}
      width={680}
      destroyOnClose={false}
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-md bg-[#111827] text-white flex items-center justify-center shrink-0">
            <Trash2 size={16} />
          </div>
          <div>
            <div className="text-[15px] font-semibold text-ink leading-tight">
              Tự động dọn rác nhật ký hoạt động
            </div>
            <div className="text-[11.5px] font-normal text-ink-muted">
              Cơ chế xóa theo lô (batched) chống khóa bảng, tùy chỉnh linh hoạt theo giờ hoặc ngày
            </div>
          </div>
        </div>
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <Popconfirm
            title="Xác nhận dọn rác ngay?"
            description={
              <div className="max-w-[260px] text-xs">
                Hệ thống sẽ xóa khoảng{" "}
                <strong>{formatNumber(eligibleCount)}</strong> bản ghi cũ hơn{" "}
                <strong>
                  {policy.retentionValue}{" "}
                  {policy.retentionUnit === "HOURS" ? "giờ" : "ngày"}
                </strong>{" "}
                theo cấu hình đang chọn.
              </div>
            }
            okText="Xóa ngay"
            cancelText="Hủy"
            okButtonProps={{ danger: true, loading: cleaning }}
            onConfirm={handleCleanupNow}
            disabled={cleaning || loading || eligibleCount === 0}
          >
            <Button
              danger
              icon={<Play size={14} />}
              loading={cleaning}
              disabled={loading || eligibleCount === 0}
            >
              Dọn ngay ({formatNumber(eligibleCount)})
            </Button>
          </Popconfirm>

          <div className="flex items-center gap-2">
            <Button onClick={onClose}>Đóng</Button>
            <Button
              type="primary"
              icon={<Save size={14} />}
              loading={saving}
              disabled={loading}
              onClick={handleSave}
            >
              Lưu cấu hình
            </Button>
          </div>
        </div>
      }
    >
      <Spin spinning={loading}>
        <div className="flex flex-col gap-4 pt-2">
          {/* 3 Compact KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="p-3 rounded-md border border-line bg-[var(--ss-surface-muted)]">
              <div className="flex items-center gap-1.5 text-[11px] text-ink-muted mb-1">
                <Database size={12} />
                <span>Tổng bản ghi hiện có</span>
              </div>
              <div className="text-lg font-semibold font-mono text-ink">
                {formatNumber(totalCount)}
              </div>
            </div>

            <div className="p-3 rounded-md border border-line bg-[var(--ss-surface-muted)]">
              <div className="flex items-center gap-1.5 text-[11px] text-ink-muted mb-1">
                <Trash2 size={12} />
                <span>Đủ điều kiện xóa</span>
                {previewing && <Spin size="small" className="ml-auto scale-75" />}
              </div>
              <div
                className={`text-lg font-semibold font-mono ${
                  eligibleCount > 0 ? "text-[#b83b23]" : "text-ink"
                }`}
              >
                {formatNumber(eligibleCount)}
              </div>
            </div>

            <div className="p-3 rounded-md border border-line bg-[var(--ss-surface-muted)]">
              <div className="flex items-center gap-1.5 text-[11px] text-ink-muted mb-1">
                <Clock size={12} />
                <span>Lần dọn gần nhất</span>
              </div>
              {status?.lastRunAt ? (
                <div className="flex flex-col">
                  <span className="text-xs font-semibold font-mono text-ink">
                    {dayjs(status.lastRunAt).format("HH:mm DD/MM/YYYY")}
                  </span>
                  <span className="text-[11px] text-ink-muted">
                    Đã xóa {formatNumber(status.lastDeletedCount)} ·{" "}
                    {status.lastDurationMs || 0}ms
                  </span>
                </div>
              ) : (
                <span className="text-xs text-ink-muted">Chưa chạy lần nào</span>
              )}
            </div>
          </div>

          {/* Master toggle */}
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-md border border-line">
            <div>
              <div className="text-xs font-semibold text-ink">
                Bật tự động dọn rác định kỳ
              </div>
              <div className="text-[11px] text-ink-muted">
                Backend tự chạy ngầm theo chu kỳ đã chọn, không làm chậm trang quản trị.
              </div>
            </div>
            <Switch
              checked={policy.enabled}
              onChange={(checked) =>
                setPolicy((prev) => ({ ...prev, enabled: checked }))
              }
            />
          </div>

          {/* Quick presets */}
          <div>
            <div className="text-xs font-medium text-ink mb-2">
              Mốc thời gian lưu trữ nhanh
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PRESETS.map((preset) => {
                const isActive =
                  policy.retentionValue === preset.value &&
                  policy.retentionUnit === preset.unit;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      setPolicy((prev) => ({
                        ...prev,
                        retentionValue: preset.value,
                        retentionUnit: preset.unit,
                      }))
                    }
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      isActive
                        ? "bg-[#111827] text-white border-[#111827]"
                        : "bg-white text-ink border-line hover:border-[#111827]"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Retention Value & Unit */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Tùy chỉnh thời gian giữ lại
              </label>
              <div className="flex items-center gap-2">
                <InputNumber
                  min={1}
                  max={maxRetention}
                  value={policy.retentionValue}
                  onChange={(val) =>
                    setPolicy((prev) => ({
                      ...prev,
                      retentionValue: Number(val) || 1,
                    }))
                  }
                  className="flex-1"
                />
                <Select
                  value={policy.retentionUnit}
                  onChange={(unit) =>
                    setPolicy((prev) => ({
                      ...prev,
                      retentionUnit: unit,
                      retentionValue:
                        unit === "HOURS"
                          ? Math.min(prev.retentionValue, 720)
                          : prev.retentionValue,
                    }))
                  }
                  className="min-w-[96px] sm:w-[110px]"
                  style={{ width: 96 }}
                  options={[
                    { value: "DAYS", label: "Ngày" },
                    { value: "HOURS", label: "Giờ" },
                  ]}
                />
              </div>
              {status?.cutoffTime && (
                <div className="text-[11px] text-ink-muted mt-1">
                  Xóa bản ghi trước:{" "}
                  <span className="font-mono text-ink">
                    {dayjs(status.cutoffTime).format("HH:mm:ss DD/MM/YYYY")}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Chu kỳ tự động quét
              </label>
              <Select
                className="w-full"
                value={policy.cleanupIntervalMinutes}
                options={INTERVAL_OPTIONS}
                onChange={(val) =>
                  setPolicy((prev) => ({ ...prev, cleanupIntervalMinutes: val }))
                }
              />
            </div>
          </div>

          {/* Scope & Batch size */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Phạm vi dữ liệu được xóa
              </label>
              <Select
                className="w-full"
                value={policy.scope}
                options={SCOPE_OPTIONS}
                onChange={(val) => setPolicy((prev) => ({ ...prev, scope: val }))}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Kích thước mỗi lô xóa
              </label>
              <Select
                className="w-full"
                value={policy.batchSize}
                options={BATCH_OPTIONS}
                onChange={(val) => setPolicy((prev) => ({ ...prev, batchSize: val }))}
              />
            </div>
          </div>

          {/* Footer info banner */}
          <div className="px-3 py-2.5 rounded-md bg-[var(--ss-surface-muted)] border border-line flex items-start gap-2 text-[11.5px] text-ink-secondary">
            <ShieldCheck size={14} className="shrink-0 mt-0.5 text-ink-muted" />
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>
                Cấu hình lưu trực tiếp trên server (không cần đổi cấu trúc database).
              </span>
              {status?.lastRunTrigger && (
                <Tag color="default" className="!m-0 !text-[10.5px]">
                  Lần gần nhất: {status.lastRunTrigger === "MANUAL" ? "Thủ công" : "Tự động"}
                </Tag>
              )}
            </div>
          </div>
        </div>
      </Spin>
    </Modal>
  );
};

export default RetentionSettingsModal;
