import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { ADMIN_ROUTES } from "constants/routeConstants";
import { ConnectionBanner } from "components/ui";
import Sidebar from "./Sidebar/Sidebar";
import AdminHeader from "./Header";
import BreadcrumbAdmin from "./BreadcrumbAdmin/BreadcrumbAdmin";

const BENTO_CANVAS_ROUTES = new Set([
  ADMIN_ROUTES.PORTAL,
  ADMIN_ROUTES.ANALYTICS.CHARTS,
]);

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
      <div
        data-theme="admin"
        className="ss-admin-shell h-dvh w-full overflow-hidden flex bg-[#f4f4f5] text-[#09090b]"
      >
        {/* Desktop Sidebar — shadcn/ui Sidebar-07 light Zinc surface */}
        {!isMobile && (
          <aside
            aria-label="Thanh điều hướng quản trị"
            className={`h-full shrink-0 bg-white text-[#09090b] border-r border-[#e4e4e7] transition-[width] duration-base ease-editorial z-sticky ${
              collapsed ? "w-[68px]" : "w-[236px]"
            }`}
          >
            <Sidebar collapsed={collapsed} />
          </aside>
        )}

        {/* Mobile / Tablet Sidebar Sheet */}
        <AnimatePresence>
          {isMobile && mobileOpen && (
            <div className="fixed inset-0 z-drawer flex">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                onClick={() => setMobileOpen(false)}
                className="fixed inset-0 bg-[#09090b]/45 backdrop-blur-[2px] touch-none"
                aria-hidden="true"
              />
              <motion.aside
                role="dialog"
                aria-modal="true"
                aria-label="Thanh điều hướng quản trị"
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 w-[272px] max-w-[85vw] h-dvh bg-[#fafafa] text-[#09090b] border-r border-[#e4e4e7] flex flex-col shadow-[0_10px_30px_-5px_rgba(0,0,0,0.16)]"
              >
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Đóng thanh điều hướng"
                  className="absolute top-[calc(0.75rem+env(safe-area-inset-top,0px))] right-3 z-20 w-8 h-8 rounded-md bg-white border border-[#e4e4e7] text-[#52525b] hover:bg-[#f4f4f5] hover:text-[#09090b] inline-flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
                <Sidebar
                  collapsed={false}
                  onNavigate={() => setMobileOpen(false)}
                />
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Main Column — frosted hairline header + dot-grid elevated Zinc canvas */}
        <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden ss-admin-canvas">
          <AdminHeader
            collapsed={collapsed}
            isMobile={isMobile}
            onToggleSidebar={() =>
              isMobile ? setMobileOpen((v) => !v) : setCollapsed((v) => !v)
            }
            mobileTriggerIcon={<Menu className="w-4 h-4" />}
          />

          <ConnectionBanner variant="admin" />

          <main
            ref={mainRef}
            className={`ss-admin-main flex-1 min-w-0 overflow-x-hidden px-3 pt-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] sm:px-5 sm:pt-5 sm:pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] lg:px-5 lg:pt-5 lg:pb-[max(1.5rem,env(safe-area-inset-bottom,0px))] ${
              isMobile && mobileOpen ? "overflow-y-hidden pointer-events-none" : "overflow-y-auto"
            }`}
          >
            <div className="max-w-[1680px] w-full min-w-0 mx-auto">
              <div className="mb-3 lg:hidden">
                <BreadcrumbAdmin />
              </div>
              {BENTO_CANVAS_ROUTES.has(pathname) ? (
                <div key={pathname} className="ss-page-enter min-w-0">
                  {children}
                </div>
              ) : (
                <div
                  key={pathname}
                  className="ss-page-enter ss-admin-workspace-card min-w-0 p-3.5 sm:p-4 lg:p-5"
                >
                  {children}
                </div>
              )}
            </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
