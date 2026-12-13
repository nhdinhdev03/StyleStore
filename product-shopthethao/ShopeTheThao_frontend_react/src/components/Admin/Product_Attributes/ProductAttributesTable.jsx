import React from "react";
import { Table } from "antd";
import ActionColumn from "../tableColumns/ActionColumn";

const ProductAttributesTable = ({
  productattributes,
  loading,
  handleEditData,
  handleDelete
}) => {
  const columns = [
    {
      title: "ID",
      dataIndex: "id",
      key: "id",
      width: "10%",
      sorter: (a, b) => a.id - b.id,
    },
    {
      title: "Tên thuộc tính sản phẩm",
      dataIndex: "name",
      key: "name",
      width: "70%",
      sorter: (a, b) => (a.name || "").localeCompare(b.name || ""),
    },
    {
      ...ActionColumn(handleEditData, handleDelete),
      title: "Thao tác",
      width: "20%",
      fixed: 'right',
    },
  ];

  return (
    <div className="table-container">
      <Table
        pagination={false}
        columns={columns}
        loading={loading}
        scroll={{ x: "max-content" }}
        dataSource={productattributes.map((attr) => ({
          ...attr,
          key: attr.id,
        }))}
        className="responsive-table"
        bordered
      />
    </div>
  );
};

export default ProductAttributesTable;
