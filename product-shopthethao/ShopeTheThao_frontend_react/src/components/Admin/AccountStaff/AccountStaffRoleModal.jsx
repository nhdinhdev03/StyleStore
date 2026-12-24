import React, { useEffect, useMemo, useState } from "react";
import { Modal, Select, Input, Space, Tag, Alert, Button } from "components/ui/shadcn";
import { ShieldAlert, UserCog } from "lucide-react";
import UserAvatar from "components/Admin/Accounts/UserAvatar";
import { getRoleMeta } from "hooks/roles";

const AccountStaffRoleModal = ({
  open,
  account,
  availableRoles = [],
  currentUserId = null,
  loading = false,
  onCancel,
  onConfirm,
}) => {
  const [selectedRoleIds, setSelectedRoleIds] = useState([]);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open && account) {
      const currentIds = Array.isArray(account.roles)
        ? account.roles.map((r) => Number(r.id)).filter((id) => !Number.isNaN(id))
        : [];
      setSelectedRoleIds(currentIds);
      setReason("");
      setError("");
    }
  }, [open, account]);

  const roleById = useMemo(() => {
    const map = new Map();
    (availableRoles || []).forEach((r) => map.set(Number(r.id), r));
    return map;
  }, [availableRoles]);

  const isSelf = Boolean(
    currentUserId && account?.id && String(currentUserId) === String(account.id)
  );

  const selectedNames = useMemo(
    () =>
      selectedRoleIds
        .map((id) => roleById.get(Number(id))?.name)
        .filter(Boolean)
        .map((n) => String(n).toUpperCase()),
    [selectedRoleIds, roleById]
  );

  const hadAdmin = useMemo(
    () =>
      Array.isArray(account?.roles) &&
      account.roles.some((r) => String(r?.name || "").toUpperCase() === "ADMIN"),
    [account]
  );

  const grantsNewAdmin = !hadAdmin && selectedNames.includes("ADMIN");
  const removesSelfAdmin = isSelf && hadAdmin && !selectedNames.includes("ADMIN");

  const handleSubmit = () => {
    if (!selectedRoleIds.length) {
      setError("Vui lòng chọn ít nhất một vai trò.");
      return;
    }
    if (removesSelfAdmin) {
      setError("Bạn không thể tự gỡ quyền ADMIN của chính mình.");
      return;
    }
    setError("");
    onConfirm({
      roleIds: selectedRoleIds.map((id) => Number(id)),
      reason: reason.trim(),
    });
  };

  return (
    <Modal
      open={open}
      title={
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <UserCog size={18} strokeWidth={2} />
          <span>Thay đổi vai trò / chức vụ</span>
        </div>
      }
      onCancel={onCancel}
      width={540}
      destroyOnClose
      footer={[
        <Button key="cancel" onClick={onCancel} disabled={loading}>
          Hủy
        </Button>,
        <Button
          key="submit"
          type="primary"
          loading={loading}
          disabled={removesSelfAdmin || selectedRoleIds.length === 0}
          onClick={handleSubmit}
        >
          Lưu vai trò
        </Button>,
      ]}
    >
      {account && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingTop: 4 }}>
          {/* Staff info card */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "12px 14px",
              background: "#fafafa",
              border: "1px solid #e4e4e7",
              borderRadius: 10,
            }}
          >
            <UserAvatar
              src={account.image}
              name={account.fullname || account.id}
              size={44}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontWeight: 600, color: "#09090b", fontSize: 15 }}>
                {account.fullname || account.id}{" "}
                <span style={{ fontWeight: 400, color: "#71717a", fontSize: 13 }}>
                  ({account.id})
                </span>
              </div>
              <div style={{ color: "#71717a", fontSize: 13, overflow: "hidden", textOverflow: "ellipsis" }}>
                {account.email || "Chưa cập nhật email"}
              </div>
              <div style={{ marginTop: 6 }}>
                <Space size={[4, 4]} wrap>
                  <span style={{ fontSize: 12, color: "#52525b" }}>Hiện tại:</span>
                  {Array.isArray(account.roles) && account.roles.length > 0 ? (
                    account.roles.map((r) => {
                      const meta = getRoleMeta(r.name);
                      return (
                        <Tag key={r.id} color={meta.color} style={{ marginInlineEnd: 0 }}>
                          {meta.label} ({r.name})
                        </Tag>
                      );
                    })
                  ) : (
                    <Tag color="default">Chưa có</Tag>
                  )}
                </Space>
              </div>
            </div>
          </div>

          {/* Role selector */}
          <div>
            <label
              style={{
                display: "block",
                fontWeight: 600,
                fontSize: 13,
                color: "#27272a",
                marginBottom: 6,
              }}
            >
              Chức vụ / Vai trò mới <span style={{ color: "#dc2626" }}>*</span>
            </label>
            <Select
              mode="multiple"
              style={{ width: "100%" }}
              placeholder="Chọn một hoặc nhiều vai trò..."
              value={selectedRoleIds}
              onChange={(vals) => {
                setSelectedRoleIds(vals);
                if (error) setError("");
              }}
              optionLabelProp="label"
              showSearch
              optionFilterProp="searchText"
              disabled={loading}
            >
              {(availableRoles || [])
                .filter((role) => String(role?.name || "").toUpperCase() !== "ADMIN")
                .map((role) => {
                const meta = getRoleMeta(role.name);
                const desc = role.description || meta.description;
                return (
                  <Select.Option
                    key={role.id}
                    value={Number(role.id)}
                    label={`${meta.label} (${role.name})`}
                    searchText={`${role.name} ${meta.label} ${desc}`}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                        padding: "2px 0",
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 500, color: "#09090b" }}>
                          {meta.label}
                        </div>
                        {desc && (
                          <div style={{ fontSize: 12, color: "#71717a" }}>
                            {desc}
                          </div>
                        )}
                      </div>
                      <Tag color={meta.color} style={{ marginInlineEnd: 0 }}>
                        {role.name}
                      </Tag>
                    </div>
                  </Select.Option>
                );
              })}
            </Select>
            {error && (
              <div style={{ color: "#dc2626", fontSize: 12, marginTop: 4 }}>
                {error}
              </div>
            )}
          </div>

          {grantsNewAdmin && (
            <Alert
              type="warning"
              showIcon
              icon={<ShieldAlert size={16} />}
              message="Cấp quyền Quản trị viên (ADMIN)"
              description="Tài khoản này sẽ có toàn quyền hệ thống, bao gồm Thùng rác, Nhật ký hoạt động chi tiết và thay đổi vai trò nhân sự."
            />
          )}

          {removesSelfAdmin && (
            <Alert
              type="error"
              showIcon
              message="Không thể tự gỡ quyền ADMIN của chính tài khoản đang đăng nhập."
            />
          )}

          {/* Optional reason */}
          <div>
            <label
              style={{
                display: "block",
                fontWeight: 500,
                fontSize: 13,
                color: "#27272a",
                marginBottom: 6,
              }}
            >
              Lý do / Ghi chú (tùy chọn — lưu vào nhật ký hoạt động)
            </label>
            <Input.TextArea
              rows={2}
              maxLength={255}
              showCount
              placeholder="Ví dụ: Thăng chức lên Quản lý vận hành theo quyết định tháng 12..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={loading}
            />
          </div>

          <div style={{ fontSize: 12, color: "#71717a", lineHeight: 1.5 }}>
            Quyền truy cập API có hiệu lực ngay lập tức. Nhân viên nên đăng xuất và đăng nhập lại để cập nhật đầy đủ menu giao diện theo chức vụ mới.
          </div>
        </div>
      )}
    </Modal>
  );
};

export default AccountStaffRoleModal;
