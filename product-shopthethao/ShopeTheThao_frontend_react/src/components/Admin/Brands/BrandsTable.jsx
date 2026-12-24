import React from "react";
import { Table } from "components/ui/shadcn";

const BrandsTable = ({ brands, loading, columns }) => {
  return (
    <div className="table-container">
      <Table
        pagination={false}
        columns={columns}
        loading={loading}
        scroll={{ x: 860 }}
        dataSource={brands.map((brand) => ({ ...brand, key: brand.id }))}
      />
    </div>
  );
};

export default BrandsTable;
