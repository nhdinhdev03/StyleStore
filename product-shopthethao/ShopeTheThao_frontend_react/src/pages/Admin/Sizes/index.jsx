import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { Form } from "components/ui/shadcn";
import { toast as message } from "components/ui/Toast";
import { Ruler, ArrowUpDown, Hash } from "lucide-react";
import sizeApi from "api/Admin/Sizes/SizesApi";
import useClientPagination from "hooks/useClientPagination";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import { normalizeVietnamese } from "utils/vietnameseSearch";
import { getFriendlyApiError } from "utils/networkStatus";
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
  const [loading, setLoading] = useState(false);
  const [allSizes, setAllSizes] = useState([]);
  const [searchText, setSearchText] = useState("");
  const deferredSearch = useDeferredValue(searchText);
  const [sortBy, setSortBy] = useState("ORDER_ASC");
  const [form] = Form.useForm();

  const fetchAllSizes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await sizeApi.getAll();
      const raw = Array.isArray(res?.data) ? res.data : [];
      setAllSizes(
        raw.map((s) => ({
          ...s,
          _searchIndex: normalizeVietnamese(`${s?.id ?? ""} ${s?.name ?? ""}`),
        }))
      );
    } catch (err) {
      if (!err?.isNetworkError) {
        message.error(getFriendlyApiError(err, "Không thể tải danh sách kích thước."));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllSizes();
  }, [fetchAllSizes]);

  const globalStats = useMemo(() => {
    const orders = allSizes.map((s) => Number(s?.sortOrder ?? 0));
    return {
      total: allSizes.length,
      maxOrder: orders.length > 0 ? Math.max(...orders) : 0,
      minOrder: orders.length > 0 ? Math.min(...orders) : 0,
    };
  }, [allSizes]);

  const createSize = async (payload) => {
    try {
      await sizeApi.create(payload);
      message.success("Thêm kích thước thành công!");
      await fetchAllSizes();
      return true;
    } catch {
      message.error("Lỗi khi lưu kích thước!");
      return false;
    }
  };

  const updateSize = async (id, payload) => {
    try {
      await sizeApi.update(id, payload);
      message.success("Cập nhật kích thước thành công!");
      await fetchAllSizes();
      return true;
    } catch {
      message.error("Lỗi khi lưu kích thước!");
      return false;
    }
  };

  const handleDeleteSize = async (id) => {
    try {
      await sizeApi.delete(id);
      message.success("Xóa kích thước thành công!");
      await fetchAllSizes();
      return true;
    } catch {
      message.error("Không thể xóa kích thước!");
      return false;
    }
  };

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
    const needle = normalizeVietnamese(deferredSearch);
    const list = needle
      ? allSizes.filter((s) => s._searchIndex.includes(needle))
      : allSizes;
    return [...list].sort((a, b) => {
      if (sortBy === "ORDER_DESC") return Number(b?.sortOrder ?? 0) - Number(a?.sortOrder ?? 0);
      if (sortBy === "NAME_ASC") return (a?.name || "").localeCompare(b?.name || "", "vi", { numeric: true });
      if (sortBy === "ID_DESC") return Number(b?.id || 0) - Number(a?.id || 0);
      if (sortBy === "ID_ASC") return Number(a?.id || 0) - Number(b?.id || 0);
      return Number(a?.sortOrder ?? 0) - Number(b?.sortOrder ?? 0);
    });
  }, [allSizes, deferredSearch, sortBy]);

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    handlePageSizeChange,
    totalItems,
    totalPages,
    paginatedData,
    resetPage,
  } = useClientPagination(displayedSizes, 10);

  const handleSearch = (val) => {
    setSearchText(val);
    resetPage();
  };

  const handleResetFilters = () => {
    setSearchText("");
    setSortBy("ORDER_ASC");
    resetPage();
  };

  return (
    <div className="size-page">
      <div className="content-wrapper">
        <div className="header-container">
          <h2 className="page-title">Quản lý kích thước sản phẩm</h2>
        </div>

        <AdminStatStrip
          loading={loading && allSizes.length === 0}
          items={[
            {
              key: "total",
              label: "Tổng kích thước",
              value: globalStats.total,
              hint: "Toàn bộ kích cỡ trong hệ thống",
              icon: Ruler,
              tone: "neutral",
            },
            {
              key: "maxOrder",
              label: "Thứ tự cao nhất",
              value: globalStats.maxOrder,
              hint: "Thống kê toàn bộ kích cỡ",
              icon: ArrowUpDown,
              tone: "blue",
            },
            {
              key: "minOrder",
              label: "Thứ tự bắt đầu",
              value: globalStats.minOrder,
              hint: "Vị trí ưu tiên hiển thị đầu",
              icon: Hash,
              tone: "green",
            },
          ]}
        />

        <AdminPageToolbar
          searchValue={searchText}
          onSearchChange={handleSearch}
          searchPlaceholder="Tìm kiếm theo ID hoặc tên kích thước..."
          sortValue={sortBy}
          onSortChange={(val) => {
            setSortBy(val);
            resetPage();
          }}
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
              ? `Tìm thấy ${displayedSizes.length} / ${allSizes.length} kích cỡ phù hợp`
              : null
          }
          onRefresh={fetchAllSizes}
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
            items={paginatedData}
            loading={loading}
            emptyText="Không có kích thước nào phù hợp."
            hint="Chạm vào kích thước để xem chi tiết, chỉnh sửa hoặc xóa."
            onItemClick={setMobileDetailSize}
            renderLeading={(item) => (
              <div className="min-w-[44px] h-10 px-2 rounded-lg bg-[#f4f4f5] border border-[#e4e4e7] flex items-center justify-center shrink-0">
                <span className="font-mono text-[12px] font-bold text-[#09090b]">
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
              sizeData={paginatedData}
              handleEditData={handleEditData}
              handleDelete={handleDeleteSize}
              loading={loading}
            />
          </div>
        )}

        <AdminMobileSheet
          open={Boolean(mobileDetailSize)}
          onClose={() => setMobileDetailSize(null)}
          code={mobileDetailSize?.id}
          badge={
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#f4f4f5] text-[#09090b] text-[11px] font-semibold">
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
          onDelete={mobileDetailSize ? () => handleDeleteSize(mobileDetailSize.id) : null}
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
