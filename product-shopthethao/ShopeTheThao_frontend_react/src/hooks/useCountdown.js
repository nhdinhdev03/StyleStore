import { useCallback, useEffect, useState } from "react";

/**
 * Reusable 1-second countdown timer hook (e.g. OTP resend cooldown).
 * Automatically cleans up its interval on unmount or when reaching 0.
 */
export const useCountdown = (initialSeconds = 0) => {
  const [seconds, setSeconds] = useState(initialSeconds);

  useEffect(() => {
    if (seconds <= 0) return undefined;
    const timer = setInterval(() => {
      setSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [seconds > 0]);

  const start = useCallback((duration = 60) => {
    setSeconds(Math.max(0, Number(duration) || 0));
  }, []);

  const reset = useCallback(() => {
    setSeconds(0);
  }, []);

  return [seconds, start, reset];
};

export default useCountdown;
