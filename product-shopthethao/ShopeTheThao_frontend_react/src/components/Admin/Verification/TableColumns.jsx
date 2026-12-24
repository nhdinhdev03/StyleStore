import React from "react";
import { Tag, Tooltip } from "components/ui/shadcn";
import { Eye } from "lucide-react";
import AccountInfoCard from "./AccountInfoCard";
import { AccountStatusTag } from "components/Admin/Accounts/AccountStatusBadges";

export const PURPOSE_LABELS = {
  VERIFY_EMAIL: { label: "Xác thực Email", color: "blue" },
  RESET_PASSWORD: { label: "Đặt lại mật khẩu", color: "purple" },
  LOGIN_OTP: { label: "Đăng nhập OTP", color: "cyan" },
};

export const TableColumns = ({ onView } = {}) => [
  {
    title: "ID",
    dataIndex: "id",
    key: "id",
    width: 72,
    render: (id) => <span className="font-mono font-semibold text-ink">#{id}</span>,
  },
  {
    title: "Mục đích",
    dataIndex: "purpose",
    key: "purpose",
    width: 150,
    render: (purpose) => {
      const cfg = PURPOSE_LABELS[purpose] || {
        label: purpose || "VERIFY_EMAIL",
        color: "default",
      };
      return <Tag color={cfg.color}>{cfg.label}</Tag>;
    },
  },
  {
    title: "Thời gian tạo",
    dataIndex: "createdAt",
    key: "createdAt",
    width: 165,
    render: (val) => (
      <span className="text-xs font-mono tabular-nums whitespace-nowrap">
        {val ? new Date(val).toLocaleString("vi-VN") : "—"}
      </span>
    ),
  },
  {
    title: "Hạn xác minh",
    dataIndex: "expiresAt",
    key: "expiresAt",
    width: 165,
    render: (val) => (
      <span className="text-xs font-mono tabular-nums whitespace-nowrap">
        {val ? new Date(val).toLocaleString("vi-VN") : "—"}
      </span>
    ),
  },
  {
    title: "Lượt thử / Mã OTP",
    key: "otpStatus",
    width: 155,
    render: (_, record) => {
      const used = Boolean(record?.usedAt);
      const expired = record?.expiresAt && new Date(record.expiresAt) < new Date();
      return (
        <div className="flex flex-col gap-1">
          <Tag color={used ? "green" : expired ? "default" : "gold"} style={{ width: "fit-content", margin: 0 }}>
            {used ? "Đã sử dụng" : expired ? "Hết hạn" : "Đang hiệu lực"}
          </Tag>
          <span className="text-xs font-mono text-ink-muted tabular-nums">
            Thử: {Number(record?.attemptCount ?? 0)}/5
          </span>
        </div>
      );
    },
  },
  {
    title: "Tài khoản",
    dataIndex: "account",
    key: "status",
    width: 125,
    render: (account) =>
      account ? <AccountStatusTag status={account.status} /> : "—",
  },
  {
    title: "Thông tin tài khoản",
    key: "account",
    width: 260,
    render: (_, record) =>
      record?.account ? <AccountInfoCard account={record.account} /> : "—",
  },
  {
    title: "Thao tác",
    key: "actions",
    fixed: "right",
    align: "center",
    width: 84,
    render: (_, record) => (
      <Tooltip title="Xem chi tiết lượt xác thực">
        <button
          type="button"
          className="ss-action-btn ss-action-btn--info"
          onClick={() => onView?.(record)}
          aria-label={`Xem chi tiết lượt xác thực #${record?.id ?? ""}`}
        >
          <Eye size={15} strokeWidth={2} aria-hidden="true" />
        </button>
      </Tooltip>
    ),
  },
];
