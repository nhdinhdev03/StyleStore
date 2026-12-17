import { Tag } from 'antd';
import AccountInfoCard from './AccountInfoCard';
import { AccountStatusTag } from 'components/Admin/Accounts/AccountStatusBadges';

const PURPOSE_LABELS = {
  VERIFY_EMAIL: { label: "Xác thực Email", color: "blue" },
  RESET_PASSWORD: { label: "Đặt lại mật khẩu", color: "purple" },
};

export const TableColumns = () => [
  {
    title: "ID",
    dataIndex: "id",
    key: "id",
    width: 90,
  },
  {
    title: "Mục đích",
    dataIndex: "purpose",
    key: "purpose",
    width: 150,
    render: (purpose) => {
      const cfg = PURPOSE_LABELS[purpose] || { label: purpose || "VERIFY_EMAIL", color: "default" };
      return <Tag color={cfg.color}>{cfg.label}</Tag>;
    },
  },
  {
    title: "Thời gian tạo",
    dataIndex: "createdAt",
    key: "createdAt",
    render: (val) => (val ? new Date(val).toLocaleString("vi-VN") : "—"),
  },
  {
    title: "Hạn xác minh",
    dataIndex: "expiresAt",
    key: "expiresAt",
    render: (val) => (val ? new Date(val).toLocaleString("vi-VN") : "—"),
  },
  {
    title: "Lượt thử / Mã OTP",
    key: "otpStatus",
    width: 170,
    render: (_, record) => {
      const used = Boolean(record?.usedAt);
      const expired = record?.expiresAt && new Date(record.expiresAt) < new Date();
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <Tag color={used ? "green" : expired ? "default" : "gold"}>
            {used ? "Đã sử dụng" : expired ? "Hết hạn" : "Đang hiệu lực"}
          </Tag>
          <span className="text-xs font-mono">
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
    width: 130,
    render: (account) => (
      account ? <AccountStatusTag status={account.status} /> : "—"
    ),
  },
  {
    title: "Thông tin tài khoản",
    key: "account",
    render: (_, record) =>
      record?.account ? <AccountInfoCard account={record.account} /> : "—",
  },
];
