import React from "react";
import { Tag, Space, Tooltip, Popconfirm } from "antd";
import { UnlockOutlined, UserOutlined, TeamOutlined } from "@ant-design/icons";
import { Unlock, Eye } from "lucide-react";
import UserAvatar from "components/Admin/Accounts/UserAvatar";
import { AccountStatusTag } from "components/Admin/Accounts/AccountStatusBadges";

const headerStyle = {
  backgroundColor: "#f5f5f5",
  fontWeight: "bold",
};

export const createColumns = (showUnlockModal) => [
  {
    title: "Thông tin tài khoản",
    onHeaderCell: () => ({ style: headerStyle }),
    children: [
      {
        title: "Tên tài khoản",
        dataIndex: "id",
        key: "id",
        width: 150,
        onHeaderCell: () => ({ style: headerStyle }),
      },
      {
        title: "Họ tên & Email",
        dataIndex: "fullname",
        key: "fullname",
        width: 260,
        onHeaderCell: () => ({ style: headerStyle }),
        render: (text, record) => (
          <div className="user-info-cell">
            <UserAvatar
              src={record.image}
              name={text || record.id}
              size={40}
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
        width: 130,
        onHeaderCell: () => ({ style: headerStyle }),
        render: (_, record) => {
          const isStaff = record.roles?.some((role) => role.name === "STAFF");
          return (
            <Tag
              color={isStaff ? "purple" : "blue"}
              icon={isStaff ? <TeamOutlined /> : <UserOutlined />}
              style={{ marginInlineEnd: 0, display: "inline-flex", alignItems: "center", gap: 4 }}
            >
              {isStaff ? "Nhân viên" : "Khách hàng"}
            </Tag>
          );
        },
      },
    ],
  },
  {
    title: "Thông tin khóa",
    onHeaderCell: () => ({ style: headerStyle }),
    children: [
      {
        title: "Trạng thái",
        key: "status",
        width: 120,
        onHeaderCell: () => ({ style: headerStyle }),
        render: () => <AccountStatusTag status={0} />,
      },
      {
        title: "Lý do khóa",
        dataIndex: "lockReasons",
        key: "lockReasons",
        width: 300,
        onHeaderCell: () => ({ style: headerStyle }),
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
    width: 112,
    onHeaderCell: () => ({ style: headerStyle }),
    render: (_, record) => (
      <Space size={8}>
        <Popconfirm
          title="Mở khóa tài khoản?"
          description={`Bạn có chắc chắn muốn mở khóa tài khoản ${record.fullname || record.id}?`}
          onConfirm={() => showUnlockModal(record)}
          okText="Mở khóa"
          cancelText="Hủy"
          icon={<UnlockOutlined style={{ color: "#15803d" }} />}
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
