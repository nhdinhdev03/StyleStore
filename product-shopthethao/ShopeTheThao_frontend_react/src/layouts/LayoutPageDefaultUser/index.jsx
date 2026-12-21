import React from "react";
import { useLocation } from "react-router-dom";
import Header from "../User/Header";
import Footer from "../User/Footer";
import CartDrawer from "../User/CartDrawer";
import BackToTop from "components/BackToTop";
import { ConnectionBanner } from "components/ui";

const AUTH_PREFIXES = ["/auth/", "/login", "/verify-otp", "/register", "/forgotpassword", "/otp", "/oauth2"];

function LayoutPageDefaultUser({ children }) {
  const location = useLocation();
  const isAuthPage = AUTH_PREFIXES.some((prefix) =>
    location.pathname.toLowerCase().includes(prefix)
  );

  if (isAuthPage) {
    return (
      <div data-theme="store" className="min-h-dvh bg-canvas text-ink">
        <main id="main-content" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <ConnectionBanner variant="store" />
      </div>
    );
  }

  return (
    <div data-theme="store" className="min-h-dvh flex flex-col bg-canvas text-ink">
      <a href="#main-content" className="ss-skip-link">
        Chuyển đến nội dung chính
      </a>
      <Header />
      <ConnectionBanner variant="store" />
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <Footer />
      <CartDrawer />
      <BackToTop />
    </div>
  );
}

export default LayoutPageDefaultUser;
