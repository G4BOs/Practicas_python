
import { $ } from "../utils/dom.js";
import { ic } from "../utils/icons.js";
import { S, isPriv } from "../state/store.js";
import { tk } from "../api/client.js";

export function initMenu({ lock, openSheet }) {
  const menu = $("#menu");

  $("#more").onclick = event => {
    event.stopPropagation();

    if (!menu.hidden) {
      menu.hidden = true;
      return;
    }

    menu.innerHTML = isPriv(S.cur)
      ? `<button class="mi" role="menuitem" data-a="change">Cambiar contraseña ${ic("key")}</button>
         <button class="mi" role="menuitem" data-a="lock">Bloquear ahora ${ic("lock")}</button>
         <hr>
         <button class="mi red" role="menuitem" data-a="remove">Quitar contraseña ${ic("open")}</button>
         <hr>
         <button class="mi red" role="menuitem" data-a="delete">Eliminar libreta ${ic("trash")}</button>`
      : `<button class="mi" role="menuitem" data-a="set">Proteger con contraseña ${ic("lock")}</button>
         <hr>
         <button class="mi red" role="menuitem" data-a="delete">Eliminar libreta ${ic("trash")}</button>`;

    menu.hidden = false;
  };

  menu.onclick = event => {
    const button = event.target.closest(".mi");
    if (!button) return;

    menu.hidden = true;

    if (button.dataset.a === "lock") {
      tk.del(S.cur);
      lock();
    } else {
      openSheet(button.dataset.a);
    }
  };

  document.addEventListener("click", () => {
    menu.hidden = true;
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") menu.hidden = true;
  });
}
