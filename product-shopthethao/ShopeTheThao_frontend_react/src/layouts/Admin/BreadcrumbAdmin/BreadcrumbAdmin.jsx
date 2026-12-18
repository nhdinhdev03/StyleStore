import React from "react";
import { useLocation } from "react-router-dom";
import { ADMIN_ROUTES } from "constants/routeConstants";
import { Breadcrumb } from "components/ui";

const ADMIN_PATH_TITLES = {
  [ADMIN_ROUTES.PORTAL]: "Tổng quan",
  [ADMIN_ROUTES.CATALOG.PRODUCTS]: "Quản lý sản phẩm",
  [ADMIN_ROUTES.CATALOG.CATEGORIES]: "Quản lý danh mục",
  [ADMIN_ROUTES.CATALOG.ATTRIBUTES]: "Thuộc tính sản phẩm",
  [ADMIN_ROUTES.CATALOG.PRODUCT_SIZES]: "Tồn kho theo size",
  [ADMIN_ROUTES.INVENTORY.SIZES]: "Quản lý kích cỡ",
  [ADMIN_ROUTES.INVENTORY.BRANDS]: "Quản lý thương hiệu",
  [ADMIN_ROUTES.INVENTORY.SUPPLIERS]: "Nhà cung cấp",
  [ADMIN_ROUTES.INVENTORY.STOCK_RECEIPTS]: "Phiếu nhập kho",
  [ADMIN_ROUTES.INVOICES.LIST]: "Quản lý đơn hàng",
  [ADMIN_ROUTES.INVOICES.DETAILS]: "Chi tiết hóa đơn",
  [ADMIN_ROUTES.USERS.ACCOUNTS]: "Tài khoản khách hàng",
  [ADMIN_ROUTES.USERS.STAFF]: "Tài khoản nhân viên",
  [ADMIN_ROUTES.USERS.ACCOUNTSLOCK]: "Tài khoản bị khóa",
  [ADMIN_ROUTES.USERS.ROLES]: "Phân quyền hệ thống",
  [ADMIN_ROUTES.USERS.COMMENTS]: "Bình luận sản phẩm",
  [ADMIN_ROUTES.USERS.HISTORY]: "Nhật ký hoạt động",
  [ADMIN_ROUTES.USERS.TRASH]: "Thùng rác",
  [ADMIN_ROUTES.ANALYTICS.CHARTS]: "Biểu đồ & Phân tích",
  [ADMIN_ROUTES.ANALYTICS.VERIFICATION]: "Xác thực OTP",
};

const BreadcrumbAdmin = () => {
  const { pathname } = useLocation();
  const currentTitle = ADMIN_PATH_TITLES[pathname];

  const items =
    pathname === ADMIN_ROUTES.PORTAL
      ? [{ label: "Quản trị StyleStore" }]
      : [
          { label: "Quản trị StyleStore", to: ADMIN_ROUTES.PORTAL },
          { label: currentTitle || "Chi tiết" },
        ];

  return <Breadcrumb items={items} className="py-0" />;
};

export default BreadcrumbAdmin;
