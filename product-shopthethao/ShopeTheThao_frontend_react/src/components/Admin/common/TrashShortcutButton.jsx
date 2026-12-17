import React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "antd";
import { Trash2 } from "lucide-react";
import { ADMIN_ROUTES } from "constants/routeConstants";

const TrashShortcutButton = ({ module = "ALL", label = "Thùng rác" }) => {
  const navigate = useNavigate();

  const handleClick = () => {
    const query =
      module && module !== "ALL"
        ? `?module=${encodeURIComponent(module)}`
        : "";
    navigate(`${ADMIN_ROUTES.USERS.TRASH}${query}`);
  };

  return (
    <Button
      onClick={handleClick}
      icon={<Trash2 size={15} strokeWidth={2} />}
    >
      {label}
    </Button>
  );
};

export default TrashShortcutButton;
