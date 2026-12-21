import React, { useEffect, useMemo, useRef, useState } from "react";
import { message, Modal, Form, Select } from "antd";
import { Pencil, Truck, Phone, Mail } from "lucide-react";
import { suppliersApi } from "api/Admin";
import "./suppliers.scss";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
  SupplierForm,
  SuppliersTable,
} from "components/Admin";
import AdminModalTitle from "components/Admin/common/AdminModalTitle";
import AdminStatStrip from "components/Admin/common/AdminStatStrip";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";

const Suppliers = () => {
  const isMobile = useIsMobileViewport(768);
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [editSupplier, setEditSupplier] = useState(null);
  const [mobileDetailSupplier, setMobileDetailSupplier] = useState(null);
  const [searchInput, setSearchInput] = useState("");
  const [searchText, setSearchText] = useState("");
  const [suppliers, setSuppliers] = useState([]);
  const [open, setOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [contactFilter, setContactFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("ID_DESC");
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
    if (submitting) return;
    try {
      const values = await form.validateFields();
      const payload = {
        ...values,
        name: values.name?.trim(),
        phoneNumber: values.phoneNumber?.trim().replace(/\s+/g, ""),
        email: values.email?.trim(),
        address: values.address?.trim(),
      };
      setSubmitting(true);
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
    } finally {
      setSubmitting(false);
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

  const activeFilterCount =
    (contactFilter !== "ALL" ? 1 : 0) + (sortBy !== "ID_DESC" ? 1 : 0);

  const displayedSuppliers = useMemo(() => {
    let list = suppliers;
    if (contactFilter === "FULL") {
      list = list.filter((s) => Boolean(s?.phoneNumber?.trim()) && Boolean(s?.email?.trim()));
    } else if (contactFilter === "MISSING") {
      list = list.filter((s) => !s?.phoneNumber?.trim() || !s?.email?.trim());
    }
    return [...list].sort((a, b) => {
      if (sortBy === "ID_ASC") return Number(a?.id || 0) - Number(b?.id || 0);
      if (sortBy === "NAME_ASC") return (a?.name || "").localeCompare(b?.name || "", "vi");
      if (sortBy === "NAME_DESC") return (b?.name || "").localeCompare(a?.name || "", "vi");
      return Number(b?.id || 0) - Number(a?.id || 0);
    });
  }, [suppliers, contactFilter, sortBy]);

  const handleResetFilters = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setSearchInput("");
    setSearchText("");
    setContactFilter("ALL");
    setSortBy("ID_DESC");
    setCurrentPage(1);
  };

  return (
    <div className="suppliers-page">
      <div className="content-wrapper">
        <div className="mb-3">
          <h2 className="page-title" style={{ marginBottom: 4 }}>
            Quản lý Nhà cung cấp
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: "#71717a" }}>
            Tổng cộng <strong>{totalItems}</strong> đối tác cung ứng hàng hóa trong hệ thống
          </p>
        </div>

        <AdminStatStrip
          loading={loading && suppliers.length === 0}
          items={[
            {
              key: "total",
              label: "Tổng nhà cung cấp",
              value: totalItems,
              hint: "Đối tác nhập kho chính thức",
              icon: Truck,
              tone: "neutral",
            },
            {
              key: "phone",
              label: "Có SĐT liên hệ",
              value: suppliers.filter((s) => Boolean(s?.phoneNumber)).length,
              hint: "Tính trên trang hiện tại",
              icon: Phone,
              tone: "blue",
            },
            {
              key: "email",
              label: "Có email liên hệ",
              value: suppliers.filter((s) => Boolean(s?.email)).length,
              hint: "Tính trên trang hiện tại",
              icon: Mail,
              tone: "green",
            },
          ]}
        />

        <AdminPageToolbar
          searchValue={searchInput}
          onSearchChange={handleSearchChange}
          searchPlaceholder="Tìm theo ID, tên nhà cung cấp, email, SĐT, địa chỉ..."
          extra={
            <Select
              value={contactFilter}
              onChange={setContactFilter}
              className="w-full sm:w-[175px] !h-[42px]"
              aria-label="Lọc theo thông tin liên hệ"
              options={[
                { value: "ALL", label: "Tất cả liên hệ" },
                { value: "FULL", label: "Đủ SĐT & Email" },
                { value: "MISSING", label: "Thiếu thông tin" },
              ]}
            />
          }
          sortValue={sortBy}
          onSortChange={setSortBy}
          sortOptions={[
            { value: "ID_DESC", label: "Mới nhất" },
            { value: "ID_ASC", label: "Cũ nhất" },
            { value: "NAME_ASC", label: "Tên A → Z" },
            { value: "NAME_DESC", label: "Tên Z → A" },
          ]}
          activeFilterCount={activeFilterCount}
          onResetFilters={handleResetFilters}
          resultText={
            activeFilterCount > 0 || searchText
              ? `Hiển thị ${displayedSuppliers.length} / ${suppliers.length} nhà cung cấp trên trang này`
              : null
          }
          onRefresh={() => setRefreshTick((t) => t + 1)}
          refreshLoading={loading}
          actionLabel="Thêm nhà cung cấp"
          onAction={handleAddNew}
        />

        <Modal
          title={
            <AdminModalTitle
              icon={editSupplier ? Pencil : Truck}
              tone={editSupplier ? "edit" : "primary"}
              title={
                editSupplier ? "Cập nhật nhà cung cấp" : "Thêm nhà cung cấp mới"
              }
              subtitle={
                editSupplier
                  ? `Đang chỉnh sửa #${editSupplier.id} · ${editSupplier.name || ""}`
                  : "Đối tác cung ứng hàng hóa cho phiếu nhập kho"
              }
            />
          }
          open={open}
          onOk={handleModalOk}
          onCancel={submitting ? undefined : handleModalCancel}
          okText={editSupplier ? "Lưu thay đổi" : "Thêm nhà cung cấp"}
          cancelText="Hủy"
          confirmLoading={submitting}
          maskClosable={!submitting}
          destroyOnClose
          centered
          width={580}
        >
          <SupplierForm form={form} onFinish={handleModalOk} />
        </Modal>

        {isMobile ? (
          <AdminMobileList
            items={displayedSuppliers}
            loading={loading}
            emptyText="Không có nhà cung cấp nào phù hợp."
            hint="Chạm vào nhà cung cấp để xem liên hệ, chỉnh sửa hoặc xóa."
            onItemClick={setMobileDetailSupplier}
            renderLeading={() => (
              <div className="w-10 h-10 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center shrink-0">
                <Truck className="w-4 h-4 text-[#0B1324]" aria-hidden="true" />
              </div>
            )}
            renderTitle={(item) => item.name}
            renderSubtitle={(item) =>
              `#${item.id}${item.phoneNumber ? ` · ${item.phoneNumber}` : ""}`
            }
            renderMeta={(item) =>
              item.email ? (
                <span className="text-[11px] text-[#64748B] truncate max-w-[220px]">
                  {item.email}
                </span>
              ) : null
            }
          />
        ) : (
          <SuppliersTable
            loading={loading}
            suppliers={displayedSuppliers}
            handleEditData={handleEditData}
            handleDelete={handleDelete}
            showPagination={false}
          />
        )}

        <AdminMobileSheet
          open={Boolean(mobileDetailSupplier)}
          onClose={() => setMobileDetailSupplier(null)}
          code={mobileDetailSupplier?.id}
          badge={{ label: "Nhà cung cấp", color: "cyan" }}
          title={mobileDetailSupplier?.name}
          subtitle={mobileDetailSupplier?.email || undefined}
          fields={[
            { label: "Mã NCC", value: mobileDetailSupplier?.id ? `#${mobileDetailSupplier.id}` : "—", mono: true },
            { label: "Số điện thoại", value: mobileDetailSupplier?.phoneNumber || "—", mono: true },
            { label: "Email", value: mobileDetailSupplier?.email || "—", fullWidth: true },
            { label: "Địa chỉ", value: mobileDetailSupplier?.address || "—", fullWidth: true },
          ]}
          onEdit={mobileDetailSupplier ? () => handleEditData(mobileDetailSupplier) : null}
          onDelete={mobileDetailSupplier ? () => handleDelete(mobileDetailSupplier.id) : null}
          deleteTitle={`Xóa nhà cung cấp "${mobileDetailSupplier?.name}"?`}
        />

        <AdminPaginationBar
          totalPages={totalPages}
          totalItems={totalItems}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          pageSize={pageSize}
          handlePageSizeChange={handlePageSizeChange}
          itemLabel="nhà cung cấp"
        />
      </div>
    </div>
  );
};

export default Suppliers;
