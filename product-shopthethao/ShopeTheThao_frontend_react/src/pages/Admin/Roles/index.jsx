import React, { useState } from "react";
import {
  Table,
  Button,
  Space,
  Modal,
  Form,
  Input,
  Select,
  message,
} from "antd";
import {
  CheckOutlined,
  FileTextOutlined,
  PlusOutlined,
  RedoOutlined,
} from "@ant-design/icons";
import { Shield } from "lucide-react";
import { useRolesManagement } from "hooks/useRolesManagement";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
} from "components/Admin";
import "./roles.scss";
import ActionColumn from "components/Admin/tableColumns/ActionColumn";
import { useAvailableRoles } from 'hooks/useAvailableRoles';
import { matchesVietnamese } from "utils/vietnameseSearch";

const Roles = () => {
  const isMobile = useIsMobileViewport(768);
  const [open, setOpen] = useState(false);
  const [editRole, setEditRole] = useState(null);
  const [mobileDetailRole, setMobileDetailRole] = useState(null);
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
    deleteRole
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
    try {
      const values = await form.validateFields();
      const success = editRole 
        ? await updateRole(editRole.id, values)
        : await createRole(values);
      
      if (success) {
        setOpen(false);
        handleResetForm();
      }
    } catch (error) {
      if (error.response?.data) {
        // message.error(error.response.data);
      } else {
        message.error('Có lỗi xảy ra, vui lòng thử lại!');
      }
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
      width: 180,
      render: (name) => <span className="font-semibold text-ink">{name}</span>,
    },
    {
      title: "Mô tả vai trò",
      dataIndex: "description",
      key: "description",
      width: 320,
    },
    ActionColumn(handleEditData, deleteRole),
  ].filter(Boolean);

  return (
    <div className="size-page">
      <div className="content-wrapper">
        <div className="mb-3">
          <h2 className="page-title">Quản lý Vai trò</h2>
        </div>

        <AdminPageToolbar
          searchValue={searchText}
          onSearchChange={handleSearch}
          searchPlaceholder="Tìm kiếm theo tên, mô tả vai trò..."
          actionLabel="Thêm vai trò mới"
          actionIcon={<PlusOutlined />}
          onAction={() => {
            setEditRole(null);
            form.resetFields();
            setOpen(true);
          }}
        />

        <Modal
          title={
            <>
              {editRole ? "✏️ Cập nhật vai trò" : "➕ Thêm vai trò mới"}
            </>
          }
          open={open}
          footer={null}
          onCancel={handleCancel}
        >
          <Form form={form} layout="vertical">
            <Form.Item
              name="name"
              label="Tên Vai trò"
              rules={[
                { required: true, message: "Vui lòng chọn Vai trò!" },
                {
                  pattern: /^(USER|MANAGER|SUPPLIER|STAFF|SELLER|SUPPORT|MARKETING)$/,
                  message: "Vai trò không hợp lệ hoặc được bảo vệ!"
                }
              ]}
            >
              <Select 
                placeholder="Chọn Vai trò"
                disabled={!availableRoles.length && !editRole}
              >
                {(editRole ? [editRole.name] : availableRoles).map(role => (
                  <Select.Option key={role} value={role}>
                    {role}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>

            {/* Trường Nhập Mô Tả Vai Trò */}
            <Form.Item
              name="description"
              label="Mô tả vai trò"
              rules={[
                { required: true, message: "Vui lòng nhập Mô tả vai trò!" },
              ]}
            >
              <Input
                prefix={<FileTextOutlined />}
                placeholder="Nhập Mô tả vai trò"
              />
            </Form.Item>
            <Space
              style={{
                display: "flex",
                justifyContent: "flex-end",
                width: "100%",
              }}
            >
              {!editRole && (
                <Button icon={<RedoOutlined />} onClick={handleResetForm}>
                  Làm mới
                </Button>
              )}
              <Button
                type="primary"
                icon={<CheckOutlined />}
                onClick={handleModalOk}
              >
                {editRole ? "Cập nhật" : "Thêm mới"}
              </Button>
            </Space>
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
