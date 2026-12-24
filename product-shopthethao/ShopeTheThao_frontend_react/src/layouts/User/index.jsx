import React, { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";
import CartDrawer from "./CartDrawer";
import BackToTop from "components/BackToTop";
import FeedbackModal from "components/FeedbackModal";
import AiShoppingAssistant from "components/User/AiShoppingAssistant";
import { ConnectionBanner } from "components/ui";

const UserLayout = ({ children }) => {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isHomePage = location.pathname === "/";
  const hideAiLauncher = location.pathname.startsWith("/checkout");

  return (
    <div data-theme="store" className="min-h-dvh flex flex-col bg-canvas text-ink">
      <a href="#main-content" className="ss-skip-link">
        Chuyển đến nội dung chính
      </a>

      <Header onMobileMenuToggle={setMobileMenuOpen} />

      <ConnectionBanner variant="store" />

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <div key={location.pathname} className="ss-page-enter">
          {children || <Outlet />}
        </div>
      </main>

      <Footer />
      <CartDrawer />
      <BackToTop />
      {isHomePage && !mobileMenuOpen && <FeedbackModal />}
      {!mobileMenuOpen && !hideAiLauncher && <AiShoppingAssistant />}
    </div>
  );
};

export default UserLayout;
