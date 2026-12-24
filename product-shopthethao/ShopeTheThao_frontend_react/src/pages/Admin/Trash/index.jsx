import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Table, Button, Tag, Space, Tooltip, Popconfirm, Tabs, Badge, Empty } from "components/ui/shadcn";
import { toast as message } from "components/ui/Toast";
import { AlertCircle as ExclamationCircleOutlined } from "lucide-react";
import { RotateCcw, Trash2, ShieldAlert, Package, Users, FolderOpen } from "lucide-react";
import dayjs from "dayjs";
import trashApi from "api/Admin/Trash/trashApi";
import { useAuth } from "hooks/useAuth";
import { useShop } from "context/ShopContext";
import { ADMIN_ROUTES } from "constants/routeConstants";
import { getStoredRoles, isStrictAdmin } from "utils/roleManager";
import { matchesVietnamese } from "utils/vietnameseSearch";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
} from "components/Admin";
import AdminStatStrip from "components/Admin/common/AdminStatStrip";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import useClientPagination from "hooks/useClientPagination";

const MODULE_TABS = [
  { key: "ALL", label: "Tất cả", color: "default" },
  { key: "PRODUCTS", label: "Sản phẩm", color: "purple" },
  { key: "CATEGORIES", label: "Danh mục", color: "blue" },
  { key: "BRANDS", label: "Thương hiệu", color: "cyan" },
  { key: "SUPPLIERS", label: "Nhà cung cấp", color: "geekblue" },
  { key: "SIZES", label: "Kích cỡ", color: "lime" },
  { key: "ATTRIBUTES", label: "Thuộc tính", color: "magenta" },
  { key: "VARIANTS", label: "Biến thể", color: "gold" },
  { key: "ACCOUNTS", label: "Khách hàng", color: "green" },
  { key: "STAFF", label: "Nhân viên", color: "volcano" },
  { key: "COMMENTS", label: "Bình luận", color: "orange" },
  { key: "STOCK_RECEIPTS", label: "Phiếu nhập kho", color: "processing" },
];

const MODULE_COLOR_MAP = Object.fromEntries(
  MODULE_TABS.map((tab) => [tab.key, tab.color])
);

const renderPreviousStatusTag = (module, prevStatus) => {
  if (!prevStatus) {
    return <Tag color="default">Mặc định</Tag>;
  }
  const normalized = String(prevStatus).trim().toUpperCase();

  if (module === "PRODUCTS") {
    if (normalized === "ACTIVE") return <Tag color="success">Đang bán</Tag>;
    if (normalized === "DRAFT") return <Tag color="warning">Nháp</Tag>;
    if (normalized === "ARCHIVED") return <Tag color="default">Ngừng bán</Tag>;
  }

  if (module === "ACCOUNTS" || module === "STAFF") {
    if (normalized === "1") return <Tag color="success">Hoạt động</Tag>;
    if (normalized === "0") return <Tag color="error">Đã khóa</Tag>;
  }

  if (module === "CATEGORIES" || module === "VARIANTS") {
    if (normalized === "TRUE") return <Tag color="success">Hiển thị</Tag>;
    if (normalized === "FALSE") return <Tag color="default">Đang ẩn</Tag>;
  }

  if (module === "COMMENTS") {
    if (normalized === "FALSE") return <Tag color="success">Hiển thị</Tag>;
    if (normalized === "TRUE") return <Tag color="default">Đang ẩn</Tag>;
  }

  return <Tag color="default">{prevStatus}</Tag>;
};

const AdminTrash = () => {
  const isMobile = useIsMobileViewport(768);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { refreshCatalog } = useShop();

  const initialModule = (searchParams.get("module") || "ALL").toUpperCase();
  const [activeModule, setActiveModule] = useState(
    MODULE_TABS.some((t) => t.key === initialModule) ? initialModule : "ALL"
  );
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(false);
  const [busyKey, setBusyKey] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [sortBy, setSortBy] = useState("DELETED_DESC");
  const [mobileDetailTrash, setMobileDetailTrash] = useState(null);

  const isAdmin = useMemo(() => {
    const roles =
      Array.isArray(user?.roles) && user.roles.length > 0
        ? user.roles
        : getStoredRoles();
    return isStrictAdmin(roles);
  }, [user?.roles]);

  useEffect(() => {
    const modParam = (searchParams.get("module") || "ALL").toUpperCase();
    if (MODULE_TABS.some((t) => t.key === modParam) && modParam !== activeModule) {
      setActiveModule(modParam);
    }
  }, [searchParams, activeModule]);

  const fetchTrash = useCallback(async () => {
    setLoading(true);
    try {
      const res = await trashApi.getAll(activeModule, "");
      setItems(Array.isArray(res?.items) ? res.items : []);
      setCounts(res?.counts || {});
    } catch (error) {
      message.error(
        error?.response?.data?.message || "Không thể tải danh sách Thùng rác."
      );
    } finally {
      setLoading(false);
    }
  }, [activeModule]);

  useEffect(() => {
    if (isAdmin) {
      fetchTrash();
    }
  }, [fetchTrash, isAdmin]);

  const handleTabChange = (key) => {
    setActiveModule(key);
    if (key === "ALL") {
      setSearchParams({});
    } else {
      setSearchParams({ module: key });
    }
  };

  const handleRestore = async (record) => {
    const rowKey = `${record.module}-${record.id}`;
    setBusyKey(rowKey);
    try {
      const res = await trashApi.restore(record.module, record.id);
      message.success(res?.message || "Khôi phục bản ghi thành công!");
      if (
        ["PRODUCTS", "CATEGORIES", "BRANDS", "VARIANTS", "STOCK_RECEIPTS"].includes(
          record.module
        )
      ) {
        refreshCatalog?.();
      }
      fetchTrash();
    } catch (error) {
      message.error(
        error?.response?.data?.message || "Không thể khôi phục bản ghi!"
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handlePermanentDelete = async (record) => {
    const rowKey = `${record.module}-${record.id}`;
    setBusyKey(rowKey);
    try {
      const res = await trashApi.permanentDelete(record.module, record.id);
      message.success(res?.message || "Đã xóa vĩnh viễn bản ghi.");
      fetchTrash();
      return true;
    } catch (error) {
      message.error(
        error?.response?.data?.message ||
          "Không thể xóa vĩnh viễn bản ghi đang có dữ liệu liên kết!",
        undefined,
        6000
      );
      return false;
    } finally {
      setBusyKey(null);
    }
  };

  const activeFilterCount = sortBy !== "DELETED_DESC" ? 1 : 0;

  const filteredItems = useMemo(() => {
    const list = !searchText.trim()
      ? items
      : items.filter((item) =>
          matchesVietnamese(
            searchText,
            item.id,
            item.title,
            item.subtitle,
            item.moduleLabel,
            item.deletedBy
          )
        );
    return [...list].sort((a, b) => {
      if (sortBy === "DELETED_ASC") {
        return dayjs(a.deletedAt || 0).valueOf() - dayjs(b.deletedAt || 0).valueOf();
      }
      if (sortBy === "TITLE_ASC") {
        return String(a.title || "").localeCompare(String(b.title || ""), "vi");
      }
      return dayjs(b.deletedAt || 0).valueOf() - dayjs(a.deletedAt || 0).valueOf();
    });
  }, [items, searchText, sortBy]);

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    handlePageSizeChange,
    totalItems,
    totalPages,
    paginatedData,
  } = useClientPagination(filteredItems, 10);

  const columns = [
    {
      title: "Loại dữ liệu",
      dataIndex: "moduleLabel",
      key: "module",
      width: 145,
      render: (label, record) => (
        <Tag
          color={MODULE_COLOR_MAP[record.module] || "default"}
          style={{ marginInlineEnd: 0, fontWeight: 500 }}
        >
          {label}
        </Tag>
      ),
    },
    {
      title: "Bản ghi đã xóa",
      key: "record",
      width: 240,
      render: (_, record) => (
        <div className="min-w-0">
          <div className="font-semibold text-ink flex items-center gap-2 flex-wrap">
            <span>{record.title || "Không có tiêu đề"}</span>
            <span className="text-xs font-mono text-ink-muted">#{record.id}</span>
          </div>
          {record.subtitle && (
            <div className="text-xs text-ink-muted mt-0.5 truncate max-w-[200px] sm:max-w-[340px]">
              {record.subtitle}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Trạng thái trước khi xóa",
      dataIndex: "previousStatus",
      key: "previousStatus",
      width: 175,
      render: (val, record) => renderPreviousStatusTag(record.module, val),
    },
    {
      title: "Người xóa",
      dataIndex: "deletedBy",
      key: "deletedBy",
      width: 140,
      render: (val) =>
        val ? (
          <span className="font-mono text-xs">{val}</span>
        ) : (
          <span className="text-xs text-ink-muted italic">Hệ thống</span>
        ),
    },
    {
      title: "Thời gian xóa",
      dataIndex: "deletedAt",
      key: "deletedAt",
      width: 170,
      render: (val) => (
        <span className="text-xs tabular-nums">
          {val ? dayjs(val).format("HH:mm:ss DD/MM/YYYY") : "—"}
        </span>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      fixed: "right",
      align: "center",
      width: isAdmin ? 108 : 76,
      render: (_, record) => {
        const rowKey = `${record.module}-${record.id}`;
        const isBusy = busyKey === rowKey;

        return (
          <Space size={6}>
            <Popconfirm
              title="Khôi phục bản ghi?"
              description="Dữ liệu sẽ được khôi phục về đúng trạng thái trước khi xóa."
              okText="Khôi phục"
              cancelText="Hủy"
              onConfirm={() => handleRestore(record)}
            >
              <Tooltip title="Khôi phục">
                <button
                  type="button"
                  disabled={isBusy}
                  className="ss-action-btn ss-action-btn--edit"
                  aria-label={`Khôi phục ${record.moduleLabel} #${record.id}`}
                >
                  <RotateCcw size={15} strokeWidth={2} aria-hidden="true" />
                </button>
              </Tooltip>
            </Popconfirm>

            {isAdmin && (
              <Popconfirm
                title={
                  <div className="flex items-center gap-2">
                    <ExclamationCircleOutlined className="text-[var(--ss-danger)]" />
                    <span>Xóa vĩnh viễn?</span>
                  </div>
                }
                description="Bản ghi sẽ bị xóa vĩnh viễn khỏi cơ sở dữ liệu và không thể khôi phục!"
                okText="Xóa vĩnh viễn"
                cancelText="Hủy"
                okButtonProps={{ danger: true }}
                onConfirm={() => handlePermanentDelete(record)}
              >
                <Tooltip title="Xóa vĩnh viễn (Chỉ Admin)">
                  <button
                    type="button"
                    disabled={isBusy}
                    className="ss-action-btn ss-action-btn--danger"
                    aria-label={`Xóa vĩnh viễn ${record.moduleLabel} #${record.id}`}
                  >
                    <Trash2 size={15} strokeWidth={2} aria-hidden="true" />
                  </button>
                </Tooltip>
              </Popconfirm>
            )}
          </Space>
        );
      },
    },
  ];

  const tabItems = MODULE_TABS.map((tab) => {
    const count = Number(counts[tab.key] || 0);
    return {
      key: tab.key,
      label: (
        <span className="inline-flex items-center gap-1.5">
          <span>{tab.label}</span>
          {count > 0 && (
            <Badge
              count={count}
              size="small"
              style={{
                backgroundColor: tab.key === activeModule ? "#18181b" : "#e4e4e7",
                color: tab.key === activeModule ? "#ffffff" : "#52525b",
              }}
            />
          )}
        </span>
      ),
    };
  });

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
        <div className="w-14 h-14 rounded-full bg-[var(--ss-danger-bg)] text-[var(--ss-danger)] inline-flex items-center justify-center mb-4">
          <ShieldAlert size={26} strokeWidth={2} aria-hidden="true" />
        </div>
        <h2 className="text-lg font-display font-bold text-ink m-0">
          Không có quyền truy cập Thùng rác
        </h2>
        <p className="text-sm text-ink-muted mt-2 max-w-md">
          Chỉ Quản trị viên (ADMIN) mới có quyền xem, khôi phục hoặc xóa vĩnh viễn dữ liệu trong Thùng rác hệ thống.
        </p>
        <Button
          type="primary"
          className="mt-5"
          onClick={() => navigate(ADMIN_ROUTES.PORTAL)}
        >
          Về Bảng điều khiển
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 min-w-0">
      <div className="mb-0">
        <h1 className="page-title">Thùng rác hệ thống</h1>
        <p className="text-xs text-ink-muted mt-1 m-0">
          Xem lại và khôi phục các bản ghi đã xóa mềm về đúng trạng thái trước đó mà không làm mất lịch sử liên kết.
        </p>
      </div>

      <AdminStatStrip
        activeKey={activeModule}
        loading={loading && items.length === 0}
        className="!mb-0"
        items={[
          {
            key: "ALL",
            label: "Tổng mục trong thùng rác",
            value: Number(counts.ALL || items.length || 0),
            hint: "Có thể khôi phục về trạng thái cũ",
            icon: Trash2,
            tone: "neutral",
            onClick: () => handleTabChange("ALL"),
          },
          {
            key: "PRODUCTS",
            label: "Sản phẩm",
            value: Number(counts.PRODUCTS || 0),
            hint: "Sản phẩm đã xóa mềm",
            icon: Package,
            tone: "amber",
            dot: Number(counts.PRODUCTS || 0) > 0,
            onClick: () => handleTabChange("PRODUCTS"),
          },
          {
            key: "ACCOUNTS",
            label: "Tài khoản",
            value: Number(counts.ACCOUNTS || 0),
            hint: "Tài khoản người dùng / nhân sự",
            icon: Users,
            tone: "red",
            dot: Number(counts.ACCOUNTS || 0) > 0,
            onClick: () => handleTabChange("ACCOUNTS"),
          },
          {
            key: "CATEGORIES",
            label: "Danh mục & khác",
            value: Math.max(
              0,
              Number(counts.ALL || items.length || 0) -
                Number(counts.PRODUCTS || 0) -
                Number(counts.ACCOUNTS || 0)
            ),
            hint: "Danh mục, thương hiệu, size, NCC...",
            icon: FolderOpen,
            tone: "blue",
            onClick: () => handleTabChange("CATEGORIES"),
          },
        ]}
      />

      <Tabs
        activeKey={activeModule}
        onChange={handleTabChange}
        items={tabItems}
        size="small"
      />

      <AdminPageToolbar
        className="!mb-0"
        searchValue={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Tìm theo tên, mã, người xóa (tiếng Việt không dấu)..."
        sortValue={sortBy}
        onSortChange={setSortBy}
        sortOptions={[
          { value: "DELETED_DESC", label: "Xóa gần nhất" },
          { value: "DELETED_ASC", label: "Xóa lâu nhất" },
          { value: "TITLE_ASC", label: "Tên A → Z" },
        ]}
        activeFilterCount={activeFilterCount}
        onResetFilters={() => {
          setSearchText("");
          setSortBy("DELETED_DESC");
        }}
        resultText={
          filteredItems.length > 0 || activeFilterCount > 0 || searchText.trim()
            ? `Hiển thị ${filteredItems.length} / ${items.length} bản ghi trong thùng rác`
            : null
        }
        onRefresh={fetchTrash}
        refreshLoading={loading}
      />

      {isMobile ? (
        <AdminMobileList
          items={paginatedData}
          loading={loading}
          emptyText="Thùng rác trống — chưa có bản ghi nào bị xóa mềm."
          hint="Chạm vào bản ghi để xem thông tin, khôi phục hoặc xóa vĩnh viễn."
          getKey={(record) => `${record.module}-${record.id}`}
          onItemClick={setMobileDetailTrash}
          renderLeading={() => (
            <div className="w-10 h-10 rounded-lg bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-center shrink-0">
              <Trash2 className="w-4 h-4 text-[#B91C1C]" aria-hidden="true" />
            </div>
          )}
          renderTitle={(record) => record.title || "Không có tiêu đề"}
          renderSubtitle={(record) =>
            `#${record.id}${record.deletedAt ? ` · ${dayjs(record.deletedAt).format("HH:mm DD/MM/YY")}` : ""}`
          }
          renderMeta={(record) => (
            <>
              <Tag color={MODULE_COLOR_MAP[record.module] || "default"} className="!m-0 !text-[10.5px]">
                {record.moduleLabel}
              </Tag>
              {renderPreviousStatusTag(record.module, record.previousStatus)}
            </>
          )}
        />
      ) : (
        <div className="table-container">
          <Table
            rowKey={(record) => `${record.module}-${record.id}`}
            columns={columns}
            dataSource={paginatedData}
            loading={loading}
            scroll={{ x: 1020 }}
            pagination={false}
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description="Thùng rác trống — chưa có bản ghi nào bị xóa mềm."
                />
              ),
            }}
          />
        </div>
      )}

      <AdminMobileSheet
        open={Boolean(mobileDetailTrash)}
        onClose={() => setMobileDetailTrash(null)}
        code={mobileDetailTrash?.id}
        badge={
          mobileDetailTrash ? (
            <Tag color={MODULE_COLOR_MAP[mobileDetailTrash.module] || "default"} className="!m-0 !text-[11px]">
              {mobileDetailTrash.moduleLabel}
            </Tag>
          ) : null
        }
        title={mobileDetailTrash?.title || "Không có tiêu đề"}
        subtitle={mobileDetailTrash?.subtitle || undefined}
        fields={[
          {
            label: "Trạng thái trước xóa",
            value: mobileDetailTrash
              ? renderPreviousStatusTag(mobileDetailTrash.module, mobileDetailTrash.previousStatus)
              : "—",
          },
          {
            label: "Người xóa",
            value: mobileDetailTrash?.deletedBy || "Hệ thống",
            mono: true,
          },
          {
            label: "Thời gian xóa",
            value: mobileDetailTrash?.deletedAt
              ? dayjs(mobileDetailTrash.deletedAt).format("HH:mm:ss DD/MM/YYYY")
              : "—",
            mono: true,
            fullWidth: true,
          },
        ]}
        footerContent={
          mobileDetailTrash ? (
            <div className="flex items-center gap-2 w-full">
              <Popconfirm
                title="Khôi phục bản ghi?"
                description="Dữ liệu sẽ được khôi phục về đúng trạng thái trước khi xóa."
                okText="Khôi phục"
                cancelText="Hủy"
                onConfirm={async () => {
                  const target = mobileDetailTrash;
                  await handleRestore(target);
                  setMobileDetailTrash(null);
                }}
              >
                <Button
                  type="primary"
                  icon={<RotateCcw size={15} />}
                  loading={busyKey === `${mobileDetailTrash.module}-${mobileDetailTrash.id}`}
                  className="flex-1 !h-[42px] !rounded-lg !font-semibold !bg-[#18181b] !border-[#18181b]"
                >
                  Khôi phục
                </Button>
              </Popconfirm>
              {isAdmin && (
                <Popconfirm
                  title={`Xóa vĩnh viễn "${mobileDetailTrash?.title || `#${mobileDetailTrash?.id}`}"?`}
                  description="Bản ghi sẽ bị xóa vĩnh viễn khỏi cơ sở dữ liệu và không thể khôi phục!"
                  okText="Xóa vĩnh viễn"
                  cancelText="Hủy"
                  okButtonProps={{ danger: true }}
                  onConfirm={async () => {
                    const target = mobileDetailTrash;
                    const ok = await handlePermanentDelete(target);
                    if (ok !== false) setMobileDetailTrash(null);
                  }}
                >
                  <Button
                    danger
                    icon={<Trash2 size={15} />}
                    loading={busyKey === `${mobileDetailTrash.module}-${mobileDetailTrash.id}`}
                    className="!h-[42px] !px-3.5 !rounded-lg !font-semibold shrink-0"
                  >
                    Xóa hẳn
                  </Button>
                </Popconfirm>
              )}
            </div>
          ) : null
        }
      />

      <AdminPaginationBar
        totalPages={totalPages}
        totalItems={totalItems}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        pageSize={pageSize}
        handlePageSizeChange={handlePageSizeChange}
        itemLabel="bản ghi đã xóa"
      />
    </div>
  );
};

export default AdminTrash;
