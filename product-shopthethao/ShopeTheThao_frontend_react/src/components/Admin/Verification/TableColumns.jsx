import { Tag } from 'antd';
import AccountInfoCard from './AccountInfoCard';

export const TableColumns = () => [
  {
    title: "ID",
    dataIndex: "id",
    key: "id",
    width: 80,
  },
  {
    title: "Thời gian tạo",
    dataIndex: "createdAt",
    key: "createdAt",
  },
  {
    title: "Hạn xác minh",
    dataIndex: "expiresAt",
    key: "expiresAt",
  },
  {
    title: "Trạng thái",
    dataIndex: "account",
    key: "status",
    render: (account) => (
      <Tag color={account?.status === 1 ? "green" : "red"}>
        {account?.status === 1 ? "Hoạt động" : "Đã bị chặn"}
      </Tag>
    ),
  },
  {
    title: "Thông tin tài khoản",
    key: "account",
    render: (_, record) =>
      record?.account ? <AccountInfoCard account={record.account} /> : "—",
  },
];
