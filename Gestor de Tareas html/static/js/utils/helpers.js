/* ---------- Escape de HTML ---------- */
export const esc = value =>
  String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);

/* ---------- Colores de libretas ---------- */
export const COLORS = [
  "#ff9500",
  "#007aff",
  "#34c759",
  "#af52de",
  "#ff2d55",
  "#5ac8fa",
  "#ff6b35",
  "#5856d6",
];

export const colorOf = name =>
  COLORS[
    [...name].reduce(
      (acc, char) => (acc * 31 + char.charCodeAt(0)) >>> 0,
      7
    ) % COLORS.length
  ];