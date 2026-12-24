import React from "react";
import { Table, Input } from "components/ui/shadcn";
import ActionColumn from "components/Admin/tableColumns/ActionColumn";
import { Search as SearchOutlined } from "lucide-react";
import { matchesVietnamese } from "utils/vietnameseSearch";

const SizeTable = ({
  sizeData,
  handleEditData,
  handleDelete,
  loading = false
}) => {

  const columns = [
    {
      title: "Mã số",
      dataIndex: "id",
      key: "id",
      sorter: (a, b) => a.id - b.id,
      width: 90,
    },
    {
      title: "Tên kích thước",
      dataIndex: "name",
      key: "name",
      sorter: (a, b) => (a.name || "").localeCompare(b.name || ""),
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
        <div className="p-2 flex flex-col gap-2 w-[210px]">
          <Input
            placeholder="Tìm kích thước"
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
      width: 220,
    },
    {
      title: "Thứ tự hiển thị",
      dataIndex: "sortOrder",
      key: "sortOrder",
      width: 170,
      sorter: (a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0),
      render: (val) => (
        <span className="font-mono font-semibold tabular-nums">
          {val ?? 0}
        </span>
      ),
    },
    {
      ...ActionColumn(handleEditData, handleDelete),
      fixed: "right",
    }
  ];

  return (
    <div className="size-table-container">

      <Table
        columns={columns}
        dataSource={sizeData.map((size) => ({ ...size, key: size.id }))}
        loading={loading}
        scroll={{ x: 640 }}
        pagination={false}
        bordered
      />
    </div>
  );
};


export default SizeTable;
