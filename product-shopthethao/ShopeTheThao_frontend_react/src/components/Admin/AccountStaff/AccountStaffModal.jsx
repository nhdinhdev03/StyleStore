import React, { useState } from "react";
import {
  Modal,
  Form,
  Input,
  Select,
  DatePicker,
  Upload,
  Checkbox,
  Row,
  Col,
  Button,
  Space,
  Tag,
  Tooltip,
} from "antd";
import {
  UserOutlined,
  PhoneOutlined,
  MailOutlined,
  HomeOutlined,
  UnlockOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { Modal as AntModal } from "antd";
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
  handleStatus,
  handleStatusChange,
  handleResetForm,
  handleModalOk,
  availableRoles = [],
  canAssignAdmin = false,
}) => {
  // Thêm biến kiểm tra tài khoản bị khóa
  // Add state to track if form should be disabled
  const [isFormDisabled, setIsFormDisabled] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const isLockedAccount = editUser && editUser.status === 0;

  // Modify the handleCancel function
  const handleModalCancel = () => {
    if (isUnlocked) {
      AntModal.warning({
        title: "Không thể hủy",
        content: "Vui lòng cập nhật thông tin sau khi mở khóa tài khoản",
        okText: "Đã hiểu",
      });
      return;
    }
    handleCancel();
  };

  // Modify the handleUnlockAndDisable function
  const handleUnlockAndDisable = (lockReasonId) => {
    AntModal.confirm({
      title: "Xác nhận mở khóa",
      content: "Bạn có chắc chắn muốn mở khóa tài khoản này?",
      okText: "Đồng ý",
      cancelText: "Hủy",
      onOk: () => {
        handleStatusChange(lockReasonId);
        setIsFormDisabled(false);
        setIsUnlocked(true);
        form.setFieldsValue({ status: true });
        AntModal.success({
          title: "Mở khóa thành công",
          content: "Vui lòng cập nhật thông tin để hoàn tất",
          okText: "Đã hiểu",
        });
      },
    });
  };

  // Modify handleModalOk to reset the unlocked state
  const onModalOk = () => {
    handleModalOk();
    setIsUnlocked(false);
  };

  // Remove defaultValue and use Form's initialValues instead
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
        editUser
          ? isLockedAccount
            ? "Chi tiết tài khoản bị khóa"
            : "Cập nhật tài khoản"
          : "Thêm tài khoản mới"
      }
      open={open}
      footer={null}
      onCancel={handleModalCancel}
      width={700}
    >
      <Form
        form={form}
        layout="vertical"
        validateTrigger="onBlur"
        initialValues={{
          verified: true,
          status: statusChecked,
          birthday: null, // Add explicit null initialization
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
                prefix={<UserOutlined />}
                placeholder="Nhập User Name"
                disabled={isLockedAccount || isFormDisabled}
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
                prefix={<UserOutlined />}
                placeholder="Nhập họ tên"
                disabled={isLockedAccount || isFormDisabled}
              />
            </Form.Item>
          </Col>

          {/* Phone */}
          <Col xs={24} sm={12}>
            <Form.Item
              name="phone"
              label="Số điện thoại"
              rules={[
                { required: true, message: "Vui lòng nhập số điện thoại!" },
              ]}
            >
              <Input
                prefix={<PhoneOutlined />}
                placeholder="Nhập số điện thoại"
                disabled={isLockedAccount || isFormDisabled}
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
                prefix={<MailOutlined />}
                placeholder="Nhập email"
                disabled={isLockedAccount || isFormDisabled}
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
                prefix={<HomeOutlined />}
                placeholder="Nhập địa chỉ"
                disabled={isLockedAccount || isFormDisabled}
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
                disabled={isLockedAccount || isFormDisabled}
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
                disabled={isLockedAccount || isFormDisabled}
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
              rules={[{ required: true, message: "Vui lòng chọn ảnh!" }]}
            >
              <Upload
                beforeUpload={() => false}
                accept=".png, .jpg"
                listType="picture-card"
                onChange={handleChange}
                onPreview={onPreview}
                fileList={FileList}
                maxCount={1}
                disabled={isLockedAccount || isFormDisabled}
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
                <Checkbox disabled={isLockedAccount || isFormDisabled}>
                  Đã xác thực
                </Checkbox>
              </Form.Item>
            </Col>
          )}

          {/* Read-only Account Status (Lock/Unlock is handled independently via ActionColumn) */}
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
                    Sử dụng nút Khóa / Mở khóa tại cột Thao tác để thay đổi trạng thái.
                  </span>
                </div>
              </Form.Item>
            </Col>
          )}

          {/* Xóa lý do khóa Button - Enhanced UI */}
          {editUser && editUser.lockReasons?.length > 0 && (
            <Col span={24}>
              <div
                style={{
                  padding: "16px",
                  background: "#f6f6f6",
                  borderRadius: "8px",
                  marginBottom: "16px",
                }}
              >
                <Space direction="vertical" style={{ width: "100%" }}>
                  <div style={{ color: "#666", marginBottom: "8px" }}>
                    Tài khoản hiện đang bị khóa
                  </div>
                  <Tooltip title="Nhấn để mở khóa tài khoản này">
                    <Button
                      type="primary"
                      danger
                      icon={<UnlockOutlined />}
                      onClick={() =>
                        handleUnlockAndDisable(editUser.lockReasons[0].id)
                      }
                      style={{
                        width: "100%",
                        height: "40px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "8px",
                      }}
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
                          <Space>
                            <Tag color={meta.color} style={{ marginInlineEnd: 0 }}>
                              {r.name}
                            </Tag>
                            <span>{meta.label}</span>
                            {r.description && (
                              <span style={{ color: "#64748b", fontSize: 12 }}>
                                — {r.description}
                              </span>
                            )}
                          </Space>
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
                  placeholder="Nhập mật khẩu"
                  disabled={isLockedAccount || isFormDisabled}
                />
              </Form.Item>
            </Col>
          )}
        </Row>
        {/* Action Buttons */}
        <Space
          style={{
            display: "flex",
            justifyContent: "flex-end",
            width: "100%",
          }}
        >
          <Button
            onClick={handleResetForm}
            disabled={isFormDisabled || isUnlocked}
          >
            Làm mới
          </Button>
          <Button type="primary" onClick={onModalOk}>
            {editUser ? "Cập nhật" : "Thêm mới"}
          </Button>
        </Space>
      </Form>
    </Modal>
  );
};

export default AccountStaffModal;
