import React from 'react';
import { Table, Tooltip, Input } from "components/ui/shadcn";
import { Search as SearchOutlined } from "lucide-react";
import ActionColumn from '../tableColumns/ActionColumn';
import { matchesVietnamese } from 'utils/vietnameseSearch';

const CategoryTable = ({ categories, loading, handleEditData, handleDelete }) => {
  const columns = [
    {
      title: "ID",
      dataIndex: "id",
      key: "id",
      width: 76,
      sorter: (a, b) => Number(a?.id || 0) - Number(b?.id || 0),
      render: (id) => <span className="font-mono font-semibold text-[#52525b]">#{id}</span>,
    },
    {
      title: "Tên danh mục",
      dataIndex: "name",
      key: "name",
      width: 240,
      sorter: (a, b) => (a?.name || "").localeCompare(b?.name || ""),
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
        <div className="p-2 flex flex-col gap-2 w-[210px]">
          <Input
            placeholder="Tìm danh mục"
            value={selectedKeys[0]}
            onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
            onPressEnter={() => confirm()}
            allowClear
          />
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => {
                clearFilters?.();
                confirm();
              }}
              className="px-2.5 py-1 rounded text-[12px] border border-[#e4e4e7] bg-white text-[#52525b] cursor-pointer"
            >
              Đặt lại
            </button>
            <button
              type="button"
              onClick={() => confirm()}
              className="px-2.5 py-1 rounded text-[12px] border-0 bg-[#18181b] text-white font-semibold cursor-pointer"
            >
              Lọc
            </button>
          </div>
        </div>
      ),
      filterIcon: (filtered) => (
        <SearchOutlined style={{ color: filtered ? "var(--ss-accent)" : undefined }} />
      ),
      onFilter: (value, record) => matchesVietnamese(value, record.name),
      render: (text) => (
        <Tooltip title={text || "Không có tên danh mục"} placement="top">
          <span className="ellipsis-text font-semibold text-[#09090b]">
            {text?.length > 35
              ? `${text.substring(0, 35)}...`
              : text || "Không có tên danh mục"}
          </span>
        </Tooltip>
      ),
    },
    {
      title: "Mô tả danh mục",
      dataIndex: "description",
      key: "description",
      width: 290,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
        <div className="p-2 flex flex-col gap-2 w-[210px]">
          <Input
            placeholder="Tìm mô tả"
            value={selectedKeys[0]}
            onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
            onPressEnter={() => confirm()}
            allowClear
          />
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => {
                clearFilters?.();
                confirm();
              }}
              className="px-2.5 py-1 rounded text-[12px] border border-[#e4e4e7] bg-white text-[#52525b] cursor-pointer"
            >
              Đặt lại
            </button>
            <button
              type="button"
              onClick={() => confirm()}
              className="px-2.5 py-1 rounded text-[12px] border-0 bg-[#18181b] text-white font-semibold cursor-pointer"
            >
              Lọc
            </button>
          </div>
        </div>
      ),
      filterIcon: (filtered) => (
        <SearchOutlined style={{ color: filtered ? "var(--ss-accent)" : undefined }} />
      ),
      onFilter: (value, record) => matchesVietnamese(value, record.description),
      render: (text) => (
        <Tooltip title={text || "Không có mô tả"} placement="top">
          <span className="ellipsis-text">
            {text?.length > 50 ? `${text.substring(0, 50)}...` : text || "Không có mô tả"}
          </span>
        </Tooltip>
      ),
    },
    {
      ...ActionColumn(handleEditData, handleDelete),
      fixed: "right",
    },
  ];

  return (
    <div className="table-container">
      <Table
        pagination={false}
        columns={columns}
        loading={loading}
        scroll={{ x: 740 }}
        dataSource={categories.map((categorie) => ({
          ...categorie,
          key: categorie.id,
        }))}
        bordered
      />
    </div>
  );
};

export default CategoryTable;
