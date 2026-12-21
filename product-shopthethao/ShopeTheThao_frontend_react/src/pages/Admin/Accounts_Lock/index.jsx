import {
  LockOutlined,
  UnlockOutlined,
} from "@ant-design/icons";
import {
  Alert,
  Badge,
  Button,
  Col,
  message,
  Modal,
  Row,
  Select,
  Space,
  Table,
  Tag,
} from "antd";
import { accountsUserApi, lockreasonsApi } from "api/Admin";
import UserAvatar from "components/Admin/Accounts/UserAvatar";
import UserStatCard from "components/Admin/Accounts/UserStatCard";
import { createColumns } from "components/Admin/AccountsLock/columns";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
} from "components/Admin";
import { ADMIN_ROUTES } from "constants/routeConstants";
import dayjs from "dayjs";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import { Lock, UserCheck, UserCog, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { matchesVietnamese } from "utils/vietnameseSearch";
import "./accountsLock.scss";

const AccountsLock = () => {
  const isMobile = useIsMobileViewport(768);
  const navigate = useNavigate();
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const totalPages = totalItems > 0 ? Math.ceil(totalItems / pageSize) : 1;

  const [editLock, setAccountsLock] = useState(null);
  const [mobileDetailLocked, setMobileDetailLocked] = useState(null);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [workSomeThing, setWorkSomeThing] = useState(false);
  const [searchText, setSearchText] = useState("");

  // Add state for filters
  const [filters, setFilters] = useState({
    searchText: "",
    accountType: "all",
    lockDate: "all",
  });
  const [sortBy, setSortBy] = useState("NEWEST");

  // Add state for unlock modal
  const [unlockModal, setUnlockModal] = useState({
    visible: false,
    accountData: null,
    loading: false,
  });

  // Add state for filtered data
  const [filteredData, setFilteredData] = useState([]);

  // Add handlers
  const handleSearch = (value) => {
    setFilters((prev) => ({ ...prev, searchText: value }));
  };

  const handleAccountTypeChange = (value) => {
    setFilters((prev) => ({ ...prev, accountType: value }));
  };

  const handleLockDateChange = (value) => {
    setFilters((prev) => ({ ...prev, lockDate: value }));
  };

  const handlePageSizeChange = (value) => {
    setPageSize(value);
    setCurrentPage(1); // Reset to first page when changing page size
  };

  const handleResetFilters = () => {
    setFilters({
      searchText: "",
      accountType: "all",
      lockDate: "all",
    });
    setSortBy("NEWEST");
    setSearchText(""); // Reset search text
    setCurrentPage(1); // Reset to first page
  };

  // Add these new functions
  const showUnlockModal = (record) => {
    setUnlockModal({
      visible: true,
      accountData: record,
      loading: false,
    });
  };

  const handleUnlockAccount = async () => {
    setUnlockModal((prev) => ({ ...prev, loading: true }));
    try {
      await lockreasonsApi.unlockAccount(unlockModal.accountData.id);
      message.success("Tài khoản đã được mở khóa thành công");
      setUnlockModal({ visible: false, accountData: null, loading: false });
      setWorkSomeThing((prev) => !prev); // Refresh list
    } catch (error) {
      const errorMsg =
        error.response?.data?.message ||
        "Không thể mở khóa tài khoản. Vui lòng thử lại!";
      message.error(errorMsg);
      setUnlockModal((prev) => ({ ...prev, loading: false }));
    }
  };

  useEffect(() => {
    if (editLock) {
      const filtered = editLock.filter((item) => {
        const matchesSearch = matchesVietnamese(
          filters.searchText,
          item.fullname,
          item.email,
          item.phone,
          item.id,
          item.singleLockReason,
        );

        const matchesType =
          filters.accountType === "all" ||
          (filters.accountType === "staff" &&
            item.roles?.some((role) =>
              !["USER", "CUSTOMER", "GUEST", "VIP"].includes(
                String(role?.name || "").toUpperCase()
              )
            )) ||
          (filters.accountType === "users" &&
            !item.roles?.some((role) =>
              !["USER", "CUSTOMER", "GUEST", "VIP"].includes(
                String(role?.name || "").toUpperCase()
              )
            ));

        let matchesDate = true;
        if (filters.lockDate && filters.lockDate !== "all") {
          const rawDate =
            item.lockDate || item.lockReasons?.[0]?.createdAt || item.updatedAt;
          if (rawDate) {
            const diffDays = dayjs().diff(dayjs(rawDate), "day");
            if (filters.lockDate === "today") matchesDate = diffDays <= 0;
            else if (filters.lockDate === "week") matchesDate = diffDays <= 7;
            else if (filters.lockDate === "month") matchesDate = diffDays <= 30;
          }
        }

        return matchesSearch && matchesType && matchesDate;
      });
      const sorted = [...filtered].sort((a, b) => {
        if (sortBy === "NAME_ASC") {
          return String(a.fullname || a.id || "").localeCompare(
            String(b.fullname || b.id || ""),
            "vi"
          );
        }
        const aTime = dayjs(
          a.lockDate || a.lockReasons?.[0]?.createdAt || a.updatedAt || 0
        ).valueOf();
        const bTime = dayjs(
          b.lockDate || b.lockReasons?.[0]?.createdAt || b.updatedAt || 0
        ).valueOf();
        return sortBy === "OLDEST" ? aTime - bTime : bTime - aTime;
      });
      setFilteredData(sorted);
    }
  }, [editLock, filters, sortBy]);

  useEffect(() => {
    let isMounted = true;
    const getList = async () => {
      setLoading(true);
      try {
        const res = await lockreasonsApi.getByPage(
          currentPage,
          pageSize,
          searchText,
        );
        if (isMounted) {
          // Transform the data to combine account and lockReason
          const transformedData = res.data.map((item) => ({
            ...item.account,
            singleLockReason: item.lockReason,
          }));
          setAccountsLock(transformedData);
          setFilteredData(transformedData);
          setTotalItems(res.totalItems);

          // Check and adjust current page if needed
          if (
            currentPage > Math.ceil(res.totalItems / pageSize) &&
            res.totalItems > 0
          ) {
            setCurrentPage(Math.ceil(res.totalItems / pageSize));
          }
          setLoading(false);
        }
      } catch (error) {
        message.error(
          "Không thể lấy danh sách tài khoản bị khóa. Vui lòng thử lại!",
        );
        setLoading(false);
      }
    };
    getList();
    return () => {
      isMounted = false;
    };
  }, [currentPage, pageSize, searchText, workSomeThing]);

  useEffect(() => {
    let isMounted = true;
    const fetchSummary = async () => {
      setSummaryLoading(true);
      try {
        const res = await accountsUserApi.getSummary();
        if (isMounted && res) {
          setSummary(res);
        }
      } catch (error) {
        // Keep table functional even if summary fails
      } finally {
        if (isMounted) setSummaryLoading(false);
      }
    };
    fetchSummary();
    return () => {
      isMounted = false;
    };
  }, [workSomeThing]);

  // Table columns
  const columns = createColumns(showUnlockModal);

  // Add renderLockReasons function before the return statement
  const renderLockReasons = (accountData) => {
    if (accountData.lockReasons && accountData.lockReasons.length > 0) {
      return accountData.lockReasons.map((reason) => (
        <Alert
          key={reason.id}
          message={reason.reason}
          type="warning"
          showIcon
          style={{ marginBottom: 8 }}
        />
      ));
    } else if (accountData.singleLockReason) {
      return (
        <Alert
          message={accountData.singleLockReason}
          type="warning"
          showIcon
          style={{ marginBottom: 8 }}
        />
      );
    }
    return <span className="no-reason">Không có lý do</span>;
  };

  return (
    <div className="lock-accounts-page">
      <div className="content-wrapper">
        <Row
          justify="space-between"
          align="middle"
          className="header-container"
        >
          <h2 className="page-title">Quản lý tài khoản bị khóa</h2>
          <Space>
            <Badge count={summary?.lockedAccounts ?? totalItems} showZero>
              <Tag
                color="red"
                icon={<LockOutlined />}
                className="lock-status-tag"
              >
                Tài khoản bị khóa
              </Tag>
            </Badge>
          </Space>
        </Row>
        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col xs={24} sm={12} lg={6}>
            <UserStatCard
              title="Tài khoản bị khóa"
              value={summary?.lockedAccounts ?? totalItems}
              subtitle="Toàn hệ thống"
              tone="danger"
              loading={summaryLoading && !summary}
              icon={<Lock size={18} strokeWidth={2} />}
              onClick={() => handleAccountTypeChange("all")}
              actionLabel="Xem tất cả"
            />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <UserStatCard
              title="Khách hàng bị khóa"
              value={summary?.lockedCustomers}
              subtitle="Vai trò khách hàng"
              tone="warning"
              loading={summaryLoading && !summary}
              icon={<Users size={18} strokeWidth={2} />}
              onClick={() => handleAccountTypeChange("users")}
              actionLabel="Lọc danh sách"
            />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <UserStatCard
              title="Nhân viên bị khóa"
              value={summary?.lockedStaff}
              subtitle="Vai trò nhân viên"
              tone="info"
              loading={summaryLoading && !summary}
              icon={<UserCog size={18} strokeWidth={2} />}
              onClick={() => handleAccountTypeChange("staff")}
              actionLabel="Lọc danh sách"
            />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <UserStatCard
              title="Tài khoản hoạt động"
              value={summary?.activeAccounts}
              subtitle="Toàn hệ thống"
              tone="success"
              loading={summaryLoading && !summary}
              icon={<UserCheck size={18} strokeWidth={2} />}
              onClick={() => navigate(ADMIN_ROUTES.USERS.ACCOUNTS)}
              actionLabel="Xem khách hàng"
            />
          </Col>
        </Row>
        {/* Unified Toolbar */}
        <AdminPageToolbar
          searchValue={filters.searchText}
          onSearchChange={handleSearch}
          searchPlaceholder="Tìm kiếm theo tên, email, lý do khóa..."
          extra={
            <>
              <Select
                className="w-full sm:w-[155px] !h-[42px]"
                placeholder="Loại tài khoản"
                value={filters.accountType}
                onChange={handleAccountTypeChange}
                options={[
                  { value: "all", label: "Tất cả tài khoản" },
                  { value: "users", label: "Khách hàng" },
                  { value: "staff", label: "Nhân viên" },
                ]}
              />
              <Select
                className="w-full sm:w-[155px] !h-[42px]"
                placeholder="Thời gian khóa"
                value={filters.lockDate}
                onChange={handleLockDateChange}
                options={[
                  { value: "all", label: "Mọi thời gian" },
                  { value: "today", label: "Hôm nay" },
                  { value: "week", label: "7 ngày qua" },
                  { value: "month", label: "30 ngày qua" },
                ]}
              />
            </>
          }
          sortValue={sortBy}
          onSortChange={setSortBy}
          sortOptions={[
            { value: "NEWEST", label: "Khóa gần nhất" },
            { value: "OLDEST", label: "Khóa lâu nhất" },
            { value: "NAME_ASC", label: "Họ tên A → Z" },
          ]}
          activeFilterCount={
            (filters.accountType !== "all" ? 1 : 0) +
            (filters.lockDate !== "all" ? 1 : 0) +
            (sortBy !== "NEWEST" ? 1 : 0)
          }
          onResetFilters={handleResetFilters}
          resultText={
            filters.accountType !== "all" ||
            filters.lockDate !== "all" ||
            sortBy !== "NEWEST" ||
            filters.searchText.trim()
              ? `Hiển thị ${filteredData.length} / ${(editLock || []).length} tài khoản bị khóa trên trang này`
              : null
          }
          onRefresh={() => setWorkSomeThing((prev) => !prev)}
          refreshLoading={loading}
        />

        {/* Mobile List vs Desktop Table */}
        {isMobile ? (
          <AdminMobileList
            items={filteredData}
            loading={loading}
            emptyText="Không có tài khoản nào bị khóa."
            hint="Chạm vào tài khoản để xem lý do khóa và mở khóa."
            onItemClick={setMobileDetailLocked}
            renderLeading={(record) => (
              <UserAvatar
                src={record.image}
                name={record.fullname || record.id}
                size={42}
              />
            )}
            renderTitle={(record) => record.fullname || "Chưa cập nhật"}
            renderSubtitle={(record) => record.email || record.id}
            renderMeta={(record) => {
              const isStaff = record.roles?.some((role) => role.name === "STAFF");
              return (
                <>
                  <Tag color={isStaff ? "purple" : "blue"} className="!m-0 !text-[10.5px]">
                    {isStaff ? "Nhân viên" : "Khách hàng"}
                  </Tag>
                  <Tag color="red" className="!m-0 !text-[10.5px]">
                    Đã khóa
                  </Tag>
                </>
              );
            }}
          />
        ) : (
          <div className="table-container">
            <Table
              dataSource={filteredData}
              columns={columns}
              rowKey="id"
              loading={loading}
              pagination={false}
              scroll={{ x: 1100 }}
              className="locked-accounts-table"
              locale={{
                emptyText: (
                  <div className="empty-table">
                    <LockOutlined style={{ fontSize: 24 }} />
                    <p>Không có tài khoản nào bị khóa</p>
                  </div>
                ),
              }}
            />
          </div>
        )}

        <AdminMobileSheet
          open={Boolean(mobileDetailLocked)}
          onClose={() => setMobileDetailLocked(null)}
          code={mobileDetailLocked?.id}
          badge={{ label: "Đang bị khóa", color: "red" }}
          title={mobileDetailLocked?.fullname || "Chưa cập nhật"}
          subtitle={mobileDetailLocked?.email || undefined}
          fields={[
            { label: "Số điện thoại", value: mobileDetailLocked?.phone || "Chưa cập nhật", mono: true },
            {
              label: "Loại tài khoản",
              value: mobileDetailLocked?.roles?.some((role) => role.name === "STAFF")
                ? "Nhân viên"
                : "Khách hàng",
            },
          ]}
          footerContent={
            mobileDetailLocked ? (
              <Button
                type="primary"
                icon={<UnlockOutlined />}
                onClick={() => {
                  const target = mobileDetailLocked;
                  setMobileDetailLocked(null);
                  showUnlockModal(target);
                }}
                className="w-full !h-[42px] !rounded-lg !font-semibold !bg-[#0B1324] !border-[#0B1324]"
              >
                Mở khóa tài khoản
              </Button>
            ) : null
          }
        >
          {mobileDetailLocked && (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#64748B] m-0 mb-2">
                Lý do khóa tài khoản
              </p>
              {renderLockReasons(mobileDetailLocked)}
            </div>
          )}
        </AdminMobileSheet>
        <Modal
          title={
            <div className="unlock-modal-title">
              <UnlockOutlined style={{ color: "#141413", fontSize: "20px" }} />
              <span style={{ marginLeft: "8px", fontWeight: "600" }}>
                Mở khóa tài khoản
              </span>
            </div>
          }
          open={unlockModal.visible}
          destroyOnClose
          onCancel={() =>
            setUnlockModal({
              visible: false,
              accountData: null,
              loading: false,
            })
          }
          footer={[
            <Button
              key="cancel"
              onClick={() =>
                setUnlockModal({
                  visible: false,
                  accountData: null,
                  loading: false,
                })
              }
              size="large"
            >
              Hủy
            </Button>,
            <Button
              key="unlock"
              type="primary"
              icon={<UnlockOutlined />}
              loading={unlockModal.loading}
              onClick={handleUnlockAccount}
              size="large"
            >
              Mở khóa
            </Button>,
          ]}
          width={650}
          centered
        >
          {unlockModal.accountData && (
            <div className="unlock-modal-content">
              {/* Account Information Section */}
              <div className="account-info">
                <div className="account-avatar">
                  <UserAvatar
                    src={unlockModal.accountData.image}
                    name={
                      unlockModal.accountData.fullname ||
                      unlockModal.accountData.id
                    }
                    size={72}
                  />
                </div>
                <div className="account-details" style={{ marginLeft: "16px" }}>
                  <h3 style={{ margin: "0 0 4px", fontWeight: "600" }}>
                    {unlockModal.accountData.fullname}
                  </h3>
                  <p style={{ margin: "0 0 8px", color: "#666" }}>
                    {unlockModal.accountData.email}
                  </p>
                  <Tag
                    color={
                      unlockModal.accountData.roles?.some(
                        (role) => role.name === "STAFF",
                      )
                        ? "purple"
                        : "blue"
                    }
                  >
                    {unlockModal.accountData.roles?.some(
                      (role) => role.name === "STAFF",
                    )
                      ? "Nhân viên"
                      : "Khách hàng"}
                  </Tag>
                </div>
              </div>

              {/* Unlock Warning Section */}
              <div className="unlock-warning" style={{ marginTop: "24px" }}>
                <Alert
                  message="Thông báo mở khóa tài khoản"
                  description={
                    <div>
                      <p>
                        Bạn đang chuẩn bị mở khóa tài khoản này. Sau khi mở
                        khóa:
                      </p>
                      <ul style={{ paddingLeft: "20px" }}>
                        <li>
                          Tài khoản sẽ được đặt lại trạng thái{" "}
                          <Tag color="green">Đang hoạt động</Tag>
                        </li>
                        <li>Lý do khóa sẽ bị xóa khỏi hệ thống</li>
                        <li>
                          Tài khoản có thể đăng nhập và sử dụng tài khoản bình
                          thường
                        </li>
                      </ul>
                    </div>
                  }
                  type="info"
                  showIcon
                />
              </div>

              {/* Lock Reason Section */}
              <div
                className="lock-reason-section"
                style={{ marginTop: "24px" }}
              >
                <h4 style={{ fontWeight: "600", marginBottom: "8px" }}>
                  Lý do khóa:
                </h4>
                {renderLockReasons(unlockModal.accountData)}
              </div>
            </div>
          )}
        </Modal>
        <AdminPaginationBar
          totalPages={totalPages}
          totalItems={totalItems}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          pageSize={pageSize}
          handlePageSizeChange={handlePageSizeChange}
          itemLabel="tài khoản bị khóa"
        />
        {/* Unlock account modal */}
      </div>
    </div>
  );
};

export default AccountsLock;
