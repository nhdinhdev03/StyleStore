import React, { useEffect, useRef, useState } from "react";
import TrashShortcutButton from "components/Admin/common/TrashShortcutButton";
import { Button, message, Modal, Form, Row, Col, Input } from "antd";
import { PlusOutlined, SearchOutlined, ReloadOutlined } from "@ant-design/icons";
import { suppliersApi } from "api/Admin";
import "./suppliers.scss";
import { SupplierForm, SuppliersTable } from "components/Admin";

const Suppliers = () => {
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [editSupplier, setEditSupplier] = useState(null);
  const [searchInput, setSearchInput] = useState("");
  const [searchText, setSearchText] = useState("");
  const [suppliers, setSuppliers] = useState([]);
  const [open, setOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  const debounceRef = useRef(null);

  const totalPages = totalItems > 0 ? Math.ceil(totalItems / pageSize) : 1;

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
        const res = await suppliersApi.getByPage(currentPage, pageSize, searchText);
        if (isMounted) {
          setSuppliers(Array.isArray(res?.data) ? res.data : []);
          setTotalItems(Number(res?.totalItems || 0));
        }
      } catch (error) {
        if (isMounted) {
          message.error("Không thể tải danh sách nhà cung cấp từ máy chủ.");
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
    setEditSupplier(null);
    form.resetFields();
    setOpen(true);
  };

  const handleEditData = (supplier) => {
    setEditSupplier(supplier);
    form.setFieldsValue(supplier);
    setOpen(true);
  };

  const handleDelete = async (id) => {
    try {
      await suppliersApi.delete(id);
      message.success("Xóa nhà cung cấp thành công!");
      setRefreshTick((t) => t + 1);
    } catch (error) {
      const serverMsg =
        typeof error?.response?.data === "string"
          ? error.response.data
          : error?.response?.data?.message;
      message.error(serverMsg || "Không thể xóa nhà cung cấp này!");
    }
  };

  const handleModalCancel = () => {
    setOpen(false);
    form.resetFields();
    setEditSupplier(null);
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
      if (editSupplier) {
        await suppliersApi.update(editSupplier.id, payload);
        message.success("Cập nhật nhà cung cấp thành công!");
      } else {
        await suppliersApi.create(payload);
        message.success("Thêm nhà cung cấp thành công!");
      }
      setOpen(false);
      form.resetFields();
      setEditSupplier(null);
      setRefreshTick((t) => t + 1);
    } catch (error) {
      if (error?.errorFields) return;
      const serverMsg =
        typeof error?.response?.data === "string"
          ? error.response.data
          : error?.response?.data?.message;
      message.error(serverMsg || "Lỗi khi lưu nhà cung cấp!");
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

  return (
    <div className="suppliers-page">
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
              Quản lý Nhà cung cấp
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "#71717a" }}>
              Tổng cộng <strong>{totalItems}</strong> đối tác cung ứng hàng hóa trong hệ thống
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <TrashShortcutButton module="SUPPLIERS" />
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
              placeholder="Tìm kiếm theo ID, tên nhà cung cấp, email, điện thoại, địa chỉ..."
              prefix={<SearchOutlined />}
              className="search-input"
              onChange={(e) => handleSearchChange(e.target.value)}
              value={searchInput}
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
              Thêm Nhà cung cấp
            </Button>
          </Col>
        </Row>

        <Modal
          title={
            <div className="text-center text-lg font-display font-bold text-ink">
              {editSupplier ? "Cập nhật nhà cung cấp" : "Thêm nhà cung cấp mới"}
            </div>
          }
          open={open}
          onOk={handleModalOk}
          onCancel={handleModalCancel}
          okText={editSupplier ? "Lưu thay đổi" : "Thêm nhà cung cấp"}
          cancelText="Hủy"
          centered
          width={680}
        >
          <SupplierForm form={form} />
        </Modal>

        <div className="table-container">
          <SuppliersTable
            loading={loading}
            suppliers={suppliers}
            handleEditData={handleEditData}
            handleDelete={handleDelete}
            totalPages={totalPages}
            totalItems={totalItems}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            pageSize={pageSize}
            handlePageSizeChange={handlePageSizeChange}
          />
        </div>
      </div>
    </div>
  );
};

export default Suppliers;
