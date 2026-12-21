import { API_BASE_URL } from "config/env";

class UserHistorySSEService {
  constructor() {
    this.authEventSource = null;
    this.adminEventSource = null;
    this.reconnectAttempts = { auth: 0, admin: 0 };
    this.maxReconnectAttempts = 3;
    this.baseReconnectDelay = 2000;
    this.reconnectTimeouts = { auth: null, admin: null };
    this.connectTimers = { auth: null, admin: null };
    this.closeTimers = { auth: null, admin: null };
    this.lastAuthData = null;
    this.lastAdminData = null;
    this.isAuthConnecting = false;
    this.isAdminConnecting = false;
    this.callbacks = {
      auth: [],
      admin: [],
    };

    if (typeof window !== "undefined") {
      window.addEventListener("beforeunload", () => {
        this.closeAllConnections();
      });
      window.addEventListener("ss:be-reconnected", () => {
        this.reconnectActiveStreams();
      });
    }
  }

  reconnectActiveStreams() {
    this.reconnectAttempts.auth = 0;
    this.reconnectAttempts.admin = 0;
    if (
      this.callbacks.auth.length > 0 &&
      !this.authEventSource &&
      !this.isAuthConnecting
    ) {
      this.connectToAuthStream();
    }
    if (
      this.callbacks.admin.length > 0 &&
      !this.adminEventSource &&
      !this.isAdminConnecting
    ) {
      this.connectToAdminStream();
    }
  }

  subscribeToAuthActivities(callback) {
    this.callbacks.auth.push(callback);
    if (this.closeTimers.auth) {
      clearTimeout(this.closeTimers.auth);
      this.closeTimers.auth = null;
    }
    if (this.lastAuthData) {
      setTimeout(() => callback(this.lastAuthData), 0);
    }
    if (!this.authEventSource && !this.isAuthConnecting && !this.connectTimers.auth) {
      // Short debounce avoids duplicate/aborted EventSource opens under React 18 StrictMode
      this.connectTimers.auth = setTimeout(() => {
        this.connectTimers.auth = null;
        if (this.callbacks.auth.length > 0 && !this.authEventSource && !this.isAuthConnecting) {
          this.connectToAuthStream();
        }
      }, 120);
    }
    return () => {
      this.callbacks.auth = this.callbacks.auth.filter((cb) => cb !== callback);
      if (this.callbacks.auth.length === 0) {
        if (this.connectTimers.auth) {
          clearTimeout(this.connectTimers.auth);
          this.connectTimers.auth = null;
        }
        if (this.closeTimers.auth) clearTimeout(this.closeTimers.auth);
        this.closeTimers.auth = setTimeout(() => {
          this.closeTimers.auth = null;
          if (this.callbacks.auth.length === 0) {
            this.closeAuthConnection();
          }
        }, 180);
      }
    };
  }

  subscribeToAdminActivities(callback) {
    this.callbacks.admin.push(callback);
    if (this.closeTimers.admin) {
      clearTimeout(this.closeTimers.admin);
      this.closeTimers.admin = null;
    }
    if (this.lastAdminData) {
      setTimeout(() => callback(this.lastAdminData), 0);
    }
    if (!this.adminEventSource && !this.isAdminConnecting && !this.connectTimers.admin) {
      this.connectTimers.admin = setTimeout(() => {
        this.connectTimers.admin = null;
        if (this.callbacks.admin.length > 0 && !this.adminEventSource && !this.isAdminConnecting) {
          this.connectToAdminStream();
        }
      }, 120);
    }
    return () => {
      this.callbacks.admin = this.callbacks.admin.filter((cb) => cb !== callback);
      if (this.callbacks.admin.length === 0) {
        if (this.connectTimers.admin) {
          clearTimeout(this.connectTimers.admin);
          this.connectTimers.admin = null;
        }
        if (this.closeTimers.admin) clearTimeout(this.closeTimers.admin);
        this.closeTimers.admin = setTimeout(() => {
          this.closeTimers.admin = null;
          if (this.callbacks.admin.length === 0) {
            this.closeAdminConnection();
          }
        }, 180);
      }
    };
  }

  buildStreamUrl(streamPath) {
    const cleanBase = API_BASE_URL.replace(/\/+$/, "");
    const url = new URL(`${cleanBase}/userhistory-sse/stream/${streamPath}`);
    const token = localStorage.getItem("token");
    if (token && token !== "undefined" && token !== "null") {
      const rawToken = token.replace(/^Bearer\s+/i, "").trim();
      if (rawToken) {
        url.searchParams.append("token", rawToken);
      }
    }
    url.searchParams.append("t", Date.now());
    return url.toString();
  }

  connectToAuthStream() {
    if (
      this.isAuthConnecting ||
      typeof EventSource === "undefined" ||
      (typeof navigator !== "undefined" && navigator.onLine === false)
    ) {
      return;
    }
    this.isAuthConnecting = true;

    try {
      this.authEventSource = new EventSource(
        this.buildStreamUrl("auth-activities")
      );

      this.authEventSource.onopen = () => {
        this.reconnectAttempts.auth = 0;
        this.isAuthConnecting = false;
      };

      this.authEventSource.addEventListener("AUTH_ACTIVITY", (event) => {
        try {
          const data = JSON.parse(event.data);
          const mergedContent = this.mergeReadStatus(
            this.lastAuthData?.content,
            data?.content
          );
          const payload = { ...data, content: mergedContent };
          this.lastAuthData = payload;
          this.callbacks.auth.forEach((cb) => cb(payload));
        } catch (error) {
          console.error("Error parsing AUTH_ACTIVITY:", error);
        }
      });

      this.authEventSource.onerror = () => {
        this.handleReconnect("auth", () => this.connectToAuthStream());
      };
    } catch {
      this.isAuthConnecting = false;
    }
  }

  connectToAdminStream() {
    if (
      this.isAdminConnecting ||
      typeof EventSource === "undefined" ||
      (typeof navigator !== "undefined" && navigator.onLine === false)
    ) {
      return;
    }
    this.isAdminConnecting = true;

    try {
      this.adminEventSource = new EventSource(
        this.buildStreamUrl("admin-activities")
      );

      this.adminEventSource.onopen = () => {
        this.reconnectAttempts.admin = 0;
        this.isAdminConnecting = false;
      };

      this.adminEventSource.addEventListener("ADMIN_ACTIVITY", (event) => {
        try {
          const data = JSON.parse(event.data);
          const mergedContent = this.mergeReadStatus(
            this.lastAdminData?.content,
            data?.content
          );
          const payload = { ...data, content: mergedContent };
          this.lastAdminData = payload;
          this.callbacks.admin.forEach((cb) => cb(payload));
        } catch (error) {
          console.error("Error parsing ADMIN_ACTIVITY:", error);
        }
      });

      this.adminEventSource.onerror = () => {
        this.handleReconnect("admin", () => this.connectToAdminStream());
      };
    } catch {
      this.isAdminConnecting = false;
    }
  }

  handleReconnect(type, reconnectFn) {
    if (type === "auth") {
      this.authEventSource?.close();
      this.authEventSource = null;
      this.isAuthConnecting = false;
    } else {
      this.adminEventSource?.close();
      this.adminEventSource = null;
      this.isAdminConnecting = false;
    }

    if (this.reconnectTimeouts[type]) {
      clearTimeout(this.reconnectTimeouts[type]);
      this.reconnectTimeouts[type] = null;
    }

    if (
      this.callbacks[type]?.length > 0 &&
      this.reconnectAttempts[type] < this.maxReconnectAttempts
    ) {
      const attempt = this.reconnectAttempts[type];
      this.reconnectAttempts[type] += 1;
      const delay = Math.min(30000, this.baseReconnectDelay * Math.pow(2, attempt));
      this.reconnectTimeouts[type] = setTimeout(() => {
        this.reconnectTimeouts[type] = null;
        if (this.callbacks[type]?.length > 0) {
          reconnectFn();
        }
      }, delay);
    }
  }

  mergeReadStatus(oldItems = [], newItems = []) {
    if (!Array.isArray(newItems)) return [];
    const prevList = Array.isArray(oldItems) ? oldItems : [];
    return newItems.map((newItem) => {
      const oldItem = prevList.find(
        (item) => item.idHistory === newItem.idHistory
      );
      return oldItem?.readStatus === 1 ? { ...newItem, readStatus: 1 } : newItem;
    });
  }

  closeAuthConnection() {
    if (this.connectTimers.auth) {
      clearTimeout(this.connectTimers.auth);
      this.connectTimers.auth = null;
    }
    if (this.closeTimers.auth) {
      clearTimeout(this.closeTimers.auth);
      this.closeTimers.auth = null;
    }
    if (this.authEventSource) {
      this.authEventSource.close();
      this.authEventSource = null;
    }
    this.isAuthConnecting = false;
    if (this.reconnectTimeouts.auth) {
      clearTimeout(this.reconnectTimeouts.auth);
      this.reconnectTimeouts.auth = null;
    }
  }

  closeAdminConnection() {
    if (this.connectTimers.admin) {
      clearTimeout(this.connectTimers.admin);
      this.connectTimers.admin = null;
    }
    if (this.closeTimers.admin) {
      clearTimeout(this.closeTimers.admin);
      this.closeTimers.admin = null;
    }
    if (this.adminEventSource) {
      this.adminEventSource.close();
      this.adminEventSource = null;
    }
    this.isAdminConnecting = false;
    if (this.reconnectTimeouts.admin) {
      clearTimeout(this.reconnectTimeouts.admin);
      this.reconnectTimeouts.admin = null;
    }
  }

  resetCache() {
    this.lastAuthData = null;
    this.lastAdminData = null;
  }

  closeAllConnections() {
    this.closeAuthConnection();
    this.closeAdminConnection();
    this.resetCache();
  }
}

export const userHistorySSE = new UserHistorySSEService();
