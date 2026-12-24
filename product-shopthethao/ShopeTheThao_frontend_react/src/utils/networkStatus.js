import { useEffect, useState } from "react";
import { API_BASE_URL } from "config/env";

export const CONNECTING_MESSAGE = "Đang kết nối với server...";

const PROBE_URL = `${API_BASE_URL.replace(/\/+$/, "")}/security/turnstile/config`;
const PROBE_TIMEOUT_MS = 4500;
const BACKOFF_STEPS_SEC = [3, 5, 8, 12, 15];
const RECONNECTED_BANNER_MS = 3500;

function isBrowserOffline() {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

export function classifyApiError(error) {
  if (!error) return null;
  if (
    error.code === "ERR_CANCELED" ||
    error.name === "CanceledError" ||
    error.name === "AbortError"
  ) {
    return null;
  }

  if (isBrowserOffline()) {
    return {
      status: "offline",
      code: "BROWSER_OFFLINE",
      isNetworkError: true,
      isTimeout: false,
      message: CONNECTING_MESSAGE,
    };
  }

  const httpStatus = error.response?.status;
  if (!error.response) {
    const isTimeout =
      error.code === "ECONNABORTED" ||
      /timeout/i.test(String(error.message || ""));
    return {
      status: isTimeout ? "degraded" : "offline",
      code: isTimeout ? "TIMEOUT" : "NETWORK_ERROR",
      isNetworkError: true,
      isTimeout,
      message: CONNECTING_MESSAGE,
    };
  }

  if (httpStatus === 502 || httpStatus === 503 || httpStatus === 504) {
    return {
      status: "degraded",
      code: `HTTP_${httpStatus}`,
      isNetworkError: true,
      isTimeout: httpStatus === 504,
      message: CONNECTING_MESSAGE,
    };
  }

  return null;
}

export function getFriendlyApiError(error, fallback = "Đã xảy ra lỗi. Vui lòng thử lại.") {
  if (error?.userMessage) return error.userMessage;
  const classified = classifyApiError(error);
  if (classified?.message) return classified.message;
  const serverMsg =
    error?.response?.data?.message || error?.response?.data?.error;
  if (typeof serverMsg === "string" && serverMsg.trim()) return serverMsg.trim();
  return fallback;
}

class NetworkStatusStore {
  constructor() {
    this.state = {
      status: isBrowserOffline() ? "offline" : "online", // "online" | "degraded" | "offline"
      reason: isBrowserOffline() ? "BROWSER_OFFLINE" : null,
      message: isBrowserOffline() ? CONNECTING_MESSAGE : "",
      checking: false,
      justReconnected: false,
      lastCheckedAt: null,
      lastLatencyMs: null,
      disconnectedAt: isBrowserOffline() ? Date.now() : null,
      retryInSec: 0,
      retryStartedAt: null,
      retryDurationMs: 0,
      failureCount: 0,
      dismissed: false,
    };
    this.listeners = new Set();
    this.countdownTimer = null;
    this.reconnectedTimer = null;
    this.inFlightProbe = null;
    this.initialized = false;
  }

  init() {
    if (this.initialized || typeof window === "undefined") return;
    this.initialized = true;

    window.addEventListener("online", () => {
      this.probeNow({ force: true });
    });

    window.addEventListener("offline", () => {
      this.setOfflineState({
        status: "offline",
        reason: "BROWSER_OFFLINE",
        message: CONNECTING_MESSAGE,
      });
    });

    document.addEventListener("visibilitychange", () => {
      if (
        document.visibilityState === "visible" &&
        this.state.status !== "online"
      ) {
        this.probeNow({ force: true });
      }
    });
  }

  subscribe(listener) {
    this.init();
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getSnapshot() {
    return this.state;
  }

  emit(patch) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((fn) => fn(this.state));
  }

  clearCountdown() {
    if (this.countdownTimer) {
      window.clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }
  }

  scheduleAutoRetry() {
    if (typeof window === "undefined") return;
    this.clearCountdown();
    const stepIdx = Math.min(
      Math.max(0, this.state.failureCount - 1),
      BACKOFF_STEPS_SEC.length - 1
    );
    let remaining = BACKOFF_STEPS_SEC[stepIdx];
    this.emit({
      retryInSec: remaining,
      retryStartedAt: Date.now(),
      retryDurationMs: remaining * 1000,
    });

    this.countdownTimer = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        this.clearCountdown();
        this.emit({ retryInSec: 0 });
        if (!isBrowserOffline()) {
          this.probeNow();
        } else {
          this.scheduleAutoRetry();
        }
      } else {
        this.emit({ retryInSec: remaining });
      }
    }, 1000);
  }

  setOfflineState({ status, reason, message }) {
    const wasOnline = this.state.status === "online";
    const nextFailures = this.state.failureCount + 1;
    if (this.reconnectedTimer) {
      window.clearTimeout(this.reconnectedTimer);
      this.reconnectedTimer = null;
    }
    this.emit({
      status,
      reason,
      message,
      checking: false,
      justReconnected: false,
      failureCount: nextFailures,
      lastCheckedAt: Date.now(),
      disconnectedAt: wasOnline
        ? Date.now()
        : this.state.disconnectedAt || Date.now(),
      dismissed: wasOnline ? false : this.state.dismissed,
    });
    if (!this.countdownTimer) {
      this.scheduleAutoRetry();
    }
  }

  reportSuccess(latencyMs = null) {
    const wasDisconnected = this.state.status !== "online";
    this.clearCountdown();
    if (wasDisconnected) {
      this.emit({
        status: "online",
        reason: null,
        message: "",
        checking: false,
        retryInSec: 0,
        retryStartedAt: null,
        retryDurationMs: 0,
        disconnectedAt: null,
        failureCount: 0,
        dismissed: false,
        justReconnected: true,
        lastCheckedAt: Date.now(),
        lastLatencyMs:
          typeof latencyMs === "number" ? Math.max(1, Math.round(latencyMs)) : this.state.lastLatencyMs,
      });
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("ss:be-reconnected"));
        if (this.reconnectedTimer) window.clearTimeout(this.reconnectedTimer);
        this.reconnectedTimer = window.setTimeout(() => {
          this.emit({ justReconnected: false });
          this.reconnectedTimer = null;
        }, RECONNECTED_BANNER_MS);
      }
    } else if (typeof latencyMs === "number") {
      this.emit({
        lastCheckedAt: Date.now(),
        lastLatencyMs: Math.max(1, Math.round(latencyMs)),
      });
    }
  }

  reportFailure(error) {
    const classified = classifyApiError(error);
    if (!classified) return null;
    this.setOfflineState({
      status: classified.status,
      reason: classified.code,
      message: classified.message,
    });
    return classified;
  }

  dismissBanner() {
    this.emit({ dismissed: true });
  }

  async probeNow({ force = false } = {}) {
    if (typeof window === "undefined") return false;
    if (this.inFlightProbe && !force) return this.inFlightProbe;

    this.clearCountdown();
    if (isBrowserOffline()) {
      this.setOfflineState({
        status: "offline",
        reason: "BROWSER_OFFLINE",
        message: CONNECTING_MESSAGE,
      });
      return false;
    }

    this.emit({
      checking: true,
      retryInSec: 0,
      retryStartedAt: null,
      retryDurationMs: 0,
    });
    const startedAt = performance.now();
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);

    this.inFlightProbe = fetch(PROBE_URL, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => {
        const latency = Math.max(1, Math.round(performance.now() - startedAt));
        if (res.status < 500) {
          this.reportSuccess(latency);
          return true;
        }
        this.setOfflineState({
          status: "degraded",
          reason: `HTTP_${res.status}`,
          message: CONNECTING_MESSAGE,
        });
        return false;
      })
      .catch((err) => {
        const isTimeout = err?.name === "AbortError";
        this.setOfflineState({
          status: isTimeout ? "degraded" : "offline",
          reason: isTimeout ? "TIMEOUT" : "NETWORK_ERROR",
          message: "Đang kết nối với server...",
        });
        return false;
      })
      .finally(() => {
        window.clearTimeout(timer);
        this.inFlightProbe = null;
      });

    return this.inFlightProbe;
  }
}

export const networkStatus = new NetworkStatusStore();

export function useNetworkStatus() {
  const [snapshot, setSnapshot] = useState(() => networkStatus.getSnapshot());
  useEffect(() => networkStatus.subscribe(setSnapshot), []);
  return snapshot;
}
