import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { Form } from "components/ui/shadcn";
import { toast as message } from "components/ui/Toast";
import { SlidersHorizontal, Hash, CheckCircle2 } from "lucide-react";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
  ProductAttributesModal,
  ProductAttributesTable,
} from "components/Admin";
import AdminStatStrip from "components/Admin/common/AdminStatStrip";

import "./productattributes.scss";
import { productattributesApi } from "api/Admin";
import useClientPagination from "hooks/useClientPagination";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import { normalizeVietnamese } from "utils/vietnameseSearch";

const ProductAttributes = () => {
  const isMobile = useIsMobileViewport(768);
  const [open, setOpen] = useState(false);
  const [editProductAttributes, setEditProductAttributes] = useState(null);
  const [mobileDetailItem, setMobileDetailItem] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();
  const [allAttributes, setAllAttributes] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const deferredSearch = useDeferredValue(searchInput);
  const [sortBy, setSortBy] = useState("ID_DESC");

  const fetchAllAttributes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await productattributesApi.getAll();
      const raw = Array.isArray(res?.data) ? res.data : [];
      setAllAttributes(
        raw.map((item) => ({
          ...item,
          _searchIndex: normalizeVietnamese(`${item?.id ?? ""} ${item?.name ?? ""}`),
        }))
      );
    } catch {
      message.error("Không thể lấy danh sách thuộc tính. Vui lòng thử lại!");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllAttributes();
  }, [fetchAllAttributes]);

  const globalStats = useMemo(() => {
    const latest = allAttributes.reduce(
      (best, cur) => (Number(cur?.id || 0) > Number(best?.id || 0) ? cur : best),
      null
    );
    return {
      total: allAttributes.length,
      latestId: latest?.id ?? null,
      latestName: latest?.name || "",
    };
  }, [allAttributes]);

  const handleModalOk = async () => {
    if (submitting) return;
    try {
      const values = await form.validateFields();
      const payload = { ...values, name: values.name?.trim() };
      setSubmitting(true);
      if (editProductAttributes) {
        await productattributesApi.update(editProductAttributes.id, payload);
        message.success("Cập nhật thuộc tính sản phẩm thành công!");
      } else {
        await productattributesApi.create(payload);
        message.success("Thêm thuộc tính sản phẩm thành công!");
      }
      setOpen(false);
      form.resetFields();
      setEditProductAttributes(null);
      await fetchAllAttributes();
    } catch (error) {
      if (error?.errorFields) return;
      message.error("Lỗi khi lưu thuộc tính sản phẩm!");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await productattributesApi.delete(id);
      message.success("Xóa thuộc tính thành công!");
      await fetchAllAttributes();
    } catch (error) {
      message.error("Không thể xóa thuộc tính!");
    }
  };
  
  const handleEditData = (ProductAttributes) => {
    setEditProductAttributes(ProductAttributes);
    form.setFieldsValue(ProductAttributes);
    setOpen(true);
  };

  const handleResetForm = () => {
    form.resetFields();
    setEditProductAttributes(null);
  };

  const handleCancel = () => {
    setOpen(false);
    handleResetForm();
  };

  const activeFilterCount = sortBy !== "ID_DESC" ? 1 : 0;

  const filteredAttributes = useMemo(() => {
    const needle = normalizeVietnamese(deferredSearch);
    const list = needle
      ? allAttributes.filter((item) => item._searchIndex.includes(needle))
      : allAttributes;
    return [...list].sort((a, b) => {
      if (sortBy === "ID_ASC") return Number(a?.id || 0) - Number(b?.id || 0);
      if (sortBy === "NAME_ASC") return (a?.name || "").localeCompare(b?.name || "", "vi");
      if (sortBy === "NAME_DESC") return (b?.name || "").localeCompare(a?.name || "", "vi");
      return Number(b?.id || 0) - Number(a?.id || 0);
    });
  }, [allAttributes, deferredSearch, sortBy]);

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    handlePageSizeChange,
    totalItems,
    totalPages,
    paginatedData,
    resetPage,
  } = useClientPagination(filteredAttributes, 10);

  const handleSearch = (value) => {
    setSearchInput(value);
    resetPage();
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setSortBy("ID_DESC");
    resetPage();
  };

  return (
    <div className="product-attributes-page">
      <div className="content-wrapper">
        <div className="header-container">
          <h2 className="page-title">Thuộc tính sản phẩm</h2>
        </div>

        <AdminStatStrip
          loading={loading && allAttributes.length === 0}
          items={[
            {
              key: "total",
              label: "Tổng thuộc tính",
              value: globalStats.total,
              hint: "Toàn bộ thông số kỹ thuật sản phẩm",
              icon: SlidersHorizontal,
              tone: "neutral",
            },
            {
              key: "latest",
              label: "Thuộc tính mới nhất",
              value: globalStats.latestId ? `#${globalStats.latestId}` : "—",
              hint: globalStats.latestName || "Chưa có dữ liệu",
              icon: Hash,
              tone: "blue",
            },
            {
              key: "status",
              label: searchInput.trim() ? "Khớp từ khóa (toàn bộ)" : "Tổng hoạt động",
              value: searchInput.trim() ? filteredAttributes.length : globalStats.total,
              hint: searchInput.trim() ? `Từ khóa: "${searchInput.trim()}"` : "Toàn bộ thuộc tính hệ thống",
              icon: CheckCircle2,
              tone: "green",
            },
          ]}
        />

        <AdminPageToolbar
          searchValue={searchInput}
          onSearchChange={handleSearch}
          searchPlaceholder="Tìm kiếm thuộc tính sản phẩm..."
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
              ? `Tìm thấy ${filteredAttributes.length} / ${allAttributes.length} thuộc tính phù hợp`
              : null
          }
          onRefresh={fetchAllAttributes}
          refreshLoading={loading}
          actionLabel="Thêm thuộc tính"
          onAction={() => {
            setEditProductAttributes(null);
            form.resetFields();
            setOpen(true);
          }}
        />

        <ProductAttributesModal
          open={open}
          form={form}
          handleModalOk={handleModalOk}
          handleCancel={handleCancel}
          editProductAttributes={editProductAttributes}
          submitting={submitting}
        />

        {isMobile ? (
          <AdminMobileList
            items={paginatedData}
            loading={loading}
            emptyText="Không có thuộc tính sản phẩm nào phù hợp."
            hint="Chạm vào thuộc tính để xem chi tiết, chỉnh sửa hoặc xóa."
            onItemClick={setMobileDetailItem}
            renderLeading={() => (
              <div className="w-10 h-10 rounded-lg bg-[#f4f4f5] border border-[#e4e4e7] flex items-center justify-center shrink-0">
                <SlidersHorizontal className="w-4 h-4 text-[#52525b]" aria-hidden="true" />
              </div>
            )}
            renderTitle={(item) => item.name}
            renderSubtitle={(item) => `Mã thuộc tính: #${item.id}`}
          />
        ) : (
          <ProductAttributesTable
            productattributes={paginatedData}
            loading={loading}
            handleEditData={handleEditData}
            handleDelete={handleDelete}
          />
        )}

        <AdminMobileSheet
          open={Boolean(mobileDetailItem)}
          onClose={() => setMobileDetailItem(null)}
          code={mobileDetailItem?.id}
          badge={{ label: "Thuộc tính", color: "purple" }}
          title={mobileDetailItem?.name}
          fields={[
            { label: "Mã thuộc tính", value: mobileDetailItem?.id ? `#${mobileDetailItem.id}` : "—", mono: true },
            { label: "Tên thuộc tính", value: mobileDetailItem?.name || "—" },
          ]}
          onEdit={mobileDetailItem ? () => handleEditData(mobileDetailItem) : null}
          onDelete={mobileDetailItem ? () => handleDelete(mobileDetailItem.id) : null}
          deleteTitle={`Xóa thuộc tính "${mobileDetailItem?.name}"?`}
        />
        
        <AdminPaginationBar
          totalPages={totalPages}
          totalItems={totalItems}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          pageSize={pageSize}
          handlePageSizeChange={handlePageSizeChange}
          itemLabel="thuộc tính"
        />
      </div>
    </div>
  );
};

export default ProductAttributes;
