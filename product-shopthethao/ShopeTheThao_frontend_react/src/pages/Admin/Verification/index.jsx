import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Table, Row, Select, Input, Col, DatePicker } from "antd";
import { SearchOutlined } from "@ant-design/icons";
import { Users, CheckCircle2, Clock, Lock } from "lucide-react";
import dayjs from "dayjs";
import { useVerificationsManagement } from "hooks/useVerificationsManagement";
import PaginationComponent from "components/User/PaginationComponent";
import "../index.scss";
import { TableColumns } from "components/Admin/Verification/TableColumns";
import UserStatCard from "components/Admin/Accounts/UserStatCard";
import { ADMIN_ROUTES } from "constants/routeConstants";
import { matchesVietnamese } from "utils/vietnameseSearch";

const { RangePicker } = DatePicker;

const Verifications = () => {
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState("");
  const [dateRange, setDateRange] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");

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
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-display font-extrabold text-ink">
          Quản lý xác thực tài khoản
        </h1>
        <p className="text-xs text-ink-muted mt-0.5">
          Theo dõi trạng thái xác thực OTP và đồng bộ trạng thái tài khoản toàn hệ thống
        </p>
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

      <div className="flex flex-wrap items-center gap-3">
        <Input
          placeholder="Tìm theo tên, email, SĐT..."
          prefix={<SearchOutlined />}
          style={{ maxWidth: 300 }}
          allowClear
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />
        <RangePicker
          value={dateRange}
          onChange={(dates) => setDateRange(dates)}
          placeholder={["Từ ngày", "Đến ngày"]}
        />
        <Select
          value={filterStatus}
          style={{ width: 200 }}
          onChange={(value) => setFilterStatus(value)}
          options={[
            { value: "all", label: "Tất cả trạng thái" },
            { value: "verified", label: "Đã xác thực" },
            { value: "unverified", label: "Chưa xác thực" },
            { value: "blocked", label: "Đã bị khóa" },
          ]}
        />
      </div>

      <Table
        pagination={false}
        columns={TableColumns()}
        loading={loading}
        dataSource={filteredData}
        rowKey="id"
        scroll={{ x: "max-content" }}
      />

      <div className="pagination-container">
        <PaginationComponent
          totalPages={totalPages}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
        />
        <Select value={pageSize} style={{ width: 120 }} onChange={handlePageSizeChange}>
          <Select.Option value={5}>5 hàng</Select.Option>
          <Select.Option value={10}>10 hàng</Select.Option>
          <Select.Option value={20}>20 hàng</Select.Option>
          <Select.Option value={50}>50 hàng</Select.Option>
        </Select>
      </div>
    </div>
  );
};

export default Verifications;
