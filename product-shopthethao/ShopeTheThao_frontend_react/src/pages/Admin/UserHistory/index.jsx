import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Table, Space, Tag, DatePicker, Select, Tabs, Button as AntButton, Tooltip } from "components/ui/shadcn";
import dayjs from "dayjs";
import { Clock as ClockCircleOutlined, RotateCw as ReloadOutlined, Check as CheckOutlined } from "lucide-react";
import {
  ShieldAlert,
  ShieldCheck,
  Activity,
  LogIn,
  BellRing,
  Eye,
  Monitor,
  Smartphone,
  Globe,
  Trash2,
} from "lucide-react";
import "./user_historis.scss";
import { userHistoryApi } from "api/Admin";
import { useAuth } from "hooks/useAuth";
import { getHighestRole, getStoredRoles, isStrictAdmin } from "utils/roleManager";
import { toast as message } from "components/ui/Toast";
import { Avatar, resolveProductImage } from "components/ui";
import { matchesVietnamese } from "utils/vietnameseSearch";
import UserHistoryDetailModal from "./UserHistoryDetailModal";
import RetentionSettingsModal from "./RetentionSettingsModal";
import {
  AdminMobileList,
  AdminPageToolbar,
  AdminPaginationBar,
} from "components/Admin";
import AdminStatStrip from "components/Admin/common/AdminStatStrip";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import useClientPagination from "hooks/useClientPagination";
import {
  ACTION_META,
  AUTH_ACTION_KEYS,
  OPERATION_FILTER_OPTIONS,
  getActionMeta,
  isAuthActionType,
} from "./actionMeta";
import {
  buildReadableActivitySummary,
  canViewerSeeHistoryRecord,
  formatIpDisplay,
  formatRelativeTimeVi,
  getRoleBadgeMeta,
  getVisibleRoleFilterOptions,
  normalizeRoleCode,
  parseDeviceInfoDetailed,
} from "utils/activityLogHelpers";

const { RangePicker } = DatePicker;

const UserHistory = () => {
  const isMobile = useIsMobileViewport(768);
  const { user } = useAuth();
  const effectiveRoles = useMemo(
    () => (Array.isArray(user?.roles) && user.roles.length > 0 ? user.roles : getStoredRoles()),
    [user?.roles]
  );
  const viewerUserId = user?.id || null;
  const isAdmin = useMemo(() => isStrictAdmin(effectiveRoles), [effectiveRoles]);
  const highestRole = useMemo(() => getHighestRole(effectiveRoles), [effectiveRoles]);

  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [histories, setHistories] = useState([]);
  const [activeTab, setActiveTab] = useState(isAdmin ? "all" : "auth");
  const [searchText, setSearchText] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [opFilter, setOpFilter] = useState("ALL");
  const [pageFilter, setPageFilter] = useState("ALL");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [readFilter, setReadFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("NEWEST");
  const [dateRange, setDateRange] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [retentionOpen, setRetentionOpen] = useState(false);

  useEffect(() => {
    if (!isAdmin && activeTab !== "auth") {
      setActiveTab("auth");
    }
  }, [isAdmin, activeTab]);

  const fetchHistories = useCallback(async () => {
    setLoading(true);
    try {
      let rawList = [];
      if (isAdmin) {
        const response = await userHistoryApi.getAll();
        rawList = Array.isArray(response?.data) ? response.data : [];
      } else {
        const response = await userHistoryApi.getAllauthactivities();
        rawList = Array.isArray(response?.data?.content)
          ? response.data.content
          : Array.isArray(response?.data)
          ? response.data
          : [];
      }
      const visibleList = rawList.filter((item) =>
        canViewerSeeHistoryRecord(item, effectiveRoles, viewerUserId)
      );
      setHistories(visibleList);
    } catch {
      message.error(
        isAdmin
          ? "Không thể tải nhật ký hoạt động người dùng."
          : "Không thể tải lịch sử đăng nhập."
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin, effectiveRoles, viewerUserId]);

  useEffect(() => {
    fetchHistories();
  }, [fetchHistories]);

  const handleRowClick = (record) => {
    setSelectedRecord(record);
    setIsModalVisible(true);
  };

  const handleModalClose = async () => {
    if (selectedRecord?.readStatus === 0) {
      try {
        await userHistoryApi.markAsRead(selectedRecord.idHistory);
        setHistories((prev) =>
          prev.map((item) =>
            item.idHistory === selectedRecord.idHistory
              ? { ...item, readStatus: 1 }
              : item
          )
        );
        window.dispatchEvent(
          new CustomEvent("notificationRead", {
            detail: { idHistory: selectedRecord.idHistory },
          })
        );
      } catch {
        message.error("Không thể cập nhật trạng thái đã xem.");
      }
    }
    setIsModalVisible(false);
    setSelectedRecord(null);
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      if (!isAdmin || activeTab === "auth") {
        await userHistoryApi.markAllAuthAsRead();
        setHistories((prev) =>
          prev.map((item) =>
            isAuthActionType(item.actionType) ? { ...item, readStatus: 1 } : item
          )
        );
      } else if (activeTab === "system") {
        await userHistoryApi.markAllAdminAsRead();
        setHistories((prev) =>
          prev.map((item) =>
            !isAuthActionType(item.actionType) ? { ...item, readStatus: 1 } : item
          )
        );
      } else {
        await Promise.all([
          userHistoryApi.markAllAuthAsRead(),
          userHistoryApi.markAllAdminAsRead(),
        ]);
        setHistories((prev) => prev.map((item) => ({ ...item, readStatus: 1 })));
      }
      message.success("Đã đánh dấu tất cả bản ghi là đã xem.");
    } catch {
      message.error("Không thể đánh dấu tất cả đã xem.");
    } finally {
      setMarkingAll(false);
    }
  };

  // Metrics summary
  const summaryStats = useMemo(() => {
    const total = histories.length;
    const authCount = histories.filter((h) => isAuthActionType(h.actionType)).length;
    const systemCount = total - authCount;
    const unreadCount = histories.filter((h) => h.readStatus === 0).length;
    const successCount = histories.filter((h) => h.status === 1).length;
    const failedCount = histories.filter((h) => h.status !== 1).length;
    return { total, authCount, systemCount, unreadCount, successCount, failedCount };
  }, [histories]);

  const roleFilterOptions = useMemo(
    () => getVisibleRoleFilterOptions(effectiveRoles),
    [effectiveRoles]
  );

  // Action dropdown options scoped by role & active tab
  const actionOptions = useMemo(() => {
    const entries = Object.entries(ACTION_META).filter(([key, meta]) => {
      if (!isAdmin || activeTab === "auth") {
        return AUTH_ACTION_KEYS.includes(key);
      }
      if (activeTab === "system") {
        return meta.group === "system";
      }
      return true;
    });
    return [
      { value: "ALL", label: "Tất cả hành động" },
      ...entries.map(([key, meta]) => ({
        value: key,
        label: meta.label,
      })),
    ];
  }, [isAdmin, activeTab]);

  // Page/Module options derived from visible histories
  const pageFilterOptions = useMemo(() => {
    const pages = new Set();
    histories.forEach((h) => {
      const p = buildReadableActivitySummary(h).pageLabel;
      if (p) pages.add(p);
    });
    return [
      { value: "ALL", label: "Mọi trang / phân hệ" },
      ...Array.from(pages)
        .sort((a, b) => a.localeCompare(b, "vi"))
        .map((p) => ({ value: p, label: p })),
    ];
  }, [histories]);

  const activeFilterCount =
    (roleFilter !== "ALL" ? 1 : 0) +
    (opFilter !== "ALL" ? 1 : 0) +
    (pageFilter !== "ALL" ? 1 : 0) +
    (actionFilter !== "ALL" ? 1 : 0) +
    (statusFilter !== "ALL" ? 1 : 0) +
    (readFilter !== "ALL" ? 1 : 0) +
    (dateRange && dateRange[0] && dateRange[1] ? 1 : 0) +
    (sortBy !== "NEWEST" ? 1 : 0);

  // Filtered & sorted list
  const filteredHistories = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    const list = histories.filter((item) => {
      const isAuth = isAuthActionType(item.actionType);
      if (!isAdmin && !isAuth) return false;
      if (isAdmin && activeTab === "auth" && !isAuth) return false;
      if (isAdmin && activeTab === "system" && isAuth) return false;

      if (roleFilter !== "ALL") {
        const recordRoleCode = normalizeRoleCode(item.highestRole || item.userRole);
        if (recordRoleCode !== roleFilter) return false;
      }

      const summary =
        opFilter !== "ALL" || pageFilter !== "ALL" || query
          ? buildReadableActivitySummary(item)
          : null;

      if (opFilter !== "ALL" && summary?.opType !== opFilter) {
        return false;
      }
      if (pageFilter !== "ALL" && summary?.pageLabel !== pageFilter) {
        return false;
      }

      if (actionFilter !== "ALL" && item.actionType !== actionFilter) {
        return false;
      }

      if (statusFilter === "1" && item.status !== 1) return false;
      if (statusFilter === "0" && item.status === 1) return false;

      if (readFilter === "UNREAD" && item.readStatus !== 0) return false;
      if (readFilter === "READ" && item.readStatus === 0) return false;

      if (query) {
        const meta = getActionMeta(item.actionType);
        const roleMeta = getRoleBadgeMeta(item);
        const hit = matchesVietnamese(
          searchText,
          item.username,
          item.userId,
          item.userEmail,
          item.userRole,
          roleMeta.label,
          roleMeta.fullLabel,
          item.actionType,
          meta.label,
          summary?.opMeta?.label,
          summary?.pageLabel,
          summary?.targetLabel,
          summary?.diffPreview,
          item.note,
          item.deviceInfo,
          item.ipAddress
        );
        if (!hit) return false;
      }

      if (dateRange && dateRange[0] && dateRange[1]) {
        if (!item.historyDateTime) return false;
        const ts = dayjs(item.historyDateTime).valueOf();
        const startMs = dateRange[0].startOf("day").valueOf();
        const endMs = dateRange[1].endOf("day").valueOf();
        if (ts < startMs || ts > endMs) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "USER_ASC") {
        return String(a.username || a.userId || "").localeCompare(
          String(b.username || b.userId || ""),
          "vi"
        );
      }
      const aTime = dayjs(a.historyDateTime || 0).valueOf();
      const bTime = dayjs(b.historyDateTime || 0).valueOf();
      return sortBy === "OLDEST" ? aTime - bTime : bTime - aTime;
    });
  }, [
    histories,
    isAdmin,
    activeTab,
    roleFilter,
    opFilter,
    pageFilter,
    actionFilter,
    statusFilter,
    readFilter,
    sortBy,
    searchText,
    dateRange,
  ]);

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    handlePageSizeChange,
    totalItems: filteredTotalItems,
    totalPages,
    paginatedData: paginatedHistories,
  } = useClientPagination(filteredHistories, 10);

  const columns = [
    {
      title: "ID",
      dataIndex: "idHistory",
      key: "idHistory",
      width: 72,
      render: (id) => (
        <span className="font-mono text-xs text-ink-secondary">#{id}</span>
      ),
    },
    {
      title: "Tài khoản & Vai trò",
      dataIndex: "username",
      key: "username",
      width: 245,
      render: (text, record) => {
        const roleMeta = getRoleBadgeMeta(record);
        const avatarSrc = record.userAvatar
          ? resolveProductImage(record.userAvatar)
          : null;
        return (
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar
              src={avatarSrc}
              name={text || record.userId || "U"}
              size="sm"
              className="shrink-0 border border-line"
            />
            <div className="min-w-0 flex flex-col gap-0.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-semibold text-xs text-ink truncate">
                  {text || record.userId || "—"}
                </span>
                <Tag
                  color={roleMeta.tagColor}
                  style={{ margin: 0, fontSize: 10, lineHeight: "16px", padding: "0 5px" }}
                >
                  {roleMeta.label}
                </Tag>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-ink-muted truncate">
                <span className="font-mono">{record.userId}</span>
                {record.userEmail && (
                  <>
                    <span>·</span>
                    <span className="truncate">{record.userEmail}</span>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      title: "Thao tác & Trang",
      dataIndex: "actionType",
      key: "actionType",
      width: 215,
      render: (text, record) => {
        const meta = getActionMeta(text);
        const summary = buildReadableActivitySummary(record);
        return (
          <div className="flex flex-col gap-1 items-start">
            <div className="flex items-center gap-1 flex-wrap">
              <span className={`inline-flex items-center border px-1.5 py-0.5 text-[10.5px] font-semibold ${summary.opMeta.badgeClass}`}>
                {summary.opMeta.label}
              </span>
              <Tag color={meta.color} style={{ fontWeight: 600, margin: 0, fontSize: 11 }}>
                {meta.label}
              </Tag>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-ink-secondary">
              <span className="px-1.5 py-0.5 bg-zinc-100 border border-zinc-200 text-zinc-800 font-medium text-[10.5px]">
                {summary.pageLabel}
              </span>
              {summary.method && (
                <span className="text-[11px] text-ink-muted">{summary.method}</span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      title: "Chi tiết & Thuộc tính thay đổi",
      dataIndex: "note",
      key: "note",
      width: 340,
      render: (_, record) => {
        const summary = buildReadableActivitySummary(record);
        return (
          <div className="flex flex-col gap-1 min-w-0">
            <span className="text-xs font-semibold text-ink line-clamp-1">
              {summary.headline}
            </span>
            {summary.diffPreview ? (
              <span className="inline-flex items-center px-1.5 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium truncate">
                {summary.diffPreview}
              </span>
            ) : (
              <span className="text-[11px] text-ink-secondary line-clamp-1">
                {summary.detailLine}
              </span>
            )}
          </div>
        );
      },
    },
    {
      title: "Thiết bị & Mạng",
      dataIndex: "deviceInfo",
      key: "deviceInfo",
      width: 185,
      render: (text, record) => {
        const device = parseDeviceInfoDetailed(text);
        const DeviceIcon = device.deviceType === "mobile" ? Smartphone : Monitor;
        return (
          <Tooltip title={text || "Không có User-Agent"}>
            <div className="flex flex-col gap-0.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                <DeviceIcon size={12} className="text-ink-muted shrink-0" />
                <span className="truncate">{device.label}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-ink-muted">
                <Globe size={11} className="shrink-0" />
                <span>{formatIpDisplay(record.ipAddress)}</span>
              </span>
            </div>
          </Tooltip>
        );
      },
    },
    {
      title: "Thời gian",
      dataIndex: "historyDateTime",
      key: "historyDateTime",
      width: 165,
      render: (text) => (
        <div className="flex flex-col gap-0.5">
          <Space size={5}>
            <ClockCircleOutlined className="text-ink-muted text-[11px]" />
            <span className="font-mono text-xs text-ink">
              {text ? dayjs(text).format("HH:mm:ss DD/MM/YYYY") : "—"}
            </span>
          </Space>
          {text && (
            <span className="text-[11px] text-ink-muted pl-4">
              {formatRelativeTimeVi(text)}
            </span>
          )}
        </div>
      ),
    },
    {
      title: "Kết quả",
      dataIndex: "status",
      key: "status",
      width: 105,
      render: (status) => (
        <Tag color={status === 1 ? "success" : "error"}>
          {status === 1 ? "Thành công" : "Thất bại"}
        </Tag>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "readStatus",
      key: "readStatus",
      width: 100,
      render: (status) => (
        <Tag color={status === 1 ? "default" : "gold"}>
          {status === 1 ? "Đã xem" : "Chưa xem"}
        </Tag>
      ),
    },
    {
      title: "Xem",
      key: "actions",
      width: 64,
      align: "center",
      fixed: "right",
      render: (_, record) => (
        <button
          type="button"
          title="Xem chi tiết nhật ký"
          aria-label={`Xem chi tiết bản ghi #${record.idHistory}`}
          className={`ss-action-btn ${
            record.readStatus === 0 ? "ss-action-btn--accent" : ""
          }`}
          onClick={(e) => {
            e.stopPropagation();
            handleRowClick(record);
          }}
        >
          <Eye size={15} strokeWidth={2} aria-hidden="true" />
        </button>
      ),
    },
  ];

  const kpiItems = isAdmin
    ? [
        { label: "Tổng bản ghi", value: summaryStats.total, Icon: Activity },
        { label: "Thao tác hệ thống", value: summaryStats.systemCount, Icon: ShieldCheck },
        { label: "Lịch sử đăng nhập", value: summaryStats.authCount, Icon: LogIn },
        { label: "Chưa xem", value: summaryStats.unreadCount, Icon: BellRing },
      ]
    : [
        { label: "Tổng lượt đăng nhập", value: summaryStats.total, Icon: LogIn },
        { label: "Thành công", value: summaryStats.successCount, Icon: ShieldCheck },
        { label: "Thất bại", value: summaryStats.failedCount, Icon: ShieldAlert },
        { label: "Chưa xem", value: summaryStats.unreadCount, Icon: BellRing },
      ];

  const roleScopeMessage =
    highestRole === "MANAGER" ? (
      <>
        Phạm vi phân quyền (<strong>Quản lý vận hành · MANAGER</strong>): Bạn chỉ xem được{" "}
        <strong>Lịch sử đăng nhập / đăng xuất</strong> của tài khoản cá nhân,{" "}
        <strong>Nhân viên</strong> và <strong>Khách hàng</strong>. Toàn bộ lịch sử của{" "}
        <strong>Quản trị viên (ADMIN)</strong> và nhật ký thao tác hệ thống đều được ẩn để bảo mật.
      </>
    ) : (
      <>
        Phạm vi phân quyền (<strong>Nhân viên cửa hàng · STAFF</strong>): Bạn chỉ xem được{" "}
        <strong>Lịch sử đăng nhập / đăng xuất</strong> của chính bạn và{" "}
        <strong>Khách hàng</strong>. Lịch sử của{" "}
        <strong>Quản trị viên, Quản lý vận hành, nhân viên khác</strong> và mọi thao tác hệ thống đều được ẩn.
      </>
    );

  return (
    <div className="user-history-page">
      <div className="content-wrapper flex flex-col gap-5">
        {/* Page Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="page-title !mb-1">
              {isAdmin ? "Nhật ký hoạt động hệ thống" : "Lịch sử đăng nhập"}
            </h2>
            <p className="text-xs text-ink-muted m-0">
              {isAdmin
                ? "Theo dõi toàn bộ thao tác quản trị, thay đổi dữ liệu và lịch sử đăng nhập của tất cả vai trò theo thời gian thực."
                : highestRole === "MANAGER"
                ? "Theo dõi lịch sử đăng nhập, đăng xuất và phương thức xác thực của quản lý cá nhân, nhân viên và khách hàng."
                : "Theo dõi phiên đăng nhập của tài khoản cá nhân và khách hàng trên hệ thống."}
            </p>
          </div>
          <Space wrap>
            {isAdmin && (
              <AntButton
                icon={<Trash2 size={14} />}
                onClick={() => setRetentionOpen(true)}
                className="!inline-flex !items-center !gap-1.5"
              >
                Tự động dọn rác
              </AntButton>
            )}
            <AntButton
              icon={<ReloadOutlined />}
              onClick={fetchHistories}
              loading={loading}
            >
              Làm mới
            </AntButton>
            <AntButton
              type="primary"
              icon={<CheckOutlined />}
              onClick={handleMarkAllRead}
              loading={markingAll}
              disabled={summaryStats.unreadCount === 0}
            >
              Đánh dấu tất cả đã xem
            </AntButton>
          </Space>
        </div>

        {/* Non-Admin Role Hierarchy Scope Banner */}
        {!isAdmin && (
          <div className="px-4 py-3 rounded-md bg-[var(--ss-warning-bg)] border border-[var(--ss-warning-border)] flex items-start gap-2.5 text-xs text-ink">
            <ShieldAlert
              className="w-4 h-4 text-[var(--ss-warning)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{roleScopeMessage}</span>
          </div>
        )}

        {/* KPI Summary Strip */}
        <AdminStatStrip
          loading={loading && kpiItems.every((k) => !k.value)}
          className="!mb-0"
          items={kpiItems.map(({ label, value, Icon }, idx) => ({
            key: label,
            label,
            value,
            icon: Icon,
            tone: idx === 0 ? "neutral" : idx === 1 ? "amber" : idx === 2 ? "blue" : "green",
          }))}
        />

        {/* Role-gated Tabs (Admin gets All / System / Auth; Non-Admin only sees Login History) */}
        {isAdmin && (
          <Tabs
            activeKey={activeTab}
            onChange={(key) => {
              setActiveTab(key);
              setActionFilter("ALL");
              setCurrentPage(1);
            }}
            items={[
              { key: "all", label: `Tất cả hoạt động (${summaryStats.total})` },
              { key: "system", label: `Thao tác hệ thống (${summaryStats.systemCount})` },
              { key: "auth", label: `Lịch sử đăng nhập (${summaryStats.authCount})` },
            ]}
          />
        )}

        {/* Unified Toolbar (all filters collapse into mobile drawer automatically!) */}
        <AdminPageToolbar
          className="!mb-0"
          searchValue={searchText}
          onSearchChange={(val) => {
            setSearchText(val);
            setCurrentPage(1);
          }}
          searchPlaceholder="Tìm tên, email, ID, IP, nội dung..."
          extra={
            <>
              <Select
                className="w-full sm:w-[155px] !h-[40px]"
                value={roleFilter}
                options={roleFilterOptions}
                onChange={(val) => {
                  setRoleFilter(val);
                  setCurrentPage(1);
                }}
              />
              {isAdmin && (
                <Select
                  className="w-full sm:w-[150px] !h-[40px]"
                  value={opFilter}
                  options={OPERATION_FILTER_OPTIONS}
                  onChange={(val) => {
                    setOpFilter(val);
                    setCurrentPage(1);
                  }}
                />
              )}
              {isAdmin && (
                <Select
                  className="w-full sm:w-[175px] !h-[40px]"
                  value={pageFilter}
                  options={pageFilterOptions}
                  onChange={(val) => {
                    setPageFilter(val);
                    setCurrentPage(1);
                  }}
                  showSearch
                  optionFilterProp="label"
                />
              )}
              <Select
                className="w-full sm:w-[180px] !h-[40px]"
                value={actionFilter}
                options={actionOptions}
                onChange={(val) => {
                  setActionFilter(val);
                  setCurrentPage(1);
                }}
                showSearch
                optionFilterProp="label"
              />
              <Select
                className="w-full sm:w-[155px] !h-[40px]"
                value={statusFilter}
                onChange={(val) => {
                  setStatusFilter(val);
                  setCurrentPage(1);
                }}
                options={[
                  { value: "ALL", label: "Mọi kết quả" },
                  { value: "1", label: "Thành công" },
                  { value: "0", label: "Thất bại" },
                ]}
              />
              <Select
                className="w-full sm:w-[155px] !h-[40px]"
                value={readFilter}
                aria-label="Lọc trạng thái xem"
                onChange={(val) => {
                  setReadFilter(val);
                  setCurrentPage(1);
                }}
                options={[
                  { value: "ALL", label: "Đọc & chưa đọc" },
                  { value: "UNREAD", label: "Chưa xem" },
                  { value: "READ", label: "Đã xem" },
                ]}
              />
              <RangePicker
                className="w-full sm:w-[240px] !h-[40px]"
                value={dateRange}
                format="DD/MM/YYYY"
                placeholder={["Từ ngày", "Đến ngày"]}
                onChange={(dates) => {
                  setDateRange(dates);
                  setCurrentPage(1);
                }}
              />
            </>
          }
          sortValue={sortBy}
          onSortChange={(val) => {
            setSortBy(val);
            setCurrentPage(1);
          }}
          sortOptions={[
            { value: "NEWEST", label: "Mới nhất" },
            { value: "OLDEST", label: "Cũ nhất" },
            { value: "USER_ASC", label: "Tài khoản A → Z" },
          ]}
          activeFilterCount={activeFilterCount}
          onResetFilters={() => {
            setSearchText("");
            setRoleFilter("ALL");
            setOpFilter("ALL");
            setPageFilter("ALL");
            setActionFilter("ALL");
            setStatusFilter("ALL");
            setReadFilter("ALL");
            setDateRange(null);
            setSortBy("NEWEST");
            setCurrentPage(1);
          }}
          resultText={
            activeFilterCount > 0 || searchText.trim()
              ? `Tìm thấy ${filteredHistories.length} / ${histories.length} bản ghi nhật ký phù hợp`
              : null
          }
          onRefresh={fetchHistories}
          refreshLoading={loading}
        />

        {isMobile ? (
          <AdminMobileList
            items={paginatedHistories}
            loading={loading}
            emptyText="Không có bản ghi nhật ký phù hợp."
            hint="Chạm vào bản ghi để xem đầy đủ chi tiết & thiết bị."
            getKey={(record) => record.idHistory}
            onItemClick={handleRowClick}
            renderLeading={(record) => {
              const avatarSrc = record.userAvatar
                ? resolveProductImage(record.userAvatar)
                : null;
              return (
                <div className="relative shrink-0">
                  <Avatar
                    src={avatarSrc}
                    name={record.username || record.userId || "U"}
                    size="sm"
                    className="border border-line"
                  />
                  {record.readStatus === 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#b83b23] ring-2 ring-white" />
                  )}
                </div>
              );
            }}
            renderTitle={(record) => buildReadableActivitySummary(record).headline}
            renderSubtitle={(record) =>
              `${record.username || record.userId || "—"} · ${
                record.historyDateTime
                  ? formatRelativeTimeVi(record.historyDateTime)
                  : "—"
              }`
            }
            renderMeta={(record) => {
              const meta = getActionMeta(record.actionType);
              const summary = buildReadableActivitySummary(record);
              return (
                <>
                  <Tag color={summary.opMeta.tagColor} className="!m-0 !text-[10.5px]">
                    {summary.opMeta.shortLabel}
                  </Tag>
                  <Tag color="default" className="!m-0 !text-[10.5px]">
                    {summary.pageLabel}
                  </Tag>
                  <Tag color={meta.color} className="!m-0 !text-[10.5px]">
                    {meta.label}
                  </Tag>
                  <Tag
                    color={record.status === 1 ? "success" : "error"}
                    className="!m-0 !text-[10.5px]"
                  >
                    {record.status === 1 ? "Thành công" : "Thất bại"}
                  </Tag>
                </>
              );
            }}
          />
        ) : (
          <div className="table-container">
            <Table
              columns={columns}
              dataSource={paginatedHistories}
              loading={loading}
              rowKey="idHistory"
              onRow={(record) => ({
                onClick: () => handleRowClick(record),
                className: record.readStatus === 0 ? "unread-row" : "",
              })}
              scroll={{ x: 1440 }}
              pagination={false}
            />
          </div>
        )}

        <AdminPaginationBar
          totalPages={totalPages}
          totalItems={filteredTotalItems}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          pageSize={pageSize}
          handlePageSizeChange={handlePageSizeChange}
          itemLabel="bản ghi nhật ký"
        />
      </div>

      <UserHistoryDetailModal
        visible={isModalVisible}
        record={selectedRecord}
        onClose={handleModalClose}
      />

      {isAdmin && (
        <RetentionSettingsModal
          open={retentionOpen}
          onClose={() => setRetentionOpen(false)}
          onCleaned={fetchHistories}
        />
      )}
    </div>
  );
};

export default UserHistory;
