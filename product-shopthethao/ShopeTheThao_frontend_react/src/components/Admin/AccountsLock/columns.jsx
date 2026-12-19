import React from "react";
import { Space, Tooltip, Popconfirm } from "antd";
import { UnlockOutlined } from "@ant-design/icons";
import { Unlock, Eye } from "lucide-react";
import { Badge } from "components/ui";
import UserAvatar from "components/Admin/Accounts/UserAvatar";
import { AccountStatusTag } from "components/Admin/Accounts/AccountStatusBadges";

export const createColumns = (showUnlockModal) => [
  {
    title: "Thông tin tài khoản",
    children: [
      {
        title: "Tên tài khoản",
        dataIndex: "id",
        key: "id",
        width: 140,
        render: (id) => <span className="font-mono font-semibold text-ink">{id}</span>,
      },
      {
        title: "Họ tên & Email",
        dataIndex: "fullname",
        key: "fullname",
        width: 260,
        render: (text, record) => (
          <div className="user-info-cell">
            <UserAvatar
              src={record.image}
              name={text || record.id}
              size={38}
            />
            <div className="user-details">
              <div className="fullname">{text || "Chưa cập nhật"}</div>
              <div className="email">{record.email || "Chưa cập nhật"}</div>
            </div>
          </div>
        ),
      },
      {
        title: "Loại tài khoản",
        key: "accountType",
        width: 135,
        render: (_, record) => {
          const isStaff = record.roles?.some((role) => role.name === "STAFF");
          return (
            <Badge tone={isStaff ? "accent-soft" : "info"} dot size="xs">
              {isStaff ? "Nhân viên" : "Khách hàng"}
            </Badge>
          );
        },
      },
    ],
  },
  {
    title: "Thông tin khóa",
    children: [
      {
        title: "Trạng thái",
        key: "status",
        width: 120,
        render: () => <AccountStatusTag status={0} />,
      },
      {
        title: "Lý do khóa",
        dataIndex: "lockReasons",
        key: "lockReasons",
        width: 300,
        render: (lockReasons, record) => (
          <div className="lock-reason">
            {lockReasons?.length > 0 ? (
              lockReasons.map((reason) => (
                <div key={reason.id} className="reason-item">
                  {reason.reason}
                </div>
              ))
            ) : record.singleLockReason ? (
              <div className="reason-item">{record.singleLockReason}</div>
            ) : (
              <span className="no-reason">Không có lý do</span>
            )}
          </div>
        ),
      },
    ],
  },
  {
    title: "Thao tác",
    key: "actions",
    fixed: "right",
    align: "center",
    width: 108,
    render: (_, record) => (
      <Space size={6}>
        <Popconfirm
          title="Mở khóa tài khoản?"
          description={`Bạn có chắc chắn muốn mở khóa tài khoản ${record.fullname || record.id}?`}
          onConfirm={() => showUnlockModal(record)}
          okText="Mở khóa"
          cancelText="Hủy"
          icon={<UnlockOutlined className="text-[var(--ss-success)]" />}
        >
          <Tooltip title="Mở khóa tài khoản">
            <button
              type="button"
              className="ss-action-btn ss-action-btn--edit"
              aria-label={`Mở khóa tài khoản ${record?.id ?? ""}`}
            >
              <Unlock size={15} strokeWidth={2} aria-hidden="true" />
            </button>
          </Tooltip>
        </Popconfirm>
        <Tooltip title="Xem chi tiết">
          <button
            type="button"
            className="ss-action-btn"
            onClick={() => showUnlockModal(record)}
            aria-label={`Xem chi tiết tài khoản ${record?.id ?? ""}`}
          >
            <Eye size={15} strokeWidth={2} aria-hidden="true" />
          </button>
        </Tooltip>
      </Space>
    ),
  },
];
