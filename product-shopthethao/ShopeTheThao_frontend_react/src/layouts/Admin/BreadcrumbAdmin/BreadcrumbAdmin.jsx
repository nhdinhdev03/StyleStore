import React from "react";
import { useLocation } from "react-router-dom";
import { ADMIN_ROUTES } from "constants/routeConstants";
import { Breadcrumb } from "components/ui";

const ADMIN_PATH_META = {
  [ADMIN_ROUTES.PORTAL]: { group: "Tổng quan", title: "Bảng điều khiển" },
  [ADMIN_ROUTES.ANALYTICS.CHARTS]: { group: "Tổng quan", title: "Biểu đồ & Phân tích" },
  [ADMIN_ROUTES.CATALOG.PRODUCTS]: { group: "Sản phẩm", title: "Quản lý sản phẩm" },
  [ADMIN_ROUTES.CATALOG.CATEGORIES]: { group: "Sản phẩm", title: "Quản lý danh mục" },
  [ADMIN_ROUTES.CATALOG.ATTRIBUTES]: { group: "Sản phẩm", title: "Thuộc tính sản phẩm" },
  [ADMIN_ROUTES.INVENTORY.BRANDS]: { group: "Sản phẩm", title: "Quản lý thương hiệu" },
  [ADMIN_ROUTES.CATALOG.PRODUCT_SIZES]: { group: "Kho & Nhập hàng", title: "Tồn kho theo size" },
  [ADMIN_ROUTES.INVENTORY.SIZES]: { group: "Kho & Nhập hàng", title: "Quản lý kích cỡ" },
  [ADMIN_ROUTES.INVENTORY.SUPPLIERS]: { group: "Kho & Nhập hàng", title: "Nhà cung cấp" },
  [ADMIN_ROUTES.INVENTORY.STOCK_RECEIPTS]: { group: "Kho & Nhập hàng", title: "Phiếu nhập kho" },
  [ADMIN_ROUTES.INVOICES.LIST]: { group: "Đơn hàng & Khuyến mãi", title: "Quản lý đơn hàng" },
  [ADMIN_ROUTES.INVOICES.DETAILS]: { group: "Đơn hàng & Khuyến mãi", title: "Chi tiết hóa đơn" },
  [ADMIN_ROUTES.INVOICES.VOUCHERS]: { group: "Đơn hàng & Khuyến mãi", title: "Mã giảm giá (Voucher)" },
  [ADMIN_ROUTES.INVOICES.HERO_SLIDES]: { group: "Giao diện Trang chủ", title: "Slideshow Trang chủ" },
  [ADMIN_ROUTES.INVOICES.MOTION_SHOWCASE]: { group: "Giao diện Trang chủ", title: "Showcase 3D Trang chủ" },
  [ADMIN_ROUTES.INVOICES.ANNOUNCEMENTS]: { group: "Giao diện Trang chủ", title: "Thông báo & Dịp lễ" },
  [ADMIN_ROUTES.USERS.ACCOUNTS]: { group: "Khách hàng & Nhân sự", title: "Tài khoản khách hàng" },
  [ADMIN_ROUTES.USERS.STAFF]: { group: "Khách hàng & Nhân sự", title: "Tài khoản nhân viên" },
  [ADMIN_ROUTES.USERS.ACCOUNTSLOCK]: { group: "Khách hàng & Nhân sự", title: "Tài khoản bị khóa" },
  [ADMIN_ROUTES.USERS.ROLES]: { group: "Khách hàng & Nhân sự", title: "Phân quyền hệ thống" },
  [ADMIN_ROUTES.USERS.COMMENTS]: { group: "Khách hàng & Nhân sự", title: "Bình luận sản phẩm" },
  [ADMIN_ROUTES.ANALYTICS.VERIFICATION]: { group: "Hệ thống & Bảo mật", title: "Xác thực OTP" },
  [ADMIN_ROUTES.USERS.HISTORY]: { group: "Hệ thống & Bảo mật", title: "Nhật ký hoạt động" },
  [ADMIN_ROUTES.USERS.TRASH]: { group: "Hệ thống & Bảo mật", title: "Thùng rác" },
};

const BreadcrumbAdmin = () => {
  const { pathname } = useLocation();
  const meta = ADMIN_PATH_META[pathname];

  const items =
    pathname === ADMIN_ROUTES.PORTAL
      ? [
          { label: "StyleStore Admin" },
          { label: "Bảng điều khiển" },
        ]
      : [
          { label: "StyleStore Admin", to: ADMIN_ROUTES.PORTAL },
          ...(meta?.group ? [{ label: meta.group }] : []),
          { label: meta?.title || "Chi tiết" },
        ];

  return <Breadcrumb items={items} className="py-0 text-xs" />;
};

export default BreadcrumbAdmin;
