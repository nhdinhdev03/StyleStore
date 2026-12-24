/**
 * Shared ref-counted scroll lock for modals, drawers, and overlays.
 * Prevents nested/concurrent overlays from permanently leaving body/html locked
 * and reduces iOS Safari background rubber-banding.
 */
let lockCount = 0;
let prevHtmlOverflow = "";
let prevBodyOverflow = "";
let prevBodyOverscroll = "";

export function lockScroll() {
  if (typeof document === "undefined") return;
  if (lockCount === 0) {
    prevHtmlOverflow = document.documentElement.style.overflow;
    prevBodyOverflow = document.body.style.overflow;
    prevBodyOverscroll = document.body.style.overscrollBehavior;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
  }
  lockCount += 1;
}

export function unlockScroll() {
  if (typeof document === "undefined" || lockCount === 0) return;
  lockCount -= 1;
  if (lockCount === 0) {
    document.documentElement.style.overflow = prevHtmlOverflow;
    document.body.style.overflow = prevBodyOverflow;
    document.body.style.overscrollBehavior = prevBodyOverscroll;
  }
}

export default { lockScroll, unlockScroll };
