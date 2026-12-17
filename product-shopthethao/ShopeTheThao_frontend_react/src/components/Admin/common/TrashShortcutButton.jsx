import React, { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "antd";
import { Trash2 } from "lucide-react";
import { ADMIN_ROUTES } from "constants/routeConstants";
import { useAuth } from "hooks/useAuth";
import { getStoredRoles, isStrictAdmin } from "utils/roleManager";

const TrashShortcutButton = ({ module = "ALL", label = "Thùng rác" }) => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const isAdmin = useMemo(() => {
    const roles =
      Array.isArray(user?.roles) && user.roles.length > 0
        ? user.roles
        : getStoredRoles();
    return isStrictAdmin(roles);
  }, [user?.roles]);

  if (!isAdmin) return null;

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
