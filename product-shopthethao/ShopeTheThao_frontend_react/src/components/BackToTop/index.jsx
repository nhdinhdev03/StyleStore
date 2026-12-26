import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { ArrowUp } from "lucide-react";

const BackToTop = () => {
  const { pathname } = useLocation();
  const hasMobileStickyBar =
    pathname.startsWith("/product/") ||
    pathname.startsWith("/cart") ||
    pathname.startsWith("/checkout");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 420);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Cuộn lên đầu trang"
      className={`fixed right-3 sm:right-5 z-sticky inline-flex items-center justify-center w-11 h-11 rounded-none bg-[#0B0D12]/90 backdrop-blur-md text-white border border-white/20 hover:bg-[#C81E2B] hover:border-[#C81E2B] shadow-lg transition-colors duration-200 cursor-pointer ${
        hasMobileStickyBar
          ? "bottom-[calc(8.25rem+env(safe-area-inset-bottom,0px))] lg:bottom-[4.5rem]"
          : "bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] lg:bottom-[4.5rem]"
      }`}
    >
      <ArrowUp className="w-4 h-4" aria-hidden="true" />
    </button>
  );
};

export default BackToTop;
