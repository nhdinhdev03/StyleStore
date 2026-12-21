import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Table, Row, Select, Col, DatePicker, Modal, Tag, Button } from "antd";
import { Users, CheckCircle2, Clock, Lock, ShieldCheck, ArrowUpRight } from "lucide-react";
import dayjs from "dayjs";
import { useVerificationsManagement } from "hooks/useVerificationsManagement";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
} from "components/Admin";
import "../index.scss";
import { TableColumns, PURPOSE_LABELS } from "components/Admin/Verification/TableColumns";
import AccountInfoCard from "components/Admin/Verification/AccountInfoCard";
import { AccountStatusTag } from "components/Admin/Accounts/AccountStatusBadges";
import UserStatCard from "components/Admin/Accounts/UserStatCard";
import { ADMIN_ROUTES } from "constants/routeConstants";
import { matchesVietnamese } from "utils/vietnameseSearch";

const { RangePicker } = DatePicker;

const Verifications = () => {
  const isMobile = useIsMobileViewport(768);
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState("");
  const [dateRange, setDateRange] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortBy, setSortBy] = useState("NEWEST");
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

  const activeFilterCount =
    (filterStatus !== "all" ? 1 : 0) +
    (dateRange && dateRange[0] && dateRange[1] ? 1 : 0) +
    (sortBy !== "NEWEST" ? 1 : 0);

  const filteredData = useMemo(() => {
    const safeList = Array.isArray(data) ? data : [];
    const list = safeList.filter((item) => {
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
    return [...list].sort((a, b) => {
      if (sortBy === "ATTEMPTS_DESC") {
        return Number(b?.attemptCount ?? 0) - Number(a?.attemptCount ?? 0);
      }
      const aTime = dayjs(a?.createdAt || 0).valueOf();
      const bTime = dayjs(b?.createdAt || 0).valueOf();
      return sortBy === "OLDEST" ? aTime - bTime : bTime - aTime;
    });
  }, [data, searchText, filterStatus, dateRange, sortBy]);

  const handleResetFilters = () => {
    setSearchText("");
    setDateRange(null);
    setFilterStatus("all");
    setSortBy("NEWEST");
  };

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

      <AdminPageToolbar
        className="!mb-0"
        searchValue={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Tìm theo tên, email, SĐT..."
        extra={
          <>
            <RangePicker
              className="w-full sm:w-[240px] !h-[42px]"
              value={dateRange}
              onChange={(dates) => setDateRange(dates)}
              placeholder={["Từ ngày", "Đến ngày"]}
            />
            <Select
              value={filterStatus}
              className="w-full sm:w-[175px] !h-[42px]"
              onChange={(value) => setFilterStatus(value)}
              options={[
                { value: "all", label: "Tất cả trạng thái" },
                { value: "verified", label: "Đã xác thực" },
                { value: "unverified", label: "Chưa xác thực" },
                { value: "blocked", label: "Đã bị khóa" },
              ]}
            />
          </>
        }
        sortValue={sortBy}
        onSortChange={setSortBy}
        sortOptions={[
          { value: "NEWEST", label: "Mới nhất" },
          { value: "OLDEST", label: "Cũ nhất" },
          { value: "ATTEMPTS_DESC", label: "Số lần thử cao nhất" },
        ]}
        activeFilterCount={activeFilterCount}
        onResetFilters={handleResetFilters}
        resultText={
          activeFilterCount > 0 || searchText.trim()
            ? `Hiển thị ${filteredData.length} / ${Array.isArray(data) ? data.length : 0} lượt xác thực trên trang này`
            : null
        }
      />

      {isMobile ? (
        <AdminMobileList
          items={filteredData}
          loading={loading}
          emptyText="Không có lượt xác thực OTP nào phù hợp."
          hint="Chạm vào lượt xác thực để xem chi tiết mã OTP và tài khoản."
          onItemClick={setDetailRecord}
          renderLeading={(item) => {
            const used = Boolean(item.usedAt);
            const expired = item.expiresAt && new Date(item.expiresAt) < new Date();
            return (
              <div
                className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
                  used
                    ? "bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]"
                    : expired
                    ? "bg-[#F1F5F9] border-[#E2E8F0] text-[#64748B]"
                    : "bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]"
                }`}
              >
                {used ? (
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Clock className="w-4 h-4" aria-hidden="true" />
                )}
              </div>
            );
          }}
          renderTitle={(item) =>
            item.account?.fullname || item.account?.email || `OTP #${item.id}`
          }
          renderSubtitle={(item) =>
            `${item.account?.email || item.account?.id || "—"}`
          }
          renderMeta={(item) => {
            const cfg = PURPOSE_LABELS[item.purpose] || {
              label: item.purpose || "VERIFY_EMAIL",
              color: "default",
            };
            const used = Boolean(item.usedAt);
            const expired = item.expiresAt && new Date(item.expiresAt) < new Date();
            return (
              <>
                <Tag color={cfg.color} className="!m-0 !text-[10.5px]">
                  {cfg.label}
                </Tag>
                <Tag color={used ? "green" : expired ? "default" : "gold"} className="!m-0 !text-[10.5px]">
                  {used ? "Đã sử dụng" : expired ? "Hết hạn" : "Đang hiệu lực"}
                </Tag>
              </>
            );
          }}
        />
      ) : (
        <div className="table-container">
          <Table
            pagination={false}
            columns={TableColumns({ onView: setDetailRecord })}
            loading={loading}
            dataSource={filteredData}
            rowKey="id"
            scroll={{ x: 1200 }}
          />
        </div>
      )}

      <AdminPaginationBar
        totalPages={totalPages}
        totalItems={totalItems}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        pageSize={pageSize}
        handlePageSizeChange={handlePageSizeChange}
        itemLabel="lượt xác thực"
      />

      {/* Detail Sheet (Mobile) vs Modal (Desktop) */}
      {isMobile ? (
        <AdminMobileSheet
          open={Boolean(detailRecord)}
          onClose={() => setDetailRecord(null)}
          code={detailRecord?.id}
          badge={
            detailRecord
              ? {
                  label: detailRecord.usedAt
                    ? "Đã sử dụng"
                    : detailRecord.expiresAt && new Date(detailRecord.expiresAt) < new Date()
                    ? "Hết hạn"
                    : "Đang hiệu lực",
                  color: detailRecord.usedAt
                    ? "green"
                    : detailRecord.expiresAt && new Date(detailRecord.expiresAt) < new Date()
                    ? "default"
                    : "gold",
                }
              : null
          }
          title={detailRecord?.account?.fullname || `Xác thực OTP #${detailRecord?.id}`}
          subtitle={detailRecord?.account?.email || undefined}
          fields={[
            {
              label: "Mục đích",
              value: detailRecord
                ? (PURPOSE_LABELS[detailRecord.purpose]?.label || detailRecord.purpose || "VERIFY_EMAIL")
                : "—",
            },
            {
              label: "Số lần thử",
              value: detailRecord ? `${Number(detailRecord.attemptCount ?? 0)} / 5` : "—",
              mono: true,
            },
            {
              label: "Thời gian tạo",
              value: detailRecord?.createdAt
                ? new Date(detailRecord.createdAt).toLocaleString("vi-VN")
                : "—",
              mono: true,
            },
            {
              label: "Hạn xác minh",
              value: detailRecord?.expiresAt
                ? new Date(detailRecord.expiresAt).toLocaleString("vi-VN")
                : "—",
              mono: true,
            },
          ]}
          footerContent={
            detailRecord?.account ? (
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
                className="w-full !h-[42px] !rounded-lg !font-semibold !bg-[#0B1324] !border-[#0B1324]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <span>
                    {detailRecord.account?.status === 0
                      ? "Tới Tài khoản bị khóa"
                      : "Tới Quản lý khách hàng"}
                  </span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </span>
              </Button>
            ) : null
          }
        >
          {detailRecord?.account && (
            <div className="p-3 rounded-lg border border-[#E2E8F0] bg-white">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-ink-muted mb-2 m-0">
                Thông tin tài khoản liên kết
              </p>
              <AccountInfoCard account={detailRecord.account} />
            </div>
          )}
        </AdminMobileSheet>
      ) : (
        <Modal
          open={Boolean(detailRecord)}
          onCancel={() => setDetailRecord(null)}
          centered
          destroyOnClose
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
      )}
    </div>
  );
};

export default Verifications;
