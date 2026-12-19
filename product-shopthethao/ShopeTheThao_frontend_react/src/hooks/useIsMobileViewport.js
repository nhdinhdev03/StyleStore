import { useEffect, useState } from "react";

export const getIsMobileViewport = (breakpoint = 640) =>
  typeof window !== "undefined" ? window.innerWidth < breakpoint : false;

export const useIsMobileViewport = (breakpoint = 640) => {
  const [isMobile, setIsMobile] = useState(() => getIsMobileViewport(breakpoint));

  useEffect(() => {
    const onResize = () => {
      const next = getIsMobileViewport(breakpoint);
      setIsMobile((prev) => (prev === next ? prev : next));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [breakpoint]);

  return isMobile;
};

export default useIsMobileViewport;
