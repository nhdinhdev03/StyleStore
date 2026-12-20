import React from 'react';
import { Table, Tooltip } from 'antd';
import ActionColumn from 'components/Admin/tableColumns/ActionColumn';
import AdminPaginationBar from 'components/Admin/common/AdminPaginationBar';

const SuppliersTable = ({
  loading,
  suppliers,
  handleEditData,
  handleDelete,
  totalPages,
  totalItems,
  currentPage,
  setCurrentPage,
  pageSize,
  handlePageSizeChange,
  showPagination = true,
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
      width: 205,
      render: (email) => (
        <Tooltip title={email}>
          <div className="email-cell whitespace-nowrap truncate">{email}</div>
        </Tooltip>
      )
    },
    {
      title: 'Số điện thoại',
      dataIndex: 'phoneNumber',
      key: 'phoneNumber',
      width: 130,
      render: (phone) => <span className="font-mono whitespace-nowrap">{phone}</span>,
    },
    {
      title: 'Địa chỉ',
      dataIndex: 'address',
      key: 'address',
      width: 240,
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
      <div className="table-container">
        <Table
          columns={columns}
          dataSource={suppliers}
          rowKey="id"
          loading={loading}
          pagination={false}
          scroll={{ x: 960 }}
        />
      </div>
      {showPagination && (
        <AdminPaginationBar
          totalPages={totalPages}
          totalItems={totalItems}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          pageSize={pageSize}
          handlePageSizeChange={handlePageSizeChange}
          itemLabel="nhà cung cấp"
        />
      )}
    </>
  );
};

export default SuppliersTable;
