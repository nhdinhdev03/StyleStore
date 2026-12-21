import React, { useMemo, useState } from "react";
import { Form } from "antd";
import { Ruler, ArrowUpDown, Layers } from "lucide-react";
import { useSizeManagement } from "hooks/useSizeManagement";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import "./size.scss";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
  SizeModal,
  SizeTable,
} from "components/Admin";
import AdminStatStrip from "components/Admin/common/AdminStatStrip";

const Sizes = () => {
  const isMobile = useIsMobileViewport(768);
  const [open, setOpen] = useState(false);
  const [editSize, setEditSize] = useState(null);
  const [mobileDetailSize, setMobileDetailSize] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [sortBy, setSortBy] = useState("ORDER_ASC");
  const [form] = Form.useForm();

  const {
    size,
    loading,
    totalItems,
    totalPages,
    currentPage,
    pageSize,
    setCurrentPage,
    handlePageSizeChange,
    createSize,
    updateSize,
    deleteSize,
    searchText,
    handleSearch,
    refetch,
  } = useSizeManagement();

  const handleModalOk = async () => {
    if (submitting) return;
    try {
      const values = await form.validateFields();
      const payload = {
        ...values,
        name: values.name?.trim(),
        sortOrder: Number(values.sortOrder ?? 0),
      };
      setSubmitting(true);
      const success = editSize
        ? await updateSize(editSize.id, payload)
        : await createSize(payload);

      if (success) {
        setOpen(false);
        form.resetFields();
        setEditSize(null);
      }
    } catch (error) {
      // Form validation error will be handled by antd
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditData = (category) => {
    setEditSize(category);
    form.setFieldsValue(category);
    setOpen(true);
  };

  const activeFilterCount = sortBy !== "ORDER_ASC" ? 1 : 0;

  const displayedSizes = useMemo(() => {
    return [...size].sort((a, b) => {
      if (sortBy === "ORDER_DESC") return Number(b?.sortOrder ?? 0) - Number(a?.sortOrder ?? 0);
      if (sortBy === "NAME_ASC") return (a?.name || "").localeCompare(b?.name || "", "vi", { numeric: true });
      if (sortBy === "ID_DESC") return Number(b?.id || 0) - Number(a?.id || 0);
      if (sortBy === "ID_ASC") return Number(a?.id || 0) - Number(b?.id || 0);
      return Number(a?.sortOrder ?? 0) - Number(b?.sortOrder ?? 0);
    });
  }, [size, sortBy]);

  const handleResetFilters = () => {
    handleSearch("");
    setSortBy("ORDER_ASC");
  };

  return (
    <div className="size-page">
      <div className="content-wrapper">
        <div className="header-container">
          <h2 className="page-title">Quản lý kích thước sản phẩm</h2>
        </div>

        <AdminStatStrip
          loading={loading && size.length === 0}
          items={[
            {
              key: "total",
              label: "Tổng kích thước",
              value: totalItems,
              hint: "Sẵn dùng cho biến thể sản phẩm",
              icon: Ruler,
              tone: "neutral",
            },
            {
              key: "maxOrder",
              label: "Thứ tự cao nhất",
              value:
                size.length > 0
                  ? Math.max(...size.map((s) => Number(s?.sortOrder ?? 0)))
                  : 0,
              hint: "Tính trên trang hiện tại",
              icon: ArrowUpDown,
              tone: "blue",
            },
            {
              key: "page",
              label: "Hiển thị trang này",
              value: size.length,
              hint: `Trang ${currentPage} / ${totalPages}`,
              icon: Layers,
              tone: "green",
            },
          ]}
        />

        <AdminPageToolbar
          searchValue={searchText}
          onSearchChange={handleSearch}
          searchPlaceholder="Tìm kiếm theo ID hoặc tên kích thước..."
          sortValue={sortBy}
          onSortChange={setSortBy}
          sortOptions={[
            { value: "ORDER_ASC", label: "Thứ tự tăng dần" },
            { value: "ORDER_DESC", label: "Thứ tự giảm dần" },
            { value: "NAME_ASC", label: "Tên A → Z" },
            { value: "ID_DESC", label: "Mới nhất" },
            { value: "ID_ASC", label: "Cũ nhất" },
          ]}
          activeFilterCount={activeFilterCount}
          onResetFilters={handleResetFilters}
          resultText={
            activeFilterCount > 0 || searchText?.trim()
              ? `Hiển thị ${displayedSizes.length} / ${size.length} kích cỡ trên trang này`
              : null
          }
          onRefresh={refetch}
          refreshLoading={loading}
          actionLabel="Thêm kích thước"
          onAction={() => {
            setEditSize(null);
            form.resetFields();
            setOpen(true);
          }}
        />

        <SizeModal
          form={form}
          open={open}
          handleModalOk={handleModalOk}
          handleCancel={() => {
            setOpen(false);
            form.resetFields();
            setEditSize(null);
          }}
          editSize={editSize}
          submitting={submitting}
        />

        {isMobile ? (
          <AdminMobileList
            items={displayedSizes}
            loading={loading}
            emptyText="Không có kích thước nào phù hợp."
            hint="Chạm vào kích thước để xem chi tiết, chỉnh sửa hoặc xóa."
            onItemClick={setMobileDetailSize}
            renderLeading={(item) => (
              <div className="min-w-[44px] h-10 px-2 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center shrink-0">
                <span className="font-mono text-[12px] font-bold text-[#0B1324]">
                  {item.name}
                </span>
              </div>
            )}
            renderTitle={(item) => item.name}
            renderSubtitle={(item) =>
              `Mã #${item.id} · Thứ tự hiển thị: ${item.sortOrder ?? 0}`
            }
          />
        ) : (
          <div className="table-container">
            <SizeTable
              sizeData={displayedSizes}
              handleEditData={handleEditData}
              handleDelete={deleteSize}
              loading={loading}
            />
          </div>
        )}

        <AdminMobileSheet
          open={Boolean(mobileDetailSize)}
          onClose={() => setMobileDetailSize(null)}
          code={mobileDetailSize?.id}
          badge={
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F1F5F9] text-[#0B1324] text-[11px] font-semibold">
              <Ruler className="w-3 h-3" aria-hidden="true" />
              Kích cỡ
            </span>
          }
          title={mobileDetailSize?.name}
          fields={[
            { label: "Mã kích cỡ", value: mobileDetailSize?.id ? `#${mobileDetailSize.id}` : "—", mono: true },
            { label: "Tên kích cỡ", value: mobileDetailSize?.name || "—", mono: true },
            { label: "Thứ tự hiển thị", value: mobileDetailSize?.sortOrder ?? 0, mono: true, fullWidth: true },
          ]}
          onEdit={mobileDetailSize ? () => handleEditData(mobileDetailSize) : null}
          onDelete={mobileDetailSize ? () => deleteSize(mobileDetailSize.id) : null}
          deleteTitle={`Xóa kích cỡ "${mobileDetailSize?.name}"?`}
        />

        <AdminPaginationBar
          totalPages={totalPages}
          totalItems={totalItems}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          pageSize={pageSize}
          handlePageSizeChange={handlePageSizeChange}
          itemLabel="kích cỡ"
        />
      </div>
    </div>
  );
};

export default Sizes;
