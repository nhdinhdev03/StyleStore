import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { Modal, Form, Select } from "components/ui/shadcn";
import { toast as message } from "components/ui/Toast";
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
import useClientPagination from "hooks/useClientPagination";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import { normalizeVietnamese } from "utils/vietnameseSearch";
import { getFriendlyApiError } from "utils/networkStatus";

const Suppliers = () => {
  const isMobile = useIsMobileViewport(768);
  const [editSupplier, setEditSupplier] = useState(null);
  const [mobileDetailSupplier, setMobileDetailSupplier] = useState(null);
  const [searchInput, setSearchInput] = useState("");
  const deferredSearch = useDeferredValue(searchInput);
  const [allSuppliers, setAllSuppliers] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [contactFilter, setContactFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("ID_DESC");
  const [form] = Form.useForm();

  const fetchAllSuppliers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await suppliersApi.getAll();
      const raw = Array.isArray(res?.data) ? res.data : [];
      setAllSuppliers(
        raw.map((s) => ({
          ...s,
          _searchIndex: normalizeVietnamese(
            `${s?.id ?? ""} ${s?.name ?? ""} ${s?.phoneNumber ?? ""} ${s?.email ?? ""} ${s?.address ?? ""}`
          ),
        }))
      );
    } catch (err) {
      if (!err?.isNetworkError) {
        message.error(getFriendlyApiError(err, "Không thể tải danh sách nhà cung cấp."));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllSuppliers();
  }, [fetchAllSuppliers]);

  const globalStats = useMemo(
    () => ({
      total: allSuppliers.length,
      withPhone: allSuppliers.filter((s) => Boolean(s?.phoneNumber?.trim())).length,
      withEmail: allSuppliers.filter((s) => Boolean(s?.email?.trim())).length,
    }),
    [allSuppliers]
  );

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
      await fetchAllSuppliers();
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
      await fetchAllSuppliers();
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

  const activeFilterCount =
    (contactFilter !== "ALL" ? 1 : 0) + (sortBy !== "ID_DESC" ? 1 : 0);

  const displayedSuppliers = useMemo(() => {
    const needle = normalizeVietnamese(deferredSearch);
    let list = needle
      ? allSuppliers.filter((s) => s._searchIndex.includes(needle))
      : allSuppliers;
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
  }, [allSuppliers, deferredSearch, contactFilter, sortBy]);

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    handlePageSizeChange,
    totalItems,
    totalPages,
    paginatedData,
    resetPage,
  } = useClientPagination(displayedSuppliers, 10);

  const handleSearchChange = (value) => {
    setSearchInput(value);
    resetPage();
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setContactFilter("ALL");
    setSortBy("ID_DESC");
    resetPage();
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
          loading={loading && allSuppliers.length === 0}
          items={[
            {
              key: "total",
              label: "Tổng nhà cung cấp",
              value: globalStats.total,
              hint: "Toàn bộ đối tác nhập kho",
              icon: Truck,
              tone: "neutral",
            },
            {
              key: "phone",
              label: "Có SĐT liên hệ",
              value: globalStats.withPhone,
              hint: "Thống kê toàn bộ nhà cung cấp",
              icon: Phone,
              tone: "blue",
            },
            {
              key: "email",
              label: "Có email liên hệ",
              value: globalStats.withEmail,
              hint: "Thống kê toàn bộ nhà cung cấp",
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
              onChange={(val) => {
                setContactFilter(val);
                resetPage();
              }}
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
          onSortChange={(val) => {
            setSortBy(val);
            resetPage();
          }}
          sortOptions={[
            { value: "ID_DESC", label: "Mới nhất" },
            { value: "ID_ASC", label: "Cũ nhất" },
            { value: "NAME_ASC", label: "Tên A → Z" },
            { value: "NAME_DESC", label: "Tên Z → A" },
          ]}
          activeFilterCount={activeFilterCount}
          onResetFilters={handleResetFilters}
          resultText={
            activeFilterCount > 0 || searchInput.trim()
              ? `Tìm thấy ${displayedSuppliers.length} / ${allSuppliers.length} nhà cung cấp phù hợp`
              : null
          }
          onRefresh={fetchAllSuppliers}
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
            items={paginatedData}
            loading={loading}
            emptyText="Không có nhà cung cấp nào phù hợp."
            hint="Chạm vào nhà cung cấp để xem liên hệ, chỉnh sửa hoặc xóa."
            onItemClick={setMobileDetailSupplier}
            renderLeading={() => (
              <div className="w-10 h-10 rounded-lg bg-[#f4f4f5] border border-[#e4e4e7] flex items-center justify-center shrink-0">
                <Truck className="w-4 h-4 text-[#09090b]" aria-hidden="true" />
              </div>
            )}
            renderTitle={(item) => item.name}
            renderSubtitle={(item) =>
              `#${item.id}${item.phoneNumber ? ` · ${item.phoneNumber}` : ""}`
            }
            renderMeta={(item) =>
              item.email ? (
                <span className="text-[11px] text-[#71717a] truncate max-w-[220px]">
                  {item.email}
                </span>
              ) : null
            }
          />
        ) : (
          <SuppliersTable
            loading={loading}
            suppliers={paginatedData}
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
