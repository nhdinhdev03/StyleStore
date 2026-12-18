import React, { useEffect, useRef, useState } from "react";
import TrashShortcutButton from "components/Admin/common/TrashShortcutButton";
import { message, Button, Form, Row, Col, Input, Tag } from "antd";
import { PlusOutlined, SearchOutlined, ReloadOutlined } from "@ant-design/icons";

import brandsApi from "api/Admin/Brands/Brands";
import ActionColumn from "components/Admin/tableColumns/ActionColumn";
import { AdminPaginationBar, BrandsModal, BrandsTable } from "components/Admin";
import "./brands.scss";

const Brands = () => {
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const totalPages = totalItems > 0 ? Math.ceil(totalItems / pageSize) : 1;

  const [searchInput, setSearchInput] = useState("");
  const [searchText, setSearchText] = useState("");
  const [brands, setBrands] = useState([]);
  const [open, setOpen] = useState(false);
  const [editBrand, setEditBrand] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [form] = Form.useForm();
  const debounceRef = useRef(null);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const getList = async () => {
      setLoading(true);
      try {
        const res = await brandsApi.getByPage(currentPage, pageSize, searchText);
        if (isMounted) {
          setBrands(Array.isArray(res?.data) ? res.data : []);
          setTotalItems(Number(res?.totalItems || 0));
        }
      } catch (error) {
        if (isMounted) {
          message.error("Không thể tải danh sách thương hiệu từ máy chủ.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    getList();
    return () => {
      isMounted = false;
    };
  }, [currentPage, pageSize, searchText, refreshTick]);

  const handleAddNew = () => {
    setEditBrand(null);
    form.resetFields();
    setOpen(true);
  };

  const handleEditData = (brand) => {
    setEditBrand(brand);
    form.setFieldsValue(brand);
    setOpen(true);
  };

  const handleDelete = async (id) => {
    try {
      await brandsApi.delete(id);
      message.success("Xóa thương hiệu thành công!");
      setRefreshTick((t) => t + 1);
    } catch (error) {
      const serverMsg =
        typeof error?.response?.data === "string"
          ? error.response.data
          : error?.response?.data?.message;
      message.error(serverMsg || "Không thể xóa thương hiệu này!");
    }
  };

  const handleModalCancel = () => {
    setOpen(false);
    form.resetFields();
    setEditBrand(null);
  };

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        ...values,
        name: values.name?.trim(),
        phoneNumber: values.phoneNumber?.trim().replace(/\s+/g, ""),
        email: values.email?.trim(),
        address: values.address?.trim(),
      };
      if (editBrand) {
        await brandsApi.update(editBrand.id, payload);
        message.success("Cập nhật thương hiệu thành công!");
      } else {
        await brandsApi.create(payload);
        message.success("Thêm thương hiệu thành công!");
      }
      setRefreshTick((t) => t + 1);
      setOpen(false);
      form.resetFields();
      setEditBrand(null);
    } catch (error) {
      if (error?.errorFields) return;
      const serverMsg =
        typeof error?.response?.data === "string"
          ? error.response.data
          : error?.response?.data?.message;
      message.error(serverMsg || "Lỗi khi lưu thương hiệu!");
    }
  };

  const handlePageSizeChange = (value) => {
    setPageSize(value);
    setCurrentPage(1);
  };

  const handleSearchChange = (value) => {
    setSearchInput(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setSearchText(value.trim());
      setCurrentPage(1);
    }, 300);
  };

  const columns = [
    {
      title: "ID",
      dataIndex: "id",
      key: "id",
      width: 78,
      render: (id) => <span className="font-mono font-semibold">#{id}</span>,
    },
    {
      title: "Tên thương hiệu",
      dataIndex: "name",
      key: "name",
      render: (name) => <span className="font-semibold text-ink">{name}</span>,
    },
    {
      title: "Số điện thoại",
      dataIndex: "phoneNumber",
      key: "phoneNumber",
      render: (phone) => <span className="font-mono">{phone || "—"}</span>,
    },
    {
      title: "Email đối tác",
      dataIndex: "email",
      key: "email",
      render: (email) => email || "—",
    },
    {
      title: "Quốc gia / Trụ sở",
      dataIndex: "address",
      key: "address",
      render: (addr) =>
        addr ? <Tag style={{ borderRadius: 4 }}>{addr}</Tag> : "—",
    },
    ActionColumn(handleEditData, handleDelete),
  ];

  return (
    <div className="brands-page">
      <div className="content-wrapper">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div>
            <h2 className="page-title" style={{ marginBottom: 4 }}>
              Quản lý Thương hiệu
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "#71717a" }}>
              Tổng cộng <strong>{totalItems}</strong> thương hiệu chính hãng đang đồng bộ trên cửa hàng & kho
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <TrashShortcutButton module="BRANDS" />
            <Button
              icon={<ReloadOutlined />}
              onClick={() => setRefreshTick((t) => t + 1)}
            >
              Làm mới
            </Button>
          </div>
        </div>

        <Row gutter={[16, 16]} className="header-actions">
          <Col xs={24} sm={14} md={16} lg={18}>
            <Input
              placeholder="Tìm kiếm thương hiệu theo ID, tên, số điện thoại, email, quốc gia..."
              prefix={<SearchOutlined />}
              className="search-input"
              value={searchInput}
              onChange={(e) => handleSearchChange(e.target.value)}
              allowClear
            />
          </Col>
          <Col xs={24} sm={10} md={8} lg={6} className="add-button-container">
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleAddNew}
              className="add-btn"
            >
              Thêm Thương hiệu
            </Button>
          </Col>
        </Row>

        <div className="table-container">
          <BrandsTable brands={brands} loading={loading} columns={columns} />
        </div>

        <BrandsModal
          open={open}
          editBrand={editBrand}
          handleModalCancel={handleModalCancel}
          handleModalOk={handleModalOk}
          form={form}
        />

        <AdminPaginationBar
          totalPages={totalPages}
          totalItems={totalItems}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          pageSize={pageSize}
          handlePageSizeChange={handlePageSizeChange}
          itemLabel="thương hiệu"
        />
      </div>
    </div>
  );
};

export default Brands;
