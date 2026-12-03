/* ---------- Iconos SVG ---------- */
export const ic = (name, className = "") =>
  `<svg class="ic ${className}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${name}"/></svg>`;

/* ---------- Inicialización de iconos ---------- */
export function initIcons() {
  document.querySelectorAll("[data-ic]").forEach(element => {
    element.insertAdjacentHTML("afterbegin", ic(element.dataset.ic));
  });
}