import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Table,
  Space,
  Tag,
  Input,
  DatePicker,
  Select,
  Tabs,
  Button as AntButton,
} from "antd";
import dayjs from "dayjs";
import {
  SearchOutlined,
  ClockCircleOutlined,
  EyeOutlined,
  ReloadOutlined,
  CheckOutlined,
} from "@ant-design/icons";
import { ShieldAlert, ShieldCheck, Activity, LogIn, BellRing, Eye } from "lucide-react";
import "./user_historis.scss";
import { userHistoryApi } from "api/Admin";
import { useAuth } from "hooks/useAuth";
import { getHighestRole, getStoredRoles, isStrictAdmin } from "utils/roleManager";
import { toast as message } from "components/ui/Toast";
import { matchesVietnamese } from "utils/vietnameseSearch";
import UserHistoryDetailModal from "./UserHistoryDetailModal";
import PaginationComponent from "components/User/PaginationComponent";
import {
  ACTION_META,
  AUTH_ACTION_KEYS,
  getActionMeta,
  isAuthActionType,
} from "./actionMeta";

const { RangePicker } = DatePicker;

const UserHistory = () => {
  const { user } = useAuth();
  const effectiveRoles = useMemo(
    () => (Array.isArray(user?.roles) && user.roles.length > 0 ? user.roles : getStoredRoles()),
    [user?.roles]
  );
  const isAdmin = useMemo(() => isStrictAdmin(effectiveRoles), [effectiveRoles]);
  const currentRoleLabel = useMemo(() => getHighestRole(effectiveRoles), [effectiveRoles]);

  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [histories, setHistories] = useState([]);
  const [activeTab, setActiveTab] = useState(isAdmin ? "all" : "auth");
  const [searchText, setSearchText] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dateRange, setDateRange] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    if (!isAdmin && activeTab !== "auth") {
      setActiveTab("auth");
    }
  }, [isAdmin, activeTab]);

  const fetchHistories = useCallback(async () => {
    setLoading(true);
    try {
      if (isAdmin) {
        const response = await userHistoryApi.getAll();
        const list = Array.isArray(response?.data) ? response.data : [];
        setHistories(list);
      } else {
        const response = await userHistoryApi.getAllauthactivities();
        const list = Array.isArray(response?.data?.content)
          ? response.data.content
          : Array.isArray(response?.data)
          ? response.data
          : [];
        setHistories(list);
      }
    } catch (error) {
      message.error(
        isAdmin
          ? "Không thể tải nhật ký hoạt động người dùng."
          : "Không thể tải lịch sử đăng nhập."
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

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

  // Filtered list
  const filteredHistories = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    return histories.filter((item) => {
      const isAuth = isAuthActionType(item.actionType);
      if (!isAdmin && !isAuth) return false;
      if (isAdmin && activeTab === "auth" && !isAuth) return false;
      if (isAdmin && activeTab === "system" && isAuth) return false;

      if (actionFilter !== "ALL" && item.actionType !== actionFilter) {
        return false;
      }

      if (statusFilter === "1" && item.status !== 1) return false;
      if (statusFilter === "0" && item.status === 1) return false;

      if (query) {
        const meta = getActionMeta(item.actionType);
        const hit = matchesVietnamese(
          searchText,
          item.username,
          item.userId,
          item.userRole,
          item.actionType,
          meta.label,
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
  }, [histories, isAdmin, activeTab, actionFilter, statusFilter, searchText, dateRange]);

  const totalPages = Math.max(1, Math.ceil(filteredHistories.length / pageSize));
  const paginatedHistories = useMemo(
    () =>
      filteredHistories.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
      ),
    [filteredHistories, currentPage, pageSize]
  );

  const columns = [
    {
      title: "ID",
      dataIndex: "idHistory",
      key: "idHistory",
      width: 78,
      render: (id) => <span className="font-mono text-xs text-ink-secondary">#{id}</span>,
    },
    {
      title: "Người dùng",
      dataIndex: "username",
      key: "username",
      width: 210,
      render: (text, record) => (
        <Space direction="vertical" size={2}>
          <span className="font-semibold text-ink">{text || "—"}</span>
          <Space size={4} wrap>
            <Tag color="purple" style={{ margin: 0 }}>
              {record.userId}
            </Tag>
            {record.userRole && (
              <Tag color="cyan" style={{ margin: 0 }}>
                {record.userRole}
              </Tag>
            )}
          </Space>
        </Space>
      ),
    },
    {
      title: "Hành động",
      dataIndex: "actionType",
      key: "actionType",
      width: 195,
      render: (text) => {
        const meta = getActionMeta(text);
        return (
          <Tag color={meta.color} style={{ fontWeight: 500 }}>
            {meta.label}
          </Tag>
        );
      },
    },
    {
      title: "Chi tiết thao tác",
      dataIndex: "note",
      key: "note",
      width: 300,
      render: (note) => (
        <span className="line-clamp-2 text-xs text-ink-secondary">
          {note || "—"}
        </span>
      ),
    },
    {
      title: "Thời gian",
      dataIndex: "historyDateTime",
      key: "historyDateTime",
      width: 170,
      render: (text) => (
        <Space size={6}>
          <ClockCircleOutlined className="text-ink-muted" />
          <span className="font-mono text-xs">
            {text ? dayjs(text).format("HH:mm:ss DD/MM/YYYY") : "—"}
          </span>
        </Space>
      ),
    },
    {
      title: "Thiết bị & IP",
      dataIndex: "deviceInfo",
      key: "deviceInfo",
      width: 160,
      render: (text, record) => {
        const browser =
          (text || "").match(/Edg|Chrome|Firefox|Safari|Postman/i)?.[0] || "Trình duyệt";
        return (
          <Space direction="vertical" size={2}>
            <Tag style={{ margin: 0 }}>{browser === "Edg" ? "Edge" : browser}</Tag>
            <span className="text-[11px] font-mono text-ink-muted">
              IP: {record.ipAddress || "N/A"}
            </span>
          </Space>
        );
      },
    },
    {
      title: "Kết quả",
      dataIndex: "status",
      key: "status",
      width: 110,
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
      width: 105,
      render: (status) => (
        <Tag color={status === 1 ? "default" : "gold"}>
          {status === 1 ? "Đã xem" : "Chưa xem"}
        </Tag>
      ),
    },
    {
      title: "Xem",
      key: "actions",
      width: 68,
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

  return (
    <div className="size-page">
      <div className="content-wrapper flex flex-col gap-5">
        {/* Page Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="page-title !mb-1">
              {isAdmin ? "Nhật ký hoạt động hệ thống" : "Lịch sử đăng nhập"}
            </h2>
            <p className="text-xs text-ink-muted m-0">
              {isAdmin
                ? "Theo dõi toàn bộ thao tác người dùng, thay đổi dữ liệu quản trị và lịch sử đăng nhập theo thời gian thực."
                : "Theo dõi lịch sử đăng nhập, đăng xuất và xác thực tài khoản trên hệ thống."}
            </p>
          </div>
          <Space wrap>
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

        {/* Non-Admin Role Scope Banner */}
        {!isAdmin && (
          <div className="px-4 py-3 rounded-md bg-[var(--ss-warning-bg)] border border-[var(--ss-warning-border)] flex items-start gap-2.5 text-xs text-ink">
            <ShieldAlert
              className="w-4 h-4 text-[var(--ss-warning)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              Chế độ giới hạn quyền (<strong>{currentRoleLabel}</strong>): Bạn chỉ có quyền xem{" "}
              <strong>Lịch sử đăng nhập / đăng xuất</strong>. Nhật ký thao tác hệ thống chi tiết chỉ dành cho{" "}
              <strong>Quản trị viên (ADMIN)</strong>.
            </span>
          </div>
        )}

        {/* KPI Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {kpiItems.map(({ label, value, Icon }) => (
            <div
              key={label}
              className="p-4 rounded-md bg-surface border border-line flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.08em] text-ink-muted m-0">
                  {label}
                </p>
                <p className="text-2xl font-display font-extrabold text-ink tabular-nums mt-1 mb-0">
                  {value.toLocaleString("vi-VN")}
                </p>
              </div>
              <div className="w-9 h-9 rounded-sm bg-canvas border border-line-subtle flex items-center justify-center text-ink-secondary shrink-0">
                <Icon className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
          ))}
        </div>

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

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4">
            <Input
              placeholder="Tìm tên, ID, vai trò, hành động, IP..."
              prefix={<SearchOutlined />}
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setCurrentPage(1);
              }}
              allowClear
            />
          </div>
          <div className="md:col-span-3">
            <Select
              style={{ width: "100%" }}
              value={actionFilter}
              options={actionOptions}
              onChange={(val) => {
                setActionFilter(val);
                setCurrentPage(1);
              }}
              showSearch
              optionFilterProp="label"
            />
          </div>
          <div className="md:col-span-2">
            <Select
              style={{ width: "100%" }}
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
          </div>
          <div className="md:col-span-3">
            <RangePicker
              style={{ width: "100%" }}
              format="DD/MM/YYYY"
              placeholder={["Từ ngày", "Đến ngày"]}
              onChange={(dates) => {
                setDateRange(dates);
                setCurrentPage(1);
              }}
            />
          </div>
        </div>

        <Table
          columns={columns}
          dataSource={paginatedHistories}
          loading={loading}
          rowKey="idHistory"
          onRow={(record) => ({
            onClick: () => handleRowClick(record),
            className: record.readStatus === 0 ? "unread-row" : "",
          })}
          scroll={{ x: 1150 }}
          pagination={false}
        />

        <div className="pagination-container">
          <PaginationComponent
            totalPages={totalPages}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
          />
          <Select
            value={pageSize}
            style={{ width: 120 }}
            onChange={(value) => {
              setPageSize(value);
              setCurrentPage(1);
            }}
          >
            <Select.Option value={5}>5 hàng</Select.Option>
            <Select.Option value={10}>10 hàng</Select.Option>
            <Select.Option value={20}>20 hàng</Select.Option>
            <Select.Option value={50}>50 hàng</Select.Option>
          </Select>
        </div>
      </div>

      <UserHistoryDetailModal
        visible={isModalVisible}
        record={selectedRecord}
        onClose={handleModalClose}
      />
    </div>
  );
};

export default UserHistory;
