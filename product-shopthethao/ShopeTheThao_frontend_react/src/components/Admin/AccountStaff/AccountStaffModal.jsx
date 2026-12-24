import React, { useState } from "react";
import { Modal, Form, Input, Select, DatePicker, Upload, Checkbox, Row, Col, Button, Space, Tag, Tooltip } from "components/ui/shadcn";
import { User as UserOutlined, Phone as PhoneOutlined, Mail as MailOutlined, Home as HomeOutlined, Unlock as UnlockOutlined } from "lucide-react";
import dayjs from "dayjs";
import { Lock, Pencil, UserPlus } from "lucide-react";
import AdminModalTitle from "components/Admin/common/AdminModalTitle";
import { getRoleMeta } from "hooks/roles";

const AccountStaffModal = ({
  open,
  editUser,
  form,
  FileList,
  statusChecked,
  handleCancel,
  handleChange,
  onPreview,
  handleStatusChange,
  handleModalOk,
  availableRoles = [],
  canAssignAdmin = false,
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

  React.useEffect(() => {
    if (editUser) {
      const formData = {
        ...editUser,
        birthday: editUser.birthday ? dayjs(editUser.birthday) : null,
        lockReasons: editUser?.lockReasons?.[0]?.reason || "",
      };
      form.setFieldsValue(formData);
    }
  }, [editUser, form]);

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
                : "Cập nhật tài khoản nhân sự"
              : "Thêm tài khoản nhân sự"
          }
          subtitle={
            editUser
              ? `@${editUser.id} · ${editUser.fullname || ""}`
              : "Chọn chức vụ ban đầu (quyền tối cao ADMIN được bảo vệ)"
          }
        />
      }
      open={open}
      onOk={onModalOk}
      onCancel={handleModalCancel}
      okText={editUser ? "Lưu thay đổi" : "Thêm nhân viên"}
      cancelText="Hủy"
      confirmLoading={submitting}
      maskClosable={!submitting}
      destroyOnClose
      centered
      width={700}
    >
      <Form
        form={form}
        layout="vertical"
        validateTrigger="onBlur"
        requiredMark="optional"
        initialValues={{
          verified: true,
          status: statusChecked,
          birthday: null,
          role: ["STAFF"],
        }}
      >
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
                { required: true, message: "Vui lòng nhập số điện thoại!" },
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
                {
                  required: true,
                  type: "email",
                  message: "Vui lòng nhập email hợp lệ!",
                },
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
              rules={[{ required: true, message: "Vui lòng nhập địa chỉ!" }]}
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
              rules={[
                {
                  required: true,
                  message: "Vui lòng chọn ngày sinh!",
                },
                {
                  validator: (_, value) => {
                    if (!value) {
                      return Promise.reject("Vui lòng chọn ngày sinh!");
                    }
                    if (!dayjs.isDayjs(value)) {
                      return Promise.reject("Ngày không hợp lệ!");
                    }
                    if (value.isAfter(dayjs())) {
                      return Promise.reject(
                        "Ngày sinh không thể trong tương lai!"
                      );
                    }
                    return Promise.resolve();
                  },
                },
              ]}
            >
              <DatePicker
                format="DD/MM/YYYY"
                placeholder="Chọn ngày sinh"
                style={{ width: "100%" }}
                disabledDate={(current) =>
                  current && current > dayjs().endOf("day")
                }
                disabled={isLockedAccount}
              />
            </Form.Item>
          </Col>

          {/* Gender */}
          <Col xs={24} sm={12}>
            <Form.Item
              name="gender"
              label="Giới tính"
              rules={[{ required: true, message: "Vui lòng chọn giới tính!" }]}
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
                <Checkbox disabled={isLockedAccount}>
                  Đã xác thực
                </Checkbox>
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
                      onClick={() =>
                        handleUnlockAndDisable(editUser.lockReasons[0].id)
                      }
                      className="w-full !h-[40px] !rounded-lg !font-semibold"
                    >
                      Mở khóa tài khoản
                    </Button>
                  </Tooltip>
                </Space>
              </div>
            </Col>
          )}

          {/* Initial Role(s) when creating new staff */}
          {!editUser && availableRoles.length > 0 && (
            <Col xs={24}>
              <Form.Item
                name="role"
                label="Chức vụ / Vai trò ban đầu"
                rules={[
                  {
                    required: true,
                    type: "array",
                    min: 1,
                    message: "Vui lòng chọn ít nhất một vai trò!",
                  },
                ]}
              >
                <Select
                  mode="multiple"
                  placeholder="Chọn chức vụ cho nhân viên"
                  optionLabelProp="label"
                >
                  {availableRoles
                    .filter(
                      (r) =>
                        canAssignAdmin ||
                        String(r.name || "").toUpperCase() !== "ADMIN"
                    )
                    .map((r) => {
                      const meta = getRoleMeta(r.name);
                      return (
                        <Select.Option
                          key={r.id}
                          value={r.name}
                          label={`${meta.label} (${r.name})`}
                        >
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 py-0.5">
                            <Tag color={meta.color} style={{ marginInlineEnd: 0 }}>
                              {r.name}
                            </Tag>
                            <span className="font-medium">{meta.label}</span>
                            {r.description && (
                              <span style={{ color: "#71717a", fontSize: 12 }}>
                                — {r.description}
                              </span>
                            )}
                          </div>
                        </Select.Option>
                      );
                    })}
                </Select>
              </Form.Item>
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

export default AccountStaffModal;
