import React from "react";
import { Badge } from "components/ui";

export const AccountStatusTag = ({ status }) => {
  if (status === 1) {
    return (
      <Badge tone="success" dot size="xs">
        Hoạt động
      </Badge>
    );
  }

  if (status === 2) {
    return (
      <Badge tone="neutral" dot size="xs">
        Đã xóa
      </Badge>
    );
  }

  return (
    <Badge tone="danger" dot size="xs">
      Đã khóa
    </Badge>
  );
};

export const AccountVerifiedTag = ({ verified }) => {
  if (verified) {
    return (
      <Badge tone="info" dot size="xs">
        Đã xác thực
      </Badge>
    );
  }

  return (
    <Badge tone="warning" dot size="xs">
      Chưa xác thực
    </Badge>
  );
};
