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
      className="fixed bottom-24 right-4 lg:bottom-6 lg:right-6 z-sticky inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#0B1324]/90 backdrop-blur-md text-ink-inverse border border-white/15 shadow-ss-md hover:bg-accent transition-all duration-fast active:scale-95"
    >
      <ArrowUp className="w-5 h-5" aria-hidden="true" />
    </button>
  );
};

export default BackToTop;
