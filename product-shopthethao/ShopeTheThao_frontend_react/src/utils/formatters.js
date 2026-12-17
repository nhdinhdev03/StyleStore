export const vndFormatter = (value) =>
  `${value ?? ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export const vndParser = (value) =>
  `${value ?? ""}`.replace(/\./g, "").replace(/[^\d]/g, "");
