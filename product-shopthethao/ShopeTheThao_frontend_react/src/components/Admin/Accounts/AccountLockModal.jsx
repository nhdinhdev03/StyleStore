import React, { useEffect } from "react";
import { Modal, Form, Input, Button, Tag } from "components/ui/shadcn";
import { Lock } from "lucide-react";

const AccountLockModal = ({ open, account, loading, onCancel, onConfirm }) => {
  const [form] = Form.useForm();

  useEffect(() => {
    if (open && account) {
      form.resetFields();
    }
  }, [open, account, form]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      await onConfirm(values.reason.trim());
    } catch {
      // Form validation errors handled inline by AntD Form
    }
  };

  return (
    <Modal
      open={open}
      title={
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Lock size={17} strokeWidth={2.2} style={{ color: "#b91c1c" }} aria-hidden="true" />
          <span>Khóa tài khoản</span>
        </div>
      }
      onCancel={onCancel}
      width={480}
      destroyOnClose
      footer={
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <Button onClick={onCancel} disabled={loading}>
            Hủy
          </Button>
          <Button
            type="primary"
            danger
            loading={loading}
            onClick={handleSubmit}
            style={{
              backgroundColor: "#b91c1c",
              borderColor: "#b91c1c",
              color: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Lock size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>Xác nhận khóa</span>
          </Button>
        </div>
      }
    >
      {account && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14, paddingTop: 4 }}>
          <div
            style={{
              padding: "12px 14px",
              borderRadius: 8,
              backgroundColor: "#fafaf8",
              border: "1px solid #e6e4df",
              fontSize: 13,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <strong style={{ color: "#141413" }}>
                {account.fullname || account.id}
              </strong>
              <Tag color="purple" style={{ margin: 0 }}>
                {account.id}
              </Tag>
            </div>
            {account.email && (
              <div style={{ fontSize: 12, color: "#71717a", marginTop: 4 }}>
                {account.email}
              </div>
            )}
          </div>

          <Form form={form} layout="vertical" requiredMark="optional">
            <Form.Item
              name="reason"
              label={
                <span>
                  Lý do khóa <span style={{ color: "#b91c1c" }}>*</span>
                </span>
              }
              rules={[
                { required: true, message: "Vui lòng nhập lý do khóa tài khoản." },
                {
                  validator: (_, value) =>
                    value && value.trim().length > 0
                      ? Promise.resolve()
                      : Promise.reject(new Error("Lý do khóa không được chỉ chứa khoảng trắng.")),
                },
              ]}
              style={{ marginBottom: 4 }}
            >
              <Input.TextArea
                rows={3}
                autoFocus
                maxLength={500}
                showCount
                placeholder="Nhập lý do khóa tài khoản (ví dụ: Vi phạm điều khoản, spam đơn hàng...)"
              />
            </Form.Item>
          </Form>
        </div>
      )}
    </Modal>
  );
};

export default AccountLockModal;
