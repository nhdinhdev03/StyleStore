import React, { useEffect, useMemo, useRef, useState } from "react";
import { message, Form, Select, Tag, Tooltip } from "antd";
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
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import "./brands.scss";

const Brands = () => {
  const isMobile = useIsMobileViewport(768);
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const totalPages = totalItems > 0 ? Math.ceil(totalItems / pageSize) : 1;

  const [searchInput, setSearchInput] = useState("");
  const [searchText, setSearchText] = useState("");
  const [brands, setBrands] = useState([]);
  const [open, setOpen] = useState(false);
  const [editBrand, setEditBrand] = useState(null);
  const [mobileDetailBrand, setMobileDetailBrand] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [countryFilter, setCountryFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("ID_DESC");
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

  const countryOptions = useMemo(() => {
    const addresses = Array.from(
      new Set(brands.map((b) => b?.address?.trim()).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b, "vi"));
    return [
      { value: "ALL", label: "Tất cả quốc gia" },
      ...addresses.map((addr) => ({ value: addr, label: addr })),
    ];
  }, [brands]);

  const activeFilterCount =
    (countryFilter !== "ALL" ? 1 : 0) + (sortBy !== "ID_DESC" ? 1 : 0);

  const displayedBrands = useMemo(() => {
    let list = brands;
    if (countryFilter !== "ALL") {
      list = list.filter((b) => (b?.address || "").trim() === countryFilter);
    }
    return [...list].sort((a, b) => {
      if (sortBy === "ID_ASC") return Number(a?.id || 0) - Number(b?.id || 0);
      if (sortBy === "NAME_ASC") return (a?.name || "").localeCompare(b?.name || "", "vi");
      if (sortBy === "NAME_DESC") return (b?.name || "").localeCompare(a?.name || "", "vi");
      return Number(b?.id || 0) - Number(a?.id || 0);
    });
  }, [brands, countryFilter, sortBy]);

  const handleResetFilters = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setSearchInput("");
    setSearchText("");
    setCountryFilter("ALL");
    setSortBy("ID_DESC");
    setCurrentPage(1);
  };

  const columns = [
    {
      title: "ID",
      dataIndex: "id",
      key: "id",
      width: 78,
      sorter: (a, b) => Number(a?.id || 0) - Number(b?.id || 0),
      render: (id) => <span className="font-mono font-semibold text-[#475569]">#{id}</span>,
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
            className="font-mono text-[#0B1324] hover:underline"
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
              className="text-[#334155] hover:underline"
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
          loading={loading && brands.length === 0}
          items={[
            {
              key: "total",
              label: "Tổng thương hiệu",
              value: totalItems,
              hint: "Đồng bộ trên cửa hàng & kho",
              icon: Award,
              tone: "neutral",
            },
            {
              key: "phone",
              label: "Có SĐT liên hệ",
              value: brands.filter((b) => Boolean(b?.phoneNumber)).length,
              hint: "Tính trên trang hiện tại",
              icon: Phone,
              tone: "blue",
            },
            {
              key: "email",
              label: "Có email đối tác",
              value: brands.filter((b) => Boolean(b?.email)).length,
              hint: "Tính trên trang hiện tại",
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
              onChange={setCountryFilter}
              className="w-full sm:w-[170px] !h-[42px]"
              options={countryOptions}
              showSearch
              optionFilterProp="label"
              aria-label="Lọc theo quốc gia / trụ sở"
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
              ? `Hiển thị ${displayedBrands.length} / ${brands.length} thương hiệu trên trang này`
              : null
          }
          onRefresh={() => setRefreshTick((t) => t + 1)}
          refreshLoading={loading}
          actionLabel="Thêm thương hiệu"
          onAction={handleAddNew}
        />

        {isMobile ? (
          <AdminMobileList
            items={displayedBrands}
            loading={loading}
            emptyText="Không có thương hiệu nào phù hợp."
            hint="Chạm vào thương hiệu để xem thông tin liên hệ, chỉnh sửa hoặc xóa."
            onItemClick={setMobileDetailBrand}
            renderLeading={() => (
              <div className="w-10 h-10 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center shrink-0">
                <Award className="w-4 h-4 text-[#0B1324]" aria-hidden="true" />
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
                  <span className="text-[11px] text-[#64748B] truncate max-w-[180px]">
                    {item.email}
                  </span>
                )}
              </>
            )}
          />
        ) : (
          <BrandsTable brands={displayedBrands} loading={loading} columns={columns} />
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
