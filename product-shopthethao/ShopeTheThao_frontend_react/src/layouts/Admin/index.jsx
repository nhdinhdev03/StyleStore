import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { ConfigProvider } from "antd";
import viVN from "antd/locale/vi_VN";
import { Menu, X } from "lucide-react";
import Sidebar from "./Sidebar/Sidebar";
import AdminHeader from "./Header";
import BreadcrumbAdmin from "./BreadcrumbAdmin/BreadcrumbAdmin";

const ADMIN_ANTD_THEME = {
  token: {
    colorPrimary: "#141413",
    colorLink: "#b83b23",
    colorLinkHover: "#9a2f1b",
    colorInfo: "#1d4ed8",
    colorSuccess: "#15803d",
    colorWarning: "#b45309",
    colorError: "#b91c1c",
    colorTextBase: "#111110",
    colorBgBase: "#ffffff",
    colorBorder: "#e5e4e0",
    borderRadius: 6,
    fontFamily:
      "'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontSize: 14,
  },
  components: {
    Button: { fontWeight: 600, controlHeight: 38 },
    Input: { controlHeight: 38 },
    Select: { controlHeight: 38 },
    Card: { borderRadiusLG: 10 },
    Modal: { borderRadiusLG: 12 },
    Table: { headerBg: "#f5f5f3", headerColor: "#57534e", borderColor: "#f0efe9" },
  },
};

const AdminLayout = ({ children }) => {
  const { pathname } = useLocation();
  const mainRef = useRef(null);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth < 1024 : false
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.classList.add("ss-admin-active");
    document.body.classList.add("ss-admin-active");
    return () => {
      document.documentElement.classList.remove("ss-admin-active");
      document.body.classList.remove("ss-admin-active");
    };
  }, []);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (!mobile) setMobileOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <ConfigProvider locale={viVN} theme={ADMIN_ANTD_THEME}>
      <div className="ss-admin-shell h-dvh w-full overflow-hidden flex bg-[#f6f6f4] text-ink">
        {/* Desktop Sidebar — fixed full height inside locked app shell */}
        {!isMobile && (
          <aside
            aria-label="Thanh điều hướng quản trị"
            className={`h-full shrink-0 bg-surface-dark text-ink-inverse border-r border-white/10 transition-[width] duration-base ease-editorial z-sticky ${
              collapsed ? "w-[72px]" : "w-[256px]"
            }`}
          >
            <Sidebar collapsed={collapsed} />
          </aside>
        )}

        {/* Mobile / Tablet Sidebar Drawer */}
        {isMobile && mobileOpen && (
          <div className="fixed inset-0 z-drawer flex">
            <div
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-brand/55 backdrop-blur-[2px]"
              aria-hidden="true"
            />
            <aside className="relative z-10 w-[264px] max-w-[85vw] h-dvh bg-surface-dark text-ink-inverse flex flex-col shadow-ss-lg">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Đóng thanh điều hướng"
                className="absolute top-3.5 right-3 z-20 w-9 h-9 rounded-sm bg-white/10 text-white hover:bg-white/20 inline-flex items-center justify-center border-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
              <Sidebar
                collapsed={false}
                onNavigate={() => setMobileOpen(false)}
              />
            </aside>
          </div>
        )}

        {/* Main Column — pinned header + independent scrollable workspace */}
        <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
          <AdminHeader
            collapsed={collapsed}
            isMobile={isMobile}
            onToggleSidebar={() =>
              isMobile ? setMobileOpen((v) => !v) : setCollapsed((v) => !v)
            }
            mobileTriggerIcon={<Menu className="w-5 h-5" />}
          />

          <main
            ref={mainRef}
            className="ss-admin-main flex-1 min-w-0 overflow-y-auto overflow-x-hidden p-3 sm:p-5 lg:p-7 ss-safe-bottom"
          >
            <div className="max-w-[1600px] w-full mx-auto">
              <div className="mb-3 sm:mb-4">
                <BreadcrumbAdmin />
              </div>
              <div className="bg-surface border border-line rounded-lg p-3 sm:p-5 lg:p-6 shadow-ss-xs">
                {children}
              </div>
            </div>
          </main>
        </div>
      </div>
    </ConfigProvider>
  );
};

export default AdminLayout;
