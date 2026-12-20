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
      width: 78,
      sorter: (a, b) => Number(a?.id || 0) - Number(b?.id || 0),
      render: (id) => <span className="font-mono font-semibold text-[#475569]">#{id}</span>
    },
    {
      title: 'Tên nhà cung cấp',
      dataIndex: 'name',
      key: 'name',
      width: 210,
      sorter: (a, b) => (a?.name || '').localeCompare(b?.name || ''),
      render: (name) => (
        <Tooltip title={name}>
          <div className="name-cell font-semibold text-[#0B1324]">{name || '—'}</div>
        </Tooltip>
      )
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
      width: 210,
      render: (email) =>
        email ? (
          <Tooltip title={email}>
            <a
              href={`mailto:${email}`}
              className="email-cell whitespace-nowrap truncate block text-[#334155] hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              {email}
            </a>
          </Tooltip>
        ) : (
          '—'
        )
    },
    {
      title: 'Số điện thoại',
      dataIndex: 'phoneNumber',
      key: 'phoneNumber',
      width: 136,
      render: (phone) =>
        phone ? (
          <a
            href={`tel:${phone}`}
            className="font-mono whitespace-nowrap text-[#0B1324] hover:underline"
            onClick={(e) => e.stopPropagation()}
          >
            {phone}
          </a>
        ) : (
          '—'
        ),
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
