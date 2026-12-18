import React from 'react';
import { Table, Select, Tooltip } from 'antd';
import ActionColumn from 'components/Admin/tableColumns/ActionColumn';
import PaginationComponent from "components/User/PaginationComponent";

const SuppliersTable = ({
  loading,
  suppliers,
  handleEditData,
  handleDelete,
  totalPages,
  currentPage,
  setCurrentPage,
  pageSize,
  handlePageSizeChange,
}) => {
  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 70,
      sorter: (a, b) => a.id - b.id,
      render: (id) => <span className="id-cell">{id}</span>
    },
    {
      title: 'Tên nhà cung cấp',
      dataIndex: 'name',
      key: 'name',
      width: 200,
      sorter: (a, b) => a.name.localeCompare(b.name),
      render: (name) => (
        <Tooltip title={name}>
          <div className="name-cell">{name}</div>
        </Tooltip>
      )
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
      render: (email) => (
        <Tooltip title={email}>
          <div className="email-cell whitespace-nowrap">{email}</div>
        </Tooltip>
      )
    },
    {
      title: 'Số điện thoại',
      dataIndex: 'phoneNumber',
      key: 'phoneNumber',
      width: 125,
      render: (phone) => <span className="font-mono whitespace-nowrap">{phone}</span>,
    },
    {
      title: 'Địa chỉ',
      dataIndex: 'address',
      key: 'address',
      ellipsis: true,
      render: (address) => (
        <Tooltip title={address}>
          <div className="address-cell">{address}</div>
        </Tooltip>
      )
    },
    {
      ...ActionColumn(handleEditData, handleDelete),
      fixed: "right",
    },
  ];

  return (
    <>
      <Table
        columns={columns}
        dataSource={suppliers}
        rowKey="id"
        loading={loading}
        pagination={false}
        scroll={{ x: "max-content" }}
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
          onChange={handlePageSizeChange}
        >
          <Select.Option value={5}>5 hàng</Select.Option>
          <Select.Option value={10}>10 hàng</Select.Option>
          <Select.Option value={20}>20 hàng</Select.Option>
          <Select.Option value={50}>50 hàng</Select.Option>
        </Select>
      </div>
    </>
  );
};

export default SuppliersTable;
