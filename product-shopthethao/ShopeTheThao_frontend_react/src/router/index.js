import { lazy } from "react";
import LayoutPageDefault from "layouts/LayoutPageDefault";
import LayoutPageDefaultUser from "layouts/LayoutPageDefaultUser";
import UserLayout from "layouts/User";
import HomeIndex from "../pages/User/Home";
import NotFound from "../pages/NotFound/notFound";
import Unauthorized from "../pages/NotFound/Unauthorized";
import { ROUTES, ADMIN_ROUTES } from "../constants/routeConstants";

const AdminLayout = lazy(() => import("layouts/Admin"));

// Code-split Storefront secondary routes
const Products = lazy(() => import("../pages/User/Products"));
const Seefulldetails = lazy(() => import("../pages/User/Seefulldetails"));
const Wishlist = lazy(() => import("../pages/User/wishlist"));
const Checkout = lazy(() => import("../pages/User/Checkout"));
const PaymentPage = lazy(() => import("../pages/User/Payment"));
const Ordershistory = lazy(() => import("../pages/User/Ordershistory"));
const Cart = lazy(() => import("../pages/User/Cart"));
const UserProfile = lazy(() => import("../pages/User/UserProfile"));
const Checkorders = lazy(() => import("../pages/User/Checkorders"));
const AboutPage = lazy(() =>
  import("../pages/User/StaticPages/InfoPages").then((m) => ({
    default: m.AboutPage,
  }))
);
const ContactPage = lazy(() =>
  import("../pages/User/StaticPages/InfoPages").then((m) => ({
    default: m.ContactPage,
  }))
);
const PolicyPage = lazy(() =>
  import("../pages/User/StaticPages/InfoPages").then((m) => ({
    default: m.PolicyPage,
  }))
);
const LoginForm = lazy(() => import("components/User/Auth/Login/LoginForm"));
const OtpForm = lazy(() => import("components/User/Auth/Otp/OtpForm"));
const OAuth2RedirectHandler = lazy(() =>
  import("components/User/Auth/OAuth2/OAuth2RedirectHandler")
);

// Code-split Admin Portal routes
const AdminIndex = lazy(() => import("../pages/Admin/Home"));
const AdminProducts = lazy(() => import("../pages/Admin/Products"));
const AdminCategories = lazy(() => import("../pages/Admin/Categories"));
const AdminSizes = lazy(() => import("../pages/Admin/Sizes"));
const AdminBrands = lazy(() => import("../pages/Admin/Brands"));
const AdminAccounts = lazy(() => import("../pages/Admin/Accounts"));
const AdminComments = lazy(() => import("../pages/Admin/Comments"));
const AdminDetailedInvoices = lazy(() =>
  import("../pages/Admin/Detailed_Invoices")
);
const AdminProductAttributes = lazy(() =>
  import("../pages/Admin/Product_Attributes")
);
const AdminProductSizes = lazy(() => import("../pages/Admin/ProductSizes"));
const AdminInvoices = lazy(() => import("../pages/Admin/Invoices"));
const AdminRoles = lazy(() => import("../pages/Admin/Roles"));
const AdminAccountStaff = lazy(() => import("../pages/Admin/AccountStaff"));
const AdminAccountsLock = lazy(() => import("../pages/Admin/Accounts_Lock"));
const AdminStockReceipts = lazy(() => import("../pages/Admin/Stock_Receipts"));
const AdminSuppliers = lazy(() => import("../pages/Admin/Suppliers"));
const AdminVerification = lazy(() => import("../pages/Admin/Verification"));
const AdminCharts = lazy(() => import("../pages/Admin/Charts/charts"));
const AdminUserHistory = lazy(() => import("../pages/Admin/UserHistory"));
const AdminTrash = lazy(() => import("../pages/Admin/Trash"));
const AdminVouchers = lazy(() => import("../pages/Admin/Vouchers"));
const AdminAnnouncements = lazy(() => import("../pages/Admin/Announcements"));
const AdminHeroSlides = lazy(() => import("../pages/Admin/HeroSlides"));
const AdminMotionShowcase = lazy(() => import("../pages/Admin/MotionShowcase"));

export const publicRoutes = [
  { path: ROUTES.HOME, component: HomeIndex, layout: UserLayout },
  { path: ROUTES.SHOP.PRODUCTS, component: Products, layout: LayoutPageDefaultUser },
  { path: "/products/*", component: Products, layout: LayoutPageDefaultUser },
  { path: "/search", component: Products, layout: LayoutPageDefaultUser },
  { path: "/categories", component: Products, layout: LayoutPageDefaultUser },
  { path: "/category/:categorySlug", component: Products, layout: LayoutPageDefaultUser },
  { path: "/category/:categorySlug/*", component: Products, layout: LayoutPageDefaultUser },
  { path: "/brands", component: Products, layout: LayoutPageDefaultUser },
  { path: "/brands/:brandSlug", component: Products, layout: LayoutPageDefaultUser },
  { path: "/about", component: AboutPage, layout: LayoutPageDefaultUser },
  { path: "/about-us", component: AboutPage, layout: LayoutPageDefaultUser },
  { path: "/contact", component: ContactPage, layout: LayoutPageDefaultUser },
  { path: "/policy/:type", component: PolicyPage, layout: LayoutPageDefaultUser },
  {
    path: "/product/:productId",
    component: Seefulldetails,
    layout: LayoutPageDefaultUser,
  },
  { path: ROUTES.USER.WISHLIST, component: Wishlist, layout: LayoutPageDefaultUser },
  { path: ROUTES.USER.CART, component: Cart, layout: LayoutPageDefaultUser },
  { path: ROUTES.USER.CHECKOUT, component: Checkout, layout: LayoutPageDefaultUser },
  {
    path: ROUTES.USER.PAYMENT_RETURN,
    component: PaymentPage,
    layout: LayoutPageDefaultUser,
  },
  {
    path: ROUTES.USER.PAYMENT_PATTERN,
    component: PaymentPage,
    layout: LayoutPageDefaultUser,
  },
  {
    path: ROUTES.USER.PROFILE,
    component: UserProfile,
    layout: LayoutPageDefaultUser,
    requiresAuth: true,
  },
  {
    path: ROUTES.USER.ORDERS,
    component: Checkorders,
    layout: LayoutPageDefaultUser,
  },
  {
    path: ROUTES.USER.ORDERHISTORY,
    component: Ordershistory,
    layout: LayoutPageDefaultUser,
  },
  { path: ROUTES.AUTH.LOGIN, component: LoginForm, layout: LayoutPageDefault },
  {
    path: ROUTES.AUTH.OTP,
    component: OtpForm,
    layout: LayoutPageDefault,
    requiresUnverified: true,
  },
  {
    path: ROUTES.AUTH.OAUTH2_REDIRECT,
    component: OAuth2RedirectHandler,
    layout: LayoutPageDefault,
  },
  { path: ROUTES.ERROR.FORBIDDEN, component: Unauthorized, layout: UserLayout },
  { path: ROUTES.ERROR.NOT_FOUND, component: NotFound, layout: UserLayout },
];

// Backward-compatible redirects for previously emailed/bookmarked storefront URLs
export const legacyRedirects = [
  { from: "/Cnhdinh/shop/products", to: ROUTES.SHOP.PRODUCTS },
  { from: "/Cnhdinh/user/cart", to: ROUTES.USER.CART },
  { from: "/Cnhdinh/user/checkout", to: ROUTES.USER.CHECKOUT },
  { from: "/Cnhdinh/user/wishlist", to: ROUTES.USER.WISHLIST },
  { from: "/Cnhdinh/user/profile", to: ROUTES.USER.PROFILE },
  { from: "/Cnhdinh/user/checkorders", to: ROUTES.USER.ORDERS },
  { from: "/Cnhdinh/user/ordershistory", to: ROUTES.USER.ORDERHISTORY },
  { from: "/Cnhdinh/auth/login", to: ROUTES.AUTH.LOGIN },
  { from: "/Cnhdinh/auth/otp", to: ROUTES.AUTH.OTP },
  { from: "/Cnhdinh/404", to: ROUTES.ERROR.NOT_FOUND },
  { from: "/user/profile", to: ROUTES.USER.PROFILE },
  { from: "/checkorders", to: ROUTES.USER.ORDERS },
  { from: "/ordershistory", to: ROUTES.USER.ORDERHISTORY },
  { from: "/auth/login", to: ROUTES.AUTH.LOGIN },
  { from: "/auth/otp", to: ROUTES.AUTH.OTP },
];

export const privateRoutes = [
  { path: ADMIN_ROUTES.PORTAL, component: AdminIndex, layout: AdminLayout },
  { path: ADMIN_ROUTES.CATALOG.PRODUCTS, component: AdminProducts, layout: AdminLayout },
  { path: ADMIN_ROUTES.CATALOG.CATEGORIES, component: AdminCategories, layout: AdminLayout },
  { path: ADMIN_ROUTES.CATALOG.PRODUCT_SIZES, component: AdminProductSizes, layout: AdminLayout },
  { path: ADMIN_ROUTES.INVENTORY.SIZES, component: AdminSizes, layout: AdminLayout },
  { path: ADMIN_ROUTES.INVENTORY.BRANDS, component: AdminBrands, layout: AdminLayout },
  { path: ADMIN_ROUTES.USERS.ACCOUNTS, component: AdminAccounts, layout: AdminLayout },
  { path: ADMIN_ROUTES.USERS.COMMENTS, component: AdminComments, layout: AdminLayout },
  { path: ADMIN_ROUTES.INVOICES.DETAILS, component: AdminDetailedInvoices, layout: AdminLayout },
  { path: ADMIN_ROUTES.CATALOG.ATTRIBUTES, component: AdminProductAttributes, layout: AdminLayout },
  { path: ADMIN_ROUTES.INVOICES.LIST, component: AdminInvoices, layout: AdminLayout },
  { path: ADMIN_ROUTES.INVOICES.VOUCHERS, component: AdminVouchers, layout: AdminLayout },
  { path: ADMIN_ROUTES.INVOICES.ANNOUNCEMENTS, component: AdminAnnouncements, layout: AdminLayout },
  { path: ADMIN_ROUTES.INVOICES.HERO_SLIDES, component: AdminHeroSlides, layout: AdminLayout },
  { path: ADMIN_ROUTES.INVOICES.MOTION_SHOWCASE, component: AdminMotionShowcase, layout: AdminLayout },
  { path: ADMIN_ROUTES.USERS.ROLES, component: AdminRoles, layout: AdminLayout },
  { path: ADMIN_ROUTES.USERS.STAFF, component: AdminAccountStaff, layout: AdminLayout },
  { path: ADMIN_ROUTES.USERS.ACCOUNTSLOCK, component: AdminAccountsLock, layout: AdminLayout },
  { path: ADMIN_ROUTES.INVENTORY.STOCK_RECEIPTS, component: AdminStockReceipts, layout: AdminLayout },
  { path: ADMIN_ROUTES.INVENTORY.SUPPLIERS, component: AdminSuppliers, layout: AdminLayout },
  { path: ADMIN_ROUTES.ANALYTICS.VERIFICATION, component: AdminVerification, layout: AdminLayout },
  { path: ADMIN_ROUTES.ANALYTICS.CHARTS, component: AdminCharts, layout: AdminLayout },
  { path: ADMIN_ROUTES.USERS.HISTORY, component: AdminUserHistory, layout: AdminLayout },
  { path: ADMIN_ROUTES.USERS.TRASH, component: AdminTrash, layout: AdminLayout },
];

export { ROUTES, ADMIN_ROUTES } from "../constants/routeConstants";
