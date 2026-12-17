import style from "./LayoutPageDefault.module.scss";
import { useLocation } from "react-router-dom";

function LayoutPageDefault({ children }) {
  const location = useLocation();
  const isHomePage = location.pathname === "/nhdinh";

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
