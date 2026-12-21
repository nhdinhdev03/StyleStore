import React, { useState, useEffect } from "react";
import { ArrowUp } from "lucide-react";

const BackToTop = () => {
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
      className="fixed bottom-24 right-4 lg:bottom-6 lg:right-6 z-sticky inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#0C0D10]/90 backdrop-blur-md text-white border border-white/20 hover:bg-[#E07A2F] hover:border-[#E07A2F] shadow-lg transition-all duration-200 cursor-pointer"
    >
      <ArrowUp className="w-5 h-5" aria-hidden="true" />
    </button>
  );
};

export default BackToTop;
