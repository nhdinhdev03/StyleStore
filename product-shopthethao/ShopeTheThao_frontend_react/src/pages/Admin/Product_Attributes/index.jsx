import React, { useEffect, useMemo, useRef, useState } from "react";
import { message, Form } from "antd";
import { SlidersHorizontal, Layers, CheckCircle2 } from "lucide-react";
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
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import { matchesVietnamese } from "utils/vietnameseSearch";

const ProductAttributes = () => {
  const isMobile = useIsMobileViewport(768);
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const totalPages = totalItems > 0 ? Math.ceil(totalItems / pageSize) : 1;

  const [open, setOpen] = useState(false);
  const [editProductAttributes, setEditProductAttributes] = useState(null);
  const [mobileDetailItem, setMobileDetailItem] = useState(null);
  const [workSomeThing, setWorkSomeThing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();
  const [productattributes, setProductAttributes] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [searchText, setSearchText] = useState("");
  const [sortBy, setSortBy] = useState("ID_DESC");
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
        const res = await productattributesApi.getByPage(currentPage, pageSize, searchText);
        if (isMounted) {
          setProductAttributes(Array.isArray(res?.data) ? res.data : []);
          setTotalItems(Number(res?.totalItems || 0));
        }
      } catch (error) {
        if (isMounted) {
          message.error("Không thể lấy danh sách thuộc tính. Vui lòng thử lại!");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    getList();
    return () => {
      isMounted = false;
    };
  }, [currentPage, pageSize, searchText, workSomeThing]);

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
      setWorkSomeThing((prev) => !prev);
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
      setWorkSomeThing((prev) => !prev);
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

  const handlePageSizeChange = (value) => {
    setPageSize(value);
    setCurrentPage(1);
  };

  const handleSearch = (value) => {
    setSearchInput(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setSearchText(value.trim());
      setCurrentPage(1);
    }, 300);
  };

  const activeFilterCount = sortBy !== "ID_DESC" ? 1 : 0;

  const filteredAttributes = useMemo(() => {
    const list = productattributes.filter((item) =>
      matchesVietnamese(searchText, item?.name, item?.id)
    );
    return [...list].sort((a, b) => {
      if (sortBy === "ID_ASC") return Number(a?.id || 0) - Number(b?.id || 0);
      if (sortBy === "NAME_ASC") return (a?.name || "").localeCompare(b?.name || "", "vi");
      if (sortBy === "NAME_DESC") return (b?.name || "").localeCompare(a?.name || "", "vi");
      return Number(b?.id || 0) - Number(a?.id || 0);
    });
  }, [productattributes, searchText, sortBy]);

  const handleResetFilters = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setSearchInput("");
    setSearchText("");
    setSortBy("ID_DESC");
    setCurrentPage(1);
  };

  return (
    <div className="product-attributes-page">
      <div className="content-wrapper">
        <div className="header-container">
          <h2 className="page-title">Thuộc tính sản phẩm</h2>
        </div>

        <AdminStatStrip
          loading={loading && productattributes.length === 0}
          items={[
            {
              key: "total",
              label: "Tổng thuộc tính",
              value: totalItems,
              hint: "Thông số kỹ thuật sản phẩm",
              icon: SlidersHorizontal,
              tone: "neutral",
            },
            {
              key: "showing",
              label: "Đang hiển thị",
              value: filteredAttributes.length,
              hint: `Trang ${currentPage} / ${totalPages}`,
              icon: Layers,
              tone: "blue",
            },
            {
              key: "status",
              label: "Khớp tìm kiếm",
              value: searchText ? filteredAttributes.length : totalItems,
              hint: searchText ? `Từ khóa: "${searchText}"` : "Toàn bộ thuộc tính",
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
              ? `Hiển thị ${filteredAttributes.length} / ${productattributes.length} thuộc tính trên trang này`
              : null
          }
          onRefresh={() => setWorkSomeThing((prev) => !prev)}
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
            items={filteredAttributes}
            loading={loading}
            emptyText="Không có thuộc tính sản phẩm nào phù hợp."
            hint="Chạm vào thuộc tính để xem chi tiết, chỉnh sửa hoặc xóa."
            onItemClick={setMobileDetailItem}
            renderLeading={() => (
              <div className="w-10 h-10 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center shrink-0">
                <SlidersHorizontal className="w-4 h-4 text-[#475569]" aria-hidden="true" />
              </div>
            )}
            renderTitle={(item) => item.name}
            renderSubtitle={(item) => `Mã thuộc tính: #${item.id}`}
          />
        ) : (
          <ProductAttributesTable
            productattributes={filteredAttributes}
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
