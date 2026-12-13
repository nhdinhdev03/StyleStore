import React, { useMemo, useState } from "react";
import { Table, Row, Select, Card, Input, Col, Statistic, DatePicker } from "antd";
import { UserOutlined, CheckCircleOutlined, StopOutlined, SearchOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { useVerificationsManagement } from "hooks/useVerificationsManagement";
import PaginationComponent from "components/User/PaginationComponent";
import "../index.scss";
import { TableColumns } from "components/Admin/Verification/TableColumns";

const { RangePicker } = DatePicker;

const Verifications = () => {
  const [searchText, setSearchText] = useState("");
  const [dateRange, setDateRange] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");

  const {
    data,
    loading,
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
        const q = searchText.trim().toLowerCase();
        const matches =
          (acc.fullname || "").toLowerCase().includes(q) ||
          (acc.email || "").toLowerCase().includes(q) ||
          (acc.phone || "").toLowerCase().includes(q) ||
          (acc.id || "").toLowerCase().includes(q);
        if (!matches) return false;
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

  const pageList = Array.isArray(data) ? data : [];
  const verifiedAccounts = pageList.filter((item) => item?.account?.verified).length;
  const unverifiedAccounts = pageList.filter((item) => !item?.account?.verified).length;
  const blockedAccounts = pageList.filter((item) => item?.account?.status === 0).length;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-display font-extrabold text-ink">
          Quản lý xác thực tài khoản
        </h1>
        <p className="text-xs text-ink-muted mt-0.5">
          Theo dõi trạng thái xác thực OTP của người dùng
        </p>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="Tổng lượt xác thực"
              value={totalItems}
              prefix={<UserOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="Đã xác thực (trang hiện tại)"
              value={verifiedAccounts}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: "#15803d" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="Chưa xác thực (trang hiện tại)"
              value={unverifiedAccounts}
              prefix={<StopOutlined />}
              valueStyle={{ color: "#b45309" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="Tài khoản bị khóa"
              value={blockedAccounts}
              prefix={<StopOutlined />}
              valueStyle={{ color: "#b91c1c" }}
            />
          </Card>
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
