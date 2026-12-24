import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { Table, Modal, Form, Input, Select, Tag } from "components/ui/shadcn";
import { toast as message } from "components/ui/Toast";
import { Plus as PlusOutlined } from "lucide-react";
import { Pencil, Shield, ShieldPlus, Lock, CheckCircle2 } from "lucide-react";
import { rolesApi } from "api/Admin";
import useClientPagination from "hooks/useClientPagination";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
} from "components/Admin";
import AdminModalTitle from "components/Admin/common/AdminModalTitle";
import AdminStatStrip from "components/Admin/common/AdminStatStrip";
import "./roles.scss";
import ActionColumn from "components/Admin/tableColumns/ActionColumn";
import { useAvailableRoles } from 'hooks/useAvailableRoles';
import { getRoleMeta } from "hooks/roles";
import { normalizeVietnamese } from "utils/vietnameseSearch";

const Roles = () => {
  const isMobile = useIsMobileViewport(768);
  const [open, setOpen] = useState(false);
  const [editRole, setEditRole] = useState(null);
  const [mobileDetailRole, setMobileDetailRole] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [roles, setRoles] = useState([]);
  const [form] = Form.useForm();
  const [searchText, setSearchText] = useState("");
  const deferredSearch = useDeferredValue(searchText);
  const [sortBy, setSortBy] = useState("ID_ASC");

  const refetch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await rolesApi.getAll();
      const raw = Array.isArray(res?.data) ? res.data : [];
      // Always protect and hide supreme ADMIN role
      setRoles(
        raw
          .filter((role) => String(role?.name || "").toUpperCase() !== "ADMIN")
          .map((role) => ({
            ...role,
            _searchIndex: normalizeVietnamese(
              `${role?.id ?? ""} ${role?.name ?? ""} ${role?.description ?? ""}`
            ),
          }))
      );
    } catch {
      message.error("Không thể lấy danh sách vai trò. Vui lòng thử lại!");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const createRole = async (values) => {
    try {
      await rolesApi.create(values);
      message.success("Thêm vai trò thành công!");
      await refetch();
      return true;
    } catch (error) {
      message.error(
        typeof error?.response?.data === "string"
          ? error.response.data
          : error?.response?.data?.message || "Lỗi khi thêm vai trò!"
      );
      return false;
    }
  };

  const updateRole = async (id, values) => {
    try {
      await rolesApi.update(id, values);
      message.success("Cập nhật vai trò thành công!");
      await refetch();
      return true;
    } catch (error) {
      message.error(
        typeof error?.response?.data === "string"
          ? error.response.data
          : error?.response?.data?.message || "Lỗi khi cập nhật vai trò!"
      );
      return false;
    }
  };

  const deleteRole = async (id) => {
    try {
      await rolesApi.delete(id);
      message.success("Xóa vai trò thành công!");
      await refetch();
      return true;
    } catch (error) {
      message.error(
        typeof error?.response?.data === "string"
          ? error.response.data
          : error?.response?.data?.message || "Không thể xóa vai trò!"
      );
      return false;
    }
  };

  const availableRoles = useAvailableRoles(roles);

  const handleEditData = (role) => {
    setEditRole(role);
    form.setFieldsValue(role);
    setOpen(true);
  };

  const handleResetForm = () => {
    form.resetFields();
    setEditRole(null);
  };

  const handleCancel = () => {
    setOpen(false);
    handleResetForm();
  };

  const handleModalOk = async () => {
    if (submitting) return;
    try {
      const values = await form.validateFields();
      const payload = {
        ...values,
        description: values.description?.trim(),
      };
      setSubmitting(true);
      const success = editRole
        ? await updateRole(editRole.id, payload)
        : await createRole(payload);

      if (success) {
        setOpen(false);
        handleResetForm();
      }
    } catch (error) {
      if (error?.errorFields) return;
      if (!error?.response?.data) {
        message.error("Có lỗi xảy ra, vui lòng thử lại!");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Handle search input change
  const handleSearch = (value) => {
    setSearchText(value);
    resetPage();
  };

  const activeFilterCount = sortBy !== "ID_ASC" ? 1 : 0;

  const filteredRoles = useMemo(() => {
    const needle = normalizeVietnamese(deferredSearch);
    const list = needle
      ? roles.filter((role) => role._searchIndex.includes(needle))
      : roles;
    return [...list].sort((a, b) => {
      if (sortBy === "ID_DESC") return Number(b.id || 0) - Number(a.id || 0);
      if (sortBy === "NAME_ASC") {
        return String(a.name || "").localeCompare(String(b.name || ""), "vi");
      }
      return Number(a.id || 0) - Number(b.id || 0);
    });
  }, [roles, deferredSearch, sortBy]);

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    handlePageSizeChange,
    totalItems,
    totalPages,
    paginatedData,
    resetPage,
  } = useClientPagination(filteredRoles, 10);

  const visibleRoleCount = roles.length;

  const columns = [
    {
      title: "ID",
      dataIndex: "id",
      key: "id",
      width: 78,
      render: (id) => <span className="font-mono font-semibold text-ink">#{id}</span>,
    },
    {
      title: "Tên vai trò",
      dataIndex: "name",
      key: "name",
      width: 220,
      render: (name) => {
        const meta = getRoleMeta(name);
        return (
          <div className="inline-flex items-center gap-2">
            <Tag color={meta.color} className="!m-0 !font-mono !font-bold !text-[11.5px]">
              {name}
            </Tag>
            <span className="text-[12.5px] font-medium text-[#52525b]">
              {meta.label}
            </span>
          </div>
        );
      },
    },
    {
      title: "Mô tả vai trò",
      dataIndex: "description",
      key: "description",
      width: 320,
      render: (desc) => (
        <span className="text-[13px] text-[#52525b]">{desc || "—"}</span>
      ),
    },
    ActionColumn(handleEditData, deleteRole),
  ].filter(Boolean);

  return (
    <div className="size-page">
      <div className="content-wrapper">
        <div className="mb-3">
          <h2 className="page-title !mb-1">Quản lý Vai trò</h2>
          <p className="text-[12.5px] text-[#71717a] m-0">
            Cấu hình các nhóm vai trò người dùng &amp; vận hành (vai trò tối cao ADMIN được hệ thống bảo vệ riêng)
          </p>
        </div>

        <AdminStatStrip
          loading={loading && filteredRoles.length === 0}
          items={[
            {
              key: "active",
              label: "Vai trò đang quản lý",
              value: filteredRoles.length,
              hint: "Hiển thị các nhóm quyền cho phép",
              icon: Shield,
              tone: "neutral",
            },
            {
              key: "available",
              label: "Có thể tạo thêm",
              value: availableRoles.length,
              hint:
                availableRoles.length > 0
                  ? availableRoles.join(", ")
                  : "Đã tạo đủ vai trò cho phép",
              icon: CheckCircle2,
              tone: availableRoles.length > 0 ? "green" : "blue",
            },
            {
              key: "protected",
              label: "Vai trò được bảo vệ",
              value: 1,
              hint: "ADMIN tối cao không hiển thị công khai",
              icon: Lock,
              tone: "amber",
            },
          ]}
        />

        <AdminPageToolbar
          searchValue={searchText}
          onSearchChange={handleSearch}
          searchPlaceholder="Tìm kiếm theo tên, mô tả vai trò..."
          sortValue={sortBy}
          onSortChange={(val) => {
            setSortBy(val);
            resetPage();
          }}
          sortOptions={[
            { value: "ID_ASC", label: "ID tăng dần" },
            { value: "ID_DESC", label: "ID giảm dần" },
            { value: "NAME_ASC", label: "Tên A → Z" },
          ]}
          activeFilterCount={activeFilterCount}
          onResetFilters={() => {
            setSearchText("");
            setSortBy("ID_ASC");
            resetPage();
          }}
          resultText={
            activeFilterCount > 0 || searchText.trim()
              ? `Tìm thấy ${filteredRoles.length} / ${visibleRoleCount} vai trò cho phép`
              : null
          }
          onRefresh={refetch}
          refreshLoading={loading}
          actionLabel="Thêm vai trò mới"
          actionIcon={<PlusOutlined />}
          actionDisabled={availableRoles.length === 0}
          actionTooltip={
            availableRoles.length === 0
              ? "Đã tạo đủ tất cả vai trò cho phép"
              : undefined
          }
          onAction={() => {
            setEditRole(null);
            form.resetFields();
            setOpen(true);
          }}
        />

        <Modal
          title={
            <AdminModalTitle
              icon={editRole ? Pencil : ShieldPlus}
              tone={editRole ? "edit" : "primary"}
              title={editRole ? "Cập nhật vai trò" : "Thêm vai trò mới"}
              subtitle={
                editRole
                  ? `Đang chỉnh sửa #${editRole.id} · ${editRole.name}`
                  : "Vai trò tối cao ADMIN được hệ thống bảo vệ riêng"
              }
            />
          }
          open={open}
          onOk={handleModalOk}
          onCancel={submitting ? undefined : handleCancel}
          okText={editRole ? "Lưu thay đổi" : "Thêm vai trò"}
          cancelText="Hủy"
          confirmLoading={submitting}
          maskClosable={!submitting}
          destroyOnClose
          centered
          width={500}
        >
          <Form
            form={form}
            layout="vertical"
            onFinish={handleModalOk}
            requiredMark="optional"
          >
            <Form.Item
              name="name"
              label="Tên vai trò"
              rules={[
                { required: true, message: "Vui lòng chọn vai trò!" },
                {
                  pattern: /^(USER|MANAGER|SUPPLIER|STAFF|SELLER|SUPPORT|MARKETING)$/,
                  message: "Vai trò không hợp lệ hoặc được bảo vệ!",
                },
              ]}
            >
              <Select
                placeholder="Chọn vai trò"
                disabled={Boolean(editRole) || !availableRoles.length}
              >
                {(editRole ? [editRole.name] : availableRoles).map((role) => (
                  <Select.Option key={role} value={role}>
                    {role}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>

            <Form.Item
              name="description"
              label="Mô tả vai trò"
              rules={[
                { required: true, message: "Vui lòng nhập mô tả vai trò!" },
                { max: 255, message: "Mô tả tối đa 255 ký tự!" },
              ]}
              className="!mb-1"
            >
              <Input.TextArea
                placeholder="Mô tả ngắn quyền hạn & phạm vi công việc..."
                autoSize={{ minRows: 3, maxRows: 5 }}
                maxLength={255}
                showCount
              />
            </Form.Item>
          </Form>
        </Modal>

        {isMobile ? (
          <AdminMobileList
            items={paginatedData}
            loading={loading}
            emptyText="Không có vai trò nào phù hợp."
            hint="Chạm vào vai trò để xem mô tả, chỉnh sửa hoặc xóa."
            onItemClick={setMobileDetailRole}
            renderLeading={() => (
              <div className="w-10 h-10 rounded-lg bg-[#f4f4f5] border border-[#e4e4e7] flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4 text-[#09090b]" aria-hidden="true" />
              </div>
            )}
            renderTitle={(role) => role.name}
            renderSubtitle={(role) => role.description || `Mã: #${role.id}`}
          />
        ) : (
          <div className="table-container">
            <Table
              pagination={false}
              columns={columns}
              loading={loading}
              scroll={{ x: 700 }}
              dataSource={paginatedData.map((role) => ({
                ...role,
                key: role.id,
              }))}
            />
          </div>
        )}

        <AdminMobileSheet
          open={Boolean(mobileDetailRole)}
          onClose={() => setMobileDetailRole(null)}
          code={mobileDetailRole?.id}
          badge={{ label: "Vai trò hệ thống", color: "blue" }}
          title={mobileDetailRole?.name}
          fields={[
            { label: "Mã vai trò", value: mobileDetailRole?.id ? `#${mobileDetailRole.id}` : "—", mono: true },
            { label: "Tên vai trò", value: mobileDetailRole?.name || "—", mono: true },
            {
              label: "Mô tả quyền hạn",
              value: mobileDetailRole?.description || "Chưa có mô tả",
              fullWidth: true,
            },
          ]}
          onEdit={mobileDetailRole ? () => handleEditData(mobileDetailRole) : null}
          onDelete={mobileDetailRole ? () => deleteRole(mobileDetailRole.id) : null}
          deleteTitle={`Xóa vai trò "${mobileDetailRole?.name}"?`}
        />
        
        <AdminPaginationBar
          totalPages={totalPages}
          totalItems={totalItems}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          pageSize={pageSize}
          handlePageSizeChange={handlePageSizeChange}
          itemLabel="vai trò"
        />
      </div>
    </div>
  );
};

export default Roles;
