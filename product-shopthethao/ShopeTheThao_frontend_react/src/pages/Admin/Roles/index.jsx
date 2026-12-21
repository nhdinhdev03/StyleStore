import React, { useState } from "react";
import {
  Table,
  Modal,
  Form,
  Input,
  Select,
  Tag,
  message,
} from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { Pencil, Shield, ShieldPlus } from "lucide-react";
import { useRolesManagement } from "hooks/useRolesManagement";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
} from "components/Admin";
import AdminModalTitle from "components/Admin/common/AdminModalTitle";
import "./roles.scss";
import ActionColumn from "components/Admin/tableColumns/ActionColumn";
import { useAvailableRoles } from 'hooks/useAvailableRoles';
import { getRoleMeta } from "hooks/roles";
import { matchesVietnamese } from "utils/vietnameseSearch";

const Roles = () => {
  const isMobile = useIsMobileViewport(768);
  const [open, setOpen] = useState(false);
  const [editRole, setEditRole] = useState(null);
  const [mobileDetailRole, setMobileDetailRole] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();
  const [searchText, setSearchText] = useState("");

  const {
    roles,
    loading,
    totalItems,
    totalPages,
    currentPage,
    pageSize,
    setCurrentPage,
    handlePageSizeChange,
    createRole,
    updateRole,
    deleteRole,
    refetch,
  } = useRolesManagement();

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
  };

  const getFilteredRoles = () => {
    const visibleRoles = (roles || []).filter(
      (role) => String(role?.name || "").toUpperCase() !== "ADMIN"
    );
    if (!searchText) return visibleRoles;

    return visibleRoles.filter((role) =>
      matchesVietnamese(searchText, role.name, role.description, role.id)
    );
  };

  const filteredRoles = getFilteredRoles();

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
            <span className="text-[12.5px] font-medium text-[#475569]">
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
        <span className="text-[13px] text-[#334155]">{desc || "—"}</span>
      ),
    },
    ActionColumn(handleEditData, deleteRole),
  ].filter(Boolean);

  return (
    <div className="size-page">
      <div className="content-wrapper">
        <div className="mb-3">
          <h2 className="page-title !mb-1">Quản lý Vai trò</h2>
          <p className="text-[12.5px] text-[#64748B] m-0">
            Cấu hình các nhóm vai trò người dùng &amp; vận hành (vai trò tối cao ADMIN được hệ thống bảo vệ riêng)
          </p>
        </div>

        <AdminPageToolbar
          searchValue={searchText}
          onSearchChange={handleSearch}
          searchPlaceholder="Tìm kiếm theo tên, mô tả vai trò..."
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
            items={filteredRoles}
            loading={loading}
            emptyText="Không có vai trò nào phù hợp."
            hint="Chạm vào vai trò để xem mô tả, chỉnh sửa hoặc xóa."
            onItemClick={setMobileDetailRole}
            renderLeading={() => (
              <div className="w-10 h-10 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4 text-[#0B1324]" aria-hidden="true" />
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
              dataSource={filteredRoles.map((role) => ({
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
