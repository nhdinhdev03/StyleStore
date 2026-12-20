import style from "./LayoutPageDefault.module.scss";
import { useLocation } from "react-router-dom";
import { ADMIN_PREFIX } from "constants/routeConstants";

function LayoutPageDefault({ children }) {
  const location = useLocation();
  const isHomePage = location.pathname === `/${ADMIN_PREFIX}`;

  if (isHomePage) {
    return <>{children}</>;
  }

  return (
    <div className={style["card-content-page"] || ""}>
      {children}
    </div>
  );
}

export default LayoutPageDefault;
