import React from "react";
import { Avatar } from "components/ui";

const UserAvatar = ({ src, name = "", size = 40, className = "" }) => {
  return (
    <Avatar
      src={src}
      name={name}
      pixelSize={size}
      className={`bg-brand text-ink-inverse border-line ${className}`}
    />
  );
};

export default UserAvatar;
