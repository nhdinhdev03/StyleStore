/**
 * Coordinates live storefront syncing across initial mount, Admin cross-tab notifications
 * (BroadcastChannel / storage / custom events / BE reconnect), and passive tab focus/visibility
 * changes with a configurable cooldown to eliminate burst duplicate API storms.
 */
export function subscribeLiveSync({
  onLoad,
  storageKey,
  channelName,
  customEvents = [],
  cooldownMs = 10_000,
}) {
  let activeController = null;
  let lastFetchMs = 0;

  const trigger = (force = false) => {
    const now = Date.now();
    if (!force && now - lastFetchMs < cooldownMs) {
      return;
    }
    lastFetchMs = now;
    if (activeController) {
      activeController.abort();
    }
    activeController = new AbortController();
    Promise.resolve(onLoad(activeController.signal)).catch(() => {});
  };

  trigger(true);

  const onImmediate = () => trigger(true);
  const onPassiveFocus = () => trigger(false);
  const onPassiveVisibility = () => {
    if (document.visibilityState === "visible") {
      trigger(false);
    }
  };
  const onStorage = (e) => {
    if (storageKey && e.key === storageKey) {
      trigger(true);
    }
  };

  window.addEventListener("focus", onPassiveFocus);
  document.addEventListener("visibilitychange", onPassiveVisibility);
  window.addEventListener("ss:be-reconnected", onImmediate);
  if (storageKey) {
    window.addEventListener("storage", onStorage);
  }
  for (const evt of customEvents) {
    window.addEventListener(evt, onImmediate);
  }

  let channel = null;
  if (channelName && typeof BroadcastChannel !== "undefined") {
    try {
      channel = new BroadcastChannel(channelName);
      channel.onmessage = onImmediate;
    } catch {
      channel = null;
    }
  }

  return () => {
    if (activeController) {
      activeController.abort();
    }
    window.removeEventListener("focus", onPassiveFocus);
    document.removeEventListener("visibilitychange", onPassiveVisibility);
    window.removeEventListener("ss:be-reconnected", onImmediate);
    if (storageKey) {
      window.removeEventListener("storage", onStorage);
    }
    for (const evt of customEvents) {
      window.removeEventListener(evt, onImmediate);
    }
    if (channel) {
      channel.close();
    }
  };
}
