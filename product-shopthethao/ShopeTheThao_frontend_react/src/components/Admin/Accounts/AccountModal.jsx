import React, { useState } from "react";
import { Modal, Form, Input, Select, DatePicker, Upload, Checkbox, Row, Col, Button, Space, Tag, Tooltip } from "components/ui/shadcn";
import { User as UserOutlined, Phone as PhoneOutlined, Mail as MailOutlined, Home as HomeOutlined, Unlock as UnlockOutlined } from "lucide-react";
import { Lock, Pencil, UserPlus } from "lucide-react";
import AdminModalTitle from "components/Admin/common/AdminModalTitle";

const AccountModal = ({
  open,
  editUser,
  form,
  FileList,
  handleCancel,
  handleChange,
  onPreview,
  handleStatusChange,
  handleModalOk,
  submitting = false,
}) => {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const isLockedAccount = editUser && editUser.status === 0;

  const handleModalCancel = () => {
    if (submitting) return;
    if (isUnlocked) {
      Modal.warning({
        title: "Không thể hủy",
        content: "Vui lòng cập nhật thông tin sau khi mở khóa tài khoản",
        okText: "Đã hiểu",
      });
      return;
    }
    handleCancel();
  };

  const handleUnlockAndDisable = (lockReasonId) => {
    Modal.confirm({
      title: "Xác nhận mở khóa",
      content: "Bạn có chắc chắn muốn mở khóa tài khoản này?",
      okText: "Đồng ý",
      cancelText: "Hủy",
      centered: true,
      onOk: () => {
        handleStatusChange(lockReasonId);
        setIsUnlocked(true);
      },
    });
  };

  const onModalOk = async () => {
    const ok = await handleModalOk();
    if (ok !== false) {
      setIsUnlocked(false);
    }
  };

  return (
    <Modal
      title={
        <AdminModalTitle
          icon={isLockedAccount ? Lock : editUser ? Pencil : UserPlus}
          tone={isLockedAccount ? "danger" : editUser ? "edit" : "primary"}
          title={
            editUser
              ? isLockedAccount
                ? "Chi tiết tài khoản bị khóa"
                : "Cập nhật tài khoản khách hàng"
              : "Thêm tài khoản khách hàng"
          }
          subtitle={
            editUser
              ? `@${editUser.id} · ${editUser.fullname || ""}`
              : "Tạo tài khoản mới với quyền khách hàng (USER)"
          }
        />
      }
      open={open}
      onOk={onModalOk}
      onCancel={handleModalCancel}
      okText={editUser ? "Lưu thay đổi" : "Thêm tài khoản"}
      cancelText="Hủy"
      confirmLoading={submitting}
      maskClosable={!submitting}
      destroyOnClose
      centered
      width={700}
    >
      <Form form={form} layout="vertical" validateTrigger="onBlur" requiredMark="optional">
        <Row gutter={16}>
          {/* User Name */}
          <Col xs={24} sm={12}>
            <Form.Item
              name="id"
              label="User Name"
              rules={[{ required: true, message: "Vui lòng nhập User Name!" }]}
            >
              <Input
                prefix={<UserOutlined className="text-[#94A3B8]" />}
                placeholder="Nhập User Name"
                disabled={Boolean(editUser) || isLockedAccount}
              />
            </Form.Item>
          </Col>

          {/* Fullname */}
          <Col xs={24} sm={12}>
            <Form.Item
              name="fullname"
              label="Họ tên"
              rules={[{ required: true, message: "Vui lòng nhập họ tên!" }]}
            >
              <Input
                prefix={<UserOutlined className="text-[#94A3B8]" />}
                placeholder="Nhập họ tên"
                disabled={isLockedAccount}
              />
            </Form.Item>
          </Col>

          {/* Phone */}
          <Col xs={24} sm={12}>
            <Form.Item
              name="phone"
              label="Số điện thoại"
              getValueFromEvent={(e) => e.target.value.replace(/\s+/g, "")}
              rules={[
                {
                  pattern: /^[0-9+]{8,15}$/,
                  message: "Gồm 8–15 chữ số hoặc dấu +!",
                },
              ]}
            >
              <Input
                prefix={<PhoneOutlined className="text-[#94A3B8]" />}
                placeholder="Nhập số điện thoại"
                maxLength={15}
                disabled={isLockedAccount}
              />
            </Form.Item>
          </Col>

          {/* Email */}
          <Col xs={24} sm={12}>
            <Form.Item
              name="email"
              label="Email"
              rules={[
                { type: "email", message: "Định dạng email không hợp lệ!" },
              ]}
            >
              <Input
                prefix={<MailOutlined className="text-[#94A3B8]" />}
                placeholder="Nhập email"
                disabled={isLockedAccount}
              />
            </Form.Item>
          </Col>

          {/* Address */}
          <Col xs={24} sm={12}>
            <Form.Item
              name="address"
              label="Địa chỉ"
            >
              <Input
                prefix={<HomeOutlined className="text-[#94A3B8]" />}
                placeholder="Nhập địa chỉ"
                disabled={isLockedAccount}
              />
            </Form.Item>
          </Col>

          {/* Birthday */}
          <Col xs={24} sm={12}>
            <Form.Item
              name="birthday"
              label="Ngày sinh"
            >
              <DatePicker
                format="DD/MM/YYYY"
                placeholder="Chọn ngày sinh"
                style={{ width: "100%" }}
                disabled={isLockedAccount}
              />
            </Form.Item>
          </Col>

          {/* Gender */}
          <Col xs={24} sm={12}>
            <Form.Item
              name="gender"
              label="Giới tính"
            >
              <Select
                placeholder="Chọn giới tính"
                disabled={isLockedAccount}
              >
                <Select.Option value="M">Nam giới</Select.Option>
                <Select.Option value="F">Nữ giới</Select.Option>
                <Select.Option value="O">Khác</Select.Option>
              </Select>
            </Form.Item>
          </Col>

          {/* Image Upload */}
          <Col xs={24} sm={12}>
            <Form.Item
              label="Ảnh đại diện"
              name="image"
            >
              <Upload
                beforeUpload={() => false}
                accept=".png,.jpg,.jpeg,.webp"
                listType="picture-card"
                onChange={handleChange}
                onPreview={onPreview}
                fileList={FileList}
                maxCount={1}
                disabled={isLockedAccount}
              >
                {FileList.length < 1 && "+ Upload"}
              </Upload>
            </Form.Item>
          </Col>

          {/* Verified Status */}
          {editUser && (
            <Col xs={24} sm={12}>
              <Form.Item
                name="verified"
                label="Xác thực"
                valuePropName="checked"
                initialValue={true}
              >
                <Checkbox disabled={isLockedAccount}>Đã xác thực</Checkbox>
              </Form.Item>
            </Col>
          )}

          {/* Read-only Account Status */}
          {editUser && (
            <Col xs={24} sm={12}>
              <Form.Item label="Trạng thái tài khoản">
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <Tag
                    color={editUser.status === 1 ? "success" : "error"}
                    style={{ width: "fit-content", margin: 0 }}
                  >
                    {editUser.status === 1 ? "Đang hoạt động" : "Đang bị khóa"}
                  </Tag>
                  <span style={{ fontSize: 12, color: "#71717a" }}>
                    Dùng nút Khóa / Mở khóa tại cột Thao tác để đổi trạng thái.
                  </span>
                </div>
              </Form.Item>
            </Col>
          )}

          {/* Lock Reason & Unlock Button */}
          {editUser && editUser.lockReasons?.length > 0 && (
            <Col span={24}>
              <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] mb-3">
                <Space direction="vertical" style={{ width: "100%" }} size={8}>
                  <div className="text-[12.5px] text-[#991B1B]">
                    <strong>Tài khoản đang bị khóa.</strong>{" "}
                    {editUser.lockReasons[0]?.reason && (
                      <span>Lý do: {editUser.lockReasons[0].reason}</span>
                    )}
                  </div>
                  <Tooltip title="Nhấn để mở khóa tài khoản này">
                    <Button
                      type="primary"
                      danger
                      icon={<UnlockOutlined />}
                      onClick={() => handleUnlockAndDisable(editUser.lockReasons[0].id)}
                      className="w-full !h-[40px] !rounded-lg !font-semibold"
                    >
                      Mở khóa tài khoản
                    </Button>
                  </Tooltip>
                </Space>
              </div>
            </Col>
          )}

          {/* Password */}
          {!editUser && (
            <Col xs={24}>
              <Form.Item
                name="password"
                label="Mật khẩu"
                rules={[
                  { required: true, message: "Vui lòng nhập mật khẩu!" },
                  { min: 6, message: "Mật khẩu phải có ít nhất 6 ký tự!" },
                ]}
              >
                <Input.Password
                  placeholder="Nhập mật khẩu (tối thiểu 6 ký tự)"
                  disabled={isLockedAccount}
                />
              </Form.Item>
            </Col>
          )}
        </Row>
      </Form>
    </Modal>
  );
};

export default AccountModal;
