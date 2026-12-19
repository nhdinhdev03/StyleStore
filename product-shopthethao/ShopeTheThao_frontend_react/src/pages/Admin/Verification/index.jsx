import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Table, Row, Select, Input, Col, DatePicker, Modal, Tag, Button } from "antd";
import { SearchOutlined } from "@ant-design/icons";
import { Users, CheckCircle2, Clock, Lock, ShieldCheck, ArrowUpRight } from "lucide-react";
import dayjs from "dayjs";
import { useVerificationsManagement } from "hooks/useVerificationsManagement";
import AdminPaginationBar from "components/Admin/common/AdminPaginationBar";
import "../index.scss";
import { TableColumns, PURPOSE_LABELS } from "components/Admin/Verification/TableColumns";
import AccountInfoCard from "components/Admin/Verification/AccountInfoCard";
import { AccountStatusTag } from "components/Admin/Accounts/AccountStatusBadges";
import UserStatCard from "components/Admin/Accounts/UserStatCard";
import { ADMIN_ROUTES } from "constants/routeConstants";
import { matchesVietnamese } from "utils/vietnameseSearch";

const { RangePicker } = DatePicker;

const Verifications = () => {
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState("");
  const [dateRange, setDateRange] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [detailRecord, setDetailRecord] = useState(null);

  const {
    data,
    loading,
    summary,
    summaryLoading,
    totalItems,
    totalPages,
    currentPage,
    pageSize,
    setCurrentPage,
    handlePageSizeChange,
  } = useVerificationsManagement();

  const filteredData = useMemo(() => {
    const safeList = Array.isArray(data) ? data : [];
    return safeList.filter((item) => {
      const acc = item?.account || {};
      if (searchText.trim()) {
        if (!matchesVietnamese(searchText, acc.fullname, acc.email, acc.phone, acc.id)) {
          return false;
        }
      }

      if (filterStatus === "verified" && !acc.verified) return false;
      if (filterStatus === "unverified" && acc.verified) return false;
      if (filterStatus === "blocked" && acc.status !== 0) return false;

      if (dateRange && dateRange[0] && dateRange[1] && item?.createdAt) {
        const created = dayjs(item.createdAt);
        if (
          created.isBefore(dateRange[0].startOf("day")) ||
          created.isAfter(dateRange[1].endOf("day"))
        ) {
          return false;
        }
      }
      return true;
    });
  }, [data, searchText, filterStatus, dateRange]);

  const cardsLoading = summaryLoading && !summary;

  return (
    <div className="flex flex-col gap-5 min-w-0">
      <div className="header-container !mb-0">
        <div>
          <h1 className="page-title">
            Quản lý xác thực tài khoản
          </h1>
          <p className="text-xs text-ink-muted mt-1 m-0">
            Theo dõi trạng thái xác thực OTP và đồng bộ trạng thái tài khoản toàn hệ thống
          </p>
        </div>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <UserStatCard
            title="Tổng lượt xác thực"
            value={summary?.totalVerifications ?? totalItems}
            subtitle="Toàn hệ thống"
            tone="neutral"
            loading={cardsLoading}
            icon={<Users size={18} strokeWidth={2} />}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <UserStatCard
            title="Đã xác thực"
            value={summary?.usedVerifications}
            subtitle="Lượt OTP đã sử dụng"
            tone="success"
            loading={cardsLoading}
            icon={<CheckCircle2 size={18} strokeWidth={2} />}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <UserStatCard
            title="Chưa xác thực / Hết hạn"
            value={summary?.pendingVerifications}
            subtitle={`${Number(summary?.activeVerifications ?? 0)} đang hiệu lực · ${Number(summary?.expiredVerifications ?? 0)} hết hạn`}
            tone="warning"
            loading={cardsLoading}
            icon={<Clock size={18} strokeWidth={2} />}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <UserStatCard
            title="Tài khoản bị khóa"
            value={summary?.lockedAccounts}
            subtitle="Toàn hệ thống"
            tone="danger"
            loading={cardsLoading}
            icon={<Lock size={18} strokeWidth={2} />}
            onClick={() => navigate(ADMIN_ROUTES.USERS.ACCOUNTSLOCK)}
          />
        </Col>
      </Row>

      <Row gutter={[12, 12]} className="w-full !mx-0">
        <Col xs={24} sm={12} lg={9} className="!px-0 sm:!pr-2">
          <Input
            placeholder="Tìm theo tên, email, SĐT..."
            prefix={<SearchOutlined />}
            className="search-input w-full"
            allowClear
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </Col>
        <Col xs={24} sm={12} lg={9} className="!px-0 sm:!px-1.5">
          <RangePicker
            className="w-full"
            style={{ minHeight: 40 }}
            value={dateRange}
            onChange={(dates) => setDateRange(dates)}
            placeholder={["Từ ngày", "Đến ngày"]}
          />
        </Col>
        <Col xs={24} sm={12} lg={6} className="!px-0 lg:!pl-2">
          <Select
            value={filterStatus}
            className="w-full"
            style={{ minHeight: 40 }}
            onChange={(value) => setFilterStatus(value)}
            options={[
              { value: "all", label: "Tất cả trạng thái" },
              { value: "verified", label: "Đã xác thực" },
              { value: "unverified", label: "Chưa xác thực" },
              { value: "blocked", label: "Đã bị khóa" },
            ]}
          />
        </Col>
      </Row>

      <div className="table-container">
        <Table
          pagination={false}
          columns={TableColumns({ onView: setDetailRecord })}
          loading={loading}
          dataSource={filteredData}
          rowKey="id"
          scroll={{ x: 1180 }}
        />
      </div>

      <AdminPaginationBar
        totalPages={totalPages}
        totalItems={totalItems}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        pageSize={pageSize}
        handlePageSizeChange={handlePageSizeChange}
        itemLabel="lượt xác thực"
      />

      {/* Detail Modal */}
      <Modal
        open={Boolean(detailRecord)}
        onCancel={() => setDetailRecord(null)}
        centered
        width={540}
        footer={
          detailRecord?.account ? (
            <div className="flex flex-wrap justify-end gap-2">
              <Button onClick={() => setDetailRecord(null)}>Đóng</Button>
              <Button
                type="primary"
                onClick={() => {
                  const locked = detailRecord.account?.status === 0;
                  setDetailRecord(null);
                  navigate(
                    locked
                      ? ADMIN_ROUTES.USERS.ACCOUNTSLOCK
                      : ADMIN_ROUTES.USERS.ACCOUNTS
                  );
                }}
              >
                <span className="inline-flex items-center gap-1">
                  <span>
                    {detailRecord.account?.status === 0
                      ? "Tới Tài khoản bị khóa"
                      : "Tới Quản lý khách hàng"}
                  </span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </span>
              </Button>
            </div>
          ) : (
            <Button onClick={() => setDetailRecord(null)}>Đóng</Button>
          )
        }
        title={
          <span className="inline-flex items-center gap-2">
            <ShieldCheck size={17} className="text-[#0B1324]" aria-hidden="true" />
            <span>Chi tiết lượt xác thực OTP #{detailRecord?.id}</span>
          </span>
        }
      >
        {detailRecord && (() => {
          const cfg = PURPOSE_LABELS[detailRecord.purpose] || {
            label: detailRecord.purpose || "VERIFY_EMAIL",
            color: "default",
          };
          const used = Boolean(detailRecord.usedAt);
          const expired =
            detailRecord.expiresAt && new Date(detailRecord.expiresAt) < new Date();
          return (
            <div className="flex flex-col gap-4 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                <div>
                  <span className="text-ink-muted block mb-1">Mục đích</span>
                  <Tag color={cfg.color} style={{ margin: 0 }}>{cfg.label}</Tag>
                </div>
                <div>
                  <span className="text-ink-muted block mb-1">Trạng thái mã OTP</span>
                  <Tag color={used ? "green" : expired ? "default" : "gold"} style={{ margin: 0 }}>
                    {used ? "Đã sử dụng" : expired ? "Hết hạn" : "Đang hiệu lực"}
                  </Tag>
                </div>
                <div>
                  <span className="text-ink-muted block mb-0.5">Thời gian tạo</span>
                  <span className="font-mono font-semibold text-ink">
                    {detailRecord.createdAt
                      ? new Date(detailRecord.createdAt).toLocaleString("vi-VN")
                      : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-ink-muted block mb-0.5">Hạn xác minh</span>
                  <span className="font-mono font-semibold text-ink">
                    {detailRecord.expiresAt
                      ? new Date(detailRecord.expiresAt).toLocaleString("vi-VN")
                      : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-ink-muted block mb-0.5">Số lần thử</span>
                  <span className="font-mono font-bold text-ink">
                    {Number(detailRecord.attemptCount ?? 0)} / 5
                  </span>
                </div>
                <div>
                  <span className="text-ink-muted block mb-1">Trạng thái tài khoản</span>
                  {detailRecord.account ? (
                    <AccountStatusTag status={detailRecord.account.status} />
                  ) : (
                    "—"
                  )}
                </div>
              </div>

              {detailRecord.account && (
                <div className="p-3.5 rounded-xl border border-[#E2E8F0] bg-white">
                  <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-ink-muted mb-2.5 m-0">
                    Thông tin tài khoản liên kết
                  </p>
                  <AccountInfoCard account={detailRecord.account} />
                </div>
              )}
            </div>
          );
        })()}
      </Modal>
    </div>
  );
};

export default Verifications;
