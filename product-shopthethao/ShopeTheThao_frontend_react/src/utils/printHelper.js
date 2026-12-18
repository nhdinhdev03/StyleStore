/**
 * Triggers a clean A4 print session by scoping the viewport with `body.ss-printing`
 * (styled in src/styles/base.css @media print) and cleaning up reliably after print.
 */
export const triggerA4Print = (customPrintFn) => {
  if (typeof window === "undefined") return;
  document.body.classList.add("ss-printing");
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    document.body.classList.remove("ss-printing");
    window.removeEventListener("afterprint", cleanup);
  };
  window.addEventListener("afterprint", cleanup);
  if (typeof customPrintFn === "function") {
    customPrintFn();
  } else {
    window.print();
  }
  setTimeout(cleanup, 1500);
};

export default triggerA4Print;
