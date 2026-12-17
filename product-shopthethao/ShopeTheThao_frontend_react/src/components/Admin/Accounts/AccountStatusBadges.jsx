import React from "react";
import { Tag } from "antd";
import {
  CheckCircleOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  ClockCircleOutlined,
} from "@ant-design/icons";

const TAG_STYLE = {
  marginInlineEnd: 0,
  display: "inline-flex",
  alignItems: "center",
  gap: 4,
  fontWeight: 500,
};

export const AccountStatusTag = ({ status }) => {
  if (status === 1) {
    return (
      <Tag color="success" icon={<CheckCircleOutlined />} style={TAG_STYLE}>
        Hoạt động
      </Tag>
    );
  }

  if (status === 2) {
    return (
      <Tag color="default" style={TAG_STYLE}>
        Đã xóa
      </Tag>
    );
  }

  return (
    <Tag color="error" icon={<LockOutlined />} style={TAG_STYLE}>
      Đã khóa
    </Tag>
  );
};

export const AccountVerifiedTag = ({ verified }) => {
  if (verified) {
    return (
      <Tag color="blue" icon={<SafetyCertificateOutlined />} style={TAG_STYLE}>
        Đã xác thực
      </Tag>
    );
  }

  return (
    <Tag color="warning" icon={<ClockCircleOutlined />} style={TAG_STYLE}>
      Chưa xác thực
    </Tag>
  );
};
