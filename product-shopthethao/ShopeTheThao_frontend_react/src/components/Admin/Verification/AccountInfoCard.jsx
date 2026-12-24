import React from "react";
import { Card, Typography, Space, Tooltip } from "components/ui/shadcn";
import { Phone as PhoneOutlined, Mail as MailOutlined, Home as HomeOutlined, Calendar as CalendarOutlined, Star as StarOutlined } from "lucide-react";
import UserAvatar from "components/Admin/Accounts/UserAvatar";
import { AccountVerifiedTag } from "components/Admin/Accounts/AccountStatusBadges";

const { Text } = Typography;

const maskPhone = (phone) => {
  const cleaned = typeof phone === "string" ? phone.trim() : "";
  if (!cleaned) return null;
  return cleaned.replace(/(\d{3})\d{4}(\d{3})/, "$1****$2");
};

const maskEmail = (email) => {
  const cleaned = typeof email === "string" ? email.trim() : "";
  if (!cleaned) return null;
  return cleaned.replace(/(^.{2})(.*?)(@.*)/, "$1****$3");
};

const maskAddress = (address) => {
  const cleaned = typeof address === "string" ? address.trim() : "";
  if (!cleaned) return null;
  return cleaned.length > 5 ? cleaned.replace(/(.{5})(.*)/, "$1*****") : cleaned;
};

const formatBirthday = (value) => {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    value === 0 ||
    value === "0"
  ) {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toLocaleDateString("vi-VN");
};

const renderValue = (val) =>
  val ? (
    <Text>{val}</Text>
  ) : (
    <Text type="secondary" italic style={{ fontSize: 12 }}>
      Chưa cập nhật
    </Text>
  );

const AccountInfoCard = ({ account }) => {
  if (!account) return null;

  const maskedPhone = maskPhone(account.phone);
  const maskedEmail = maskEmail(account.email);
  const maskedAddress = maskAddress(account.address);
  const formattedBirthday = formatBirthday(account.birthday);
  const formattedPoints = `${Number(account.points ?? 0).toLocaleString("vi-VN")} điểm`;

  return (
    <Card size="small" style={{ width: "100%" }}>
      <Space align="start" size={12}>
        <UserAvatar
          src={account.image}
          name={account.fullname || account.id}
          size={48}
        />
        <Space direction="vertical" size={4}>
          <Space size={8} wrap>
            <Text strong>{account.fullname || account.id || "Chưa cập nhật"}</Text>
            <AccountVerifiedTag verified={Boolean(account.verified)} />
          </Space>

          <Space wrap size={12}>
            <Tooltip title="Số điện thoại">
              <Space size={6}>
                <PhoneOutlined style={{ color: maskedPhone ? "#141413" : "#a8a6a1" }} />
                {renderValue(maskedPhone)}
              </Space>
            </Tooltip>
            <Tooltip title="Email">
              <Space size={6}>
                <MailOutlined style={{ color: maskedEmail ? "#141413" : "#a8a6a1" }} />
                {renderValue(maskedEmail)}
              </Space>
            </Tooltip>
          </Space>

          <Tooltip title="Địa chỉ">
            <Space size={6}>
              <HomeOutlined style={{ color: maskedAddress ? "#141413" : "#a8a6a1" }} />
              {renderValue(maskedAddress)}
            </Space>
          </Tooltip>

          <Space wrap size={12}>
            <Tooltip title="Ngày sinh">
              <Space size={6}>
                <CalendarOutlined
                  style={{ color: formattedBirthday ? "#141413" : "#a8a6a1" }}
                />
                {renderValue(formattedBirthday)}
              </Space>
            </Tooltip>
            <Tooltip title="Điểm tích lũy">
              <Space size={6}>
                <StarOutlined style={{ color: "#b45309" }} />
                <Text>{formattedPoints}</Text>
              </Space>
            </Tooltip>
          </Space>
        </Space>
      </Space>
    </Card>
  );
};

export default AccountInfoCard;
