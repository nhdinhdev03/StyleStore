import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { Form, Select, Tag, Tooltip } from "components/ui/shadcn";
import { toast as message } from "components/ui/Toast";
import { Award, Mail, Phone } from "lucide-react";

import brandsApi from "api/Admin/Brands/Brands";
import ActionColumn from "components/Admin/tableColumns/ActionColumn";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
  BrandsModal,
  BrandsTable,
} from "components/Admin";
import AdminStatStrip from "components/Admin/common/AdminStatStrip";
import useClientPagination from "hooks/useClientPagination";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import { normalizeVietnamese } from "utils/vietnameseSearch";
import { getFriendlyApiError } from "utils/networkStatus";
import "./brands.scss";

const Brands = () => {
  const isMobile = useIsMobileViewport(768);
  const [searchInput, setSearchInput] = useState("");
  const deferredSearch = useDeferredValue(searchInput);
  const [allBrands, setAllBrands] = useState([]);
  const [open, setOpen] = useState(false);
  const [editBrand, setEditBrand] = useState(null);
  const [mobileDetailBrand, setMobileDetailBrand] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [countryFilter, setCountryFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("ID_DESC");
  const [form] = Form.useForm();

  const fetchAllBrands = useCallback(async () => {
    setLoading(true);
    try {
      const res = await brandsApi.getAll();
      const raw = Array.isArray(res?.data) ? res.data : [];
      setAllBrands(
        raw.map((b) => ({
          ...b,
          _searchIndex: normalizeVietnamese(
            `${b?.id ?? ""} ${b?.name ?? ""} ${b?.phoneNumber ?? ""} ${b?.email ?? ""} ${b?.address ?? ""}`
          ),
        }))
      );
    } catch (err) {
      if (!err?.isNetworkError) {
        message.error(getFriendlyApiError(err, "Không thể tải danh sách thương hiệu."));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllBrands();
  }, [fetchAllBrands]);

  const globalStats = useMemo(
    () => ({
      total: allBrands.length,
      withPhone: allBrands.filter((b) => Boolean(b?.phoneNumber?.trim())).length,
      withEmail: allBrands.filter((b) => Boolean(b?.email?.trim())).length,
    }),
    [allBrands]
  );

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
      await fetchAllBrands();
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
      if (editBrand) {
        await brandsApi.update(editBrand.id, payload);
        message.success("Cập nhật thương hiệu thành công!");
      } else {
        await brandsApi.create(payload);
        message.success("Thêm thương hiệu thành công!");
      }
      await fetchAllBrands();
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
    } finally {
      setSubmitting(false);
    }
  };

  const countryOptions = useMemo(() => {
    const addresses = Array.from(
      new Set(allBrands.map((b) => b?.address?.trim()).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b, "vi"));
    return [
      { value: "ALL", label: "Tất cả quốc gia" },
      ...addresses.map((addr) => ({ value: addr, label: addr })),
    ];
  }, [allBrands]);

  const activeFilterCount =
    (countryFilter !== "ALL" ? 1 : 0) + (sortBy !== "ID_DESC" ? 1 : 0);

  const displayedBrands = useMemo(() => {
    const needle = normalizeVietnamese(deferredSearch);
    let list = needle
      ? allBrands.filter((b) => b._searchIndex.includes(needle))
      : allBrands;
    if (countryFilter !== "ALL") {
      list = list.filter((b) => (b?.address || "").trim() === countryFilter);
    }
    return [...list].sort((a, b) => {
      if (sortBy === "ID_ASC") return Number(a?.id || 0) - Number(b?.id || 0);
      if (sortBy === "NAME_ASC") return (a?.name || "").localeCompare(b?.name || "", "vi");
      if (sortBy === "NAME_DESC") return (b?.name || "").localeCompare(a?.name || "", "vi");
      return Number(b?.id || 0) - Number(a?.id || 0);
    });
  }, [allBrands, deferredSearch, countryFilter, sortBy]);

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    handlePageSizeChange,
    totalItems,
    totalPages,
    paginatedData,
    resetPage,
  } = useClientPagination(displayedBrands, 10);

  const handleSearchChange = (value) => {
    setSearchInput(value);
    resetPage();
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setCountryFilter("ALL");
    setSortBy("ID_DESC");
    resetPage();
  };

  const columns = [
    {
      title: "ID",
      dataIndex: "id",
      key: "id",
      width: 78,
      sorter: (a, b) => Number(a?.id || 0) - Number(b?.id || 0),
      render: (id) => <span className="font-mono font-semibold text-[#52525b]">#{id}</span>,
    },
    {
      title: "Tên thương hiệu",
      dataIndex: "name",
      key: "name",
      ellipsis: { showTitle: false },
      sorter: (a, b) => (a?.name || "").localeCompare(b?.name || ""),
      render: (name) => (
        <Tooltip title={name}>
          <span className="font-semibold text-ink">{name || "—"}</span>
        </Tooltip>
      ),
    },
    {
      title: "Số điện thoại",
      dataIndex: "phoneNumber",
      key: "phoneNumber",
      render: (phone) =>
        phone ? (
          <a
            href={`tel:${phone}`}
            className="font-mono text-[#09090b] hover:underline"
            onClick={(e) => e.stopPropagation()}
          >
            {phone}
          </a>
        ) : (
          "—"
        ),
    },
    {
      title: "Email đối tác",
      dataIndex: "email",
      key: "email",
      ellipsis: { showTitle: false },
      render: (email) =>
        email ? (
          <Tooltip title={email}>
            <a
              href={`mailto:${email}`}
              className="text-[#52525b] hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              {email}
            </a>
          </Tooltip>
        ) : (
          "—"
        ),
    },
    {
      title: "Quốc gia / Trụ sở",
      dataIndex: "address",
      key: "address",
      ellipsis: { showTitle: false },
      render: (addr) =>
        addr ? (
          <Tooltip title={addr}>
            <Tag style={{ borderRadius: 4, maxWidth: 200 }} className="truncate">
              {addr}
            </Tag>
          </Tooltip>
        ) : (
          "—"
        ),
    },
    ActionColumn(handleEditData, handleDelete),
  ];

  return (
    <div className="brands-page">
      <div className="content-wrapper">
        <div className="mb-3">
          <h2 className="page-title" style={{ marginBottom: 4 }}>
            Quản lý Thương hiệu
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: "#71717a" }}>
            Tổng cộng <strong>{totalItems}</strong> thương hiệu chính hãng đang đồng bộ trên cửa hàng &amp; kho
          </p>
        </div>

        <AdminStatStrip
          loading={loading && allBrands.length === 0}
          items={[
            {
              key: "total",
              label: "Tổng thương hiệu",
              value: globalStats.total,
              hint: "Toàn bộ hệ thống & cửa hàng",
              icon: Award,
              tone: "neutral",
            },
            {
              key: "phone",
              label: "Có SĐT liên hệ",
              value: globalStats.withPhone,
              hint: "Thống kê toàn bộ thương hiệu",
              icon: Phone,
              tone: "blue",
            },
            {
              key: "email",
              label: "Có email đối tác",
              value: globalStats.withEmail,
              hint: "Thống kê toàn bộ thương hiệu",
              icon: Mail,
              tone: "green",
            },
          ]}
        />

        <AdminPageToolbar
          searchValue={searchInput}
          onSearchChange={handleSearchChange}
          searchPlaceholder="Tìm thương hiệu theo ID, tên, SĐT, email, quốc gia..."
          extra={
            <Select
              value={countryFilter}
              onChange={(val) => {
                setCountryFilter(val);
                resetPage();
              }}
              className="w-full sm:w-[170px] !h-[42px]"
              options={countryOptions}
              showSearch
              optionFilterProp="label"
              aria-label="Lọc theo quốc gia / trụ sở"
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
              ? `Tìm thấy ${displayedBrands.length} / ${allBrands.length} thương hiệu phù hợp`
              : null
          }
          onRefresh={fetchAllBrands}
          refreshLoading={loading}
          actionLabel="Thêm thương hiệu"
          onAction={handleAddNew}
        />

        {isMobile ? (
          <AdminMobileList
            items={paginatedData}
            loading={loading}
            emptyText="Không có thương hiệu nào phù hợp."
            hint="Chạm vào thương hiệu để xem thông tin liên hệ, chỉnh sửa hoặc xóa."
            onItemClick={setMobileDetailBrand}
            renderLeading={() => (
              <div className="w-10 h-10 rounded-lg bg-[#f4f4f5] border border-[#e4e4e7] flex items-center justify-center shrink-0">
                <Award className="w-4 h-4 text-[#09090b]" aria-hidden="true" />
              </div>
            )}
            renderTitle={(item) => item.name}
            renderSubtitle={(item) =>
              `#${item.id}${item.phoneNumber ? ` · ${item.phoneNumber}` : ""}`
            }
            renderMeta={(item) => (
              <>
                {item.address && (
                  <Tag className="!m-0 !text-[10.5px] !rounded">{item.address}</Tag>
                )}
                {item.email && (
                  <span className="text-[11px] text-[#71717a] truncate max-w-[180px]">
                    {item.email}
                  </span>
                )}
              </>
            )}
          />
        ) : (
          <BrandsTable brands={paginatedData} loading={loading} columns={columns} />
        )}

        <AdminMobileSheet
          open={Boolean(mobileDetailBrand)}
          onClose={() => setMobileDetailBrand(null)}
          code={mobileDetailBrand?.id}
          badge={
            mobileDetailBrand?.address
              ? { label: mobileDetailBrand.address, color: "geekblue" }
              : { label: "Thương hiệu", color: "default" }
          }
          title={mobileDetailBrand?.name}
          subtitle={mobileDetailBrand?.email || undefined}
          fields={[
            { label: "Mã thương hiệu", value: mobileDetailBrand?.id ? `#${mobileDetailBrand.id}` : "—", mono: true },
            { label: "Số điện thoại", value: mobileDetailBrand?.phoneNumber || "—", mono: true },
            { label: "Email đối tác", value: mobileDetailBrand?.email || "—", fullWidth: true },
            { label: "Quốc gia / Trụ sở", value: mobileDetailBrand?.address || "—", fullWidth: true },
          ]}
          onEdit={mobileDetailBrand ? () => handleEditData(mobileDetailBrand) : null}
          onDelete={mobileDetailBrand ? () => handleDelete(mobileDetailBrand.id) : null}
          deleteTitle={`Xóa thương hiệu "${mobileDetailBrand?.name}"?`}
        />

        <BrandsModal
          open={open}
          editBrand={editBrand}
          handleModalCancel={handleModalCancel}
          handleModalOk={handleModalOk}
          form={form}
          submitting={submitting}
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
