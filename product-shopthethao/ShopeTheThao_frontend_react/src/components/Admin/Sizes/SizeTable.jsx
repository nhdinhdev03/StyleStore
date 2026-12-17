import React from "react";
import { Table, Input } from "antd";
import ActionColumn from "components/Admin/tableColumns/ActionColumn";
import PropTypes from "prop-types";
import { SearchOutlined } from "@ant-design/icons";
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
      width: "15%",
    },
    {
      title: "Tên kích thước",
      dataIndex: "name",
      key: "name",
      sorter: (a, b) => (a.name || "").localeCompare(b.name || ""),
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm }) => (
        <div style={{ padding: 8 }}>
          <Input
            placeholder="Tìm kích thước"
            value={selectedKeys[0]}
            onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
            onPressEnter={() => confirm()}
            style={{ width: 188, marginBottom: 8, display: 'block' }}
          />
        </div>
      ),
      filterIcon: (filtered) => (
        <SearchOutlined style={{ color: filtered ? '#b83b23' : undefined }} />
      ),
      onFilter: (value, record) => matchesVietnamese(value, record.name),
      width: "30%",
    },
    {
      title: "Thứ tự hiển thị",
      dataIndex: "sortOrder",
      key: "sortOrder",
      width: "30%",
      sorter: (a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0),
      render: (val) => (
        <span className="font-mono font-semibold tabular-nums">
          {val ?? 0}
        </span>
      ),
    },
    {
      ...ActionColumn(handleEditData, handleDelete),
      title: "Thao tác",
      width: "25%",
      fixed: 'right'
    }
  ];

  
SizeTable.propTypes = {
  sizeData: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.number.isRequired,
      name: PropTypes.string.isRequired,
      sortOrder: PropTypes.number
      
    })
  ).isRequired,
  handleEditData: PropTypes.func.isRequired,
  handleDelete: PropTypes.func.isRequired,
  loading: PropTypes.bool,
};

  return (
    <div className="size-table-container">

      <Table
        columns={columns}
        dataSource={sizeData.map((size) => ({ ...size, key: size.id }))}
        loading={loading}
        scroll={{ x: 800 }}
        pagination={false}
        bordered
      />
    </div>
  );
};


export default SizeTable;
