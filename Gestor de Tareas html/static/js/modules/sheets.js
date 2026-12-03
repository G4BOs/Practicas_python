
import A from "../api/notebooks.js";
import { tk } from "../api/client.js";
import { S, setPriv, isPriv } from "../state/store.js";
import { $ } from "../utils/dom.js";
import { ic } from "../utils/icons.js";
import { toast, msgFor } from "./toast.js";
import { renderBooks, openBook, loadBooks } from "./notebooks.js";
import { renderTasks } from "./tasks.js";

/* ---------- Elementos y utilidades ---------- */
const sheet = $("#sheet");

const pw = (id, placeholder, autocomplete) =>
  `<input class="field" type="password" id="${id}" placeholder="${placeholder}" autocomplete="${autocomplete}" aria-label="${placeholder}">`;

/* ---------- Fragmentos de formularios ---------- */
const WARN = `
  <div class="warn">
    ${ic("warn")}
    <div>
      <b>Sin recuperación.</b>
      No hay cuentas ni correo: si olvidas la contraseña, nadie podrá restablecerla y la libreta quedará bloqueada para siempre.
    </div>
  </div>
`;

const KEEP = `
  <label class="sw-row">
    <span>
      Mantener desbloqueada
      <small>En este dispositivo. Se guarda un acceso, no tu contraseña.</small>
    </span>
    <input type="checkbox" class="sw" id="sh-keep">
  </label>
`;

const ACK = `
  <label class="sw-row">
    <span>Entiendo que no se puede recuperar</span>
    <input type="checkbox" class="sw" id="sh-ack">
  </label>
`;

const NEWPW =
  pw("sh-new", "Nueva contraseña (mín. 6)", "new-password") +
  pw("sh-rep", "Repite la contraseña", "new-password");

/* ---------- Configuración de ventanas ---------- */
const SHEETS = {
  new: {
    t: "Nueva libreta",
    ok: "Crear",
    body: `
      <input class="field" id="sh-name" placeholder="Nombre"
        maxlength="60" autocomplete="off" aria-label="Nombre">
      <p class="note">
        Puedes protegerla con contraseña después, desde el menú de opciones.
      </p>
    `,
  },

  set: {
    t: "Proteger libreta",
    ok: "Proteger",
    body: WARN + NEWPW + KEEP + ACK,
  },

  change: {
    t: "Cambiar contraseña",
    ok: "Cambiar",
    body:
      pw("sh-cur", "Contraseña actual", "current-password") +
      WARN + NEWPW + KEEP + ACK,
  },

  remove: {
    t: "Quitar contraseña",
    ok: "Quitar contraseña",
    red: 1,
    body: `
      <p class="note">
        La libreta dejará de ser privada: cualquiera que abra la app podrá verla.
      </p>
    ` + pw("sh-cur", "Contraseña actual", "current-password"),
  },

  delete: {
    t: "Eliminar libreta",
    ok: "Eliminar definitivamente",
    red: 1,
    body: `
      <p class="note">
        ¿Seguro que quieres eliminar la libreta
        <b id="sh-delete-name"></b>?
        Esta acción no se puede deshacer y también eliminará sus tareas.
      </p>
      <div id="sh-delete-password"></div>
    `,
  },
};

/* ---------- Obtener valores ---------- */
const val = id => $("#" + id)?.value ?? "";

/* ---------- Validación ---------- */
function valid(mode) {
  if (mode === "new") {
    return val("sh-name").trim().length > 0;
  }

  if (mode === "remove") {
    return val("sh-cur").length > 0;
  }

  if (mode === "delete") {
    return !isPriv(S.cur) || val("sh-delete-pw").length > 0;
  }

  const ok =
    val("sh-new").length >= 6 &&
    val("sh-new") === val("sh-rep") &&
    $("#sh-ack").checked;

  return mode === "change"
    ? ok && val("sh-cur").length > 0
    : ok;
}

/* ---------- Abrir ventana ---------- */
export function openSheet(mode) {
  const config = SHEETS[mode];

  if (!config) return;

  sheet.innerHTML = `
    <form id="shf" novalidate>
      <div class="sh-head">
        <button type="button" class="link" id="sh-x">Cancelar</button>
        <h3>${config.t}</h3>
        <span></span>
      </div>

      <div class="sh-body">
        ${config.body}
        <p class="err" id="sh-err" role="alert"></p>
        <button class="btn${config.red ? " red" : ""}"
          id="sh-ok" disabled>${config.ok}</button>
      </div>
    </form>
  `;

  if (mode === "delete") {
    $("#sh-delete-name").textContent = S.cur;

    if (isPriv(S.cur)) {
      $("#sh-delete-password").innerHTML =
        pw("sh-delete-pw", "Contraseña actual", "current-password");
    }
  }

  const form = $("#shf");

  form.oninput = form.onchange = () => {
    $("#sh-ok").disabled = !valid(mode);
  };

  $("#sh-x").onclick = () => sheet.close();

  form.onsubmit = event => {
    event.preventDefault();
    submit(mode);
  };

  sheet.showModal();
  form.querySelector("input")?.focus();

  $("#sh-ok").disabled = !valid(mode);
}

/* ---------- Cerrar al pulsar fuera ---------- */
export function initSheets() {
  sheet.onclick = event => {
    if (event.target === sheet) sheet.close();
  };

  $("#new-book").onclick = () => openSheet("new");
}

/* ---------- Enviar formulario ---------- */
async function submit(mode) {
  const name = S.cur;
  const keep = !!$("#sh-keep")?.checked;
  const button = $("#sh-ok");
  const errorElement = $("#sh-err");

  button.disabled = true;
  errorElement.textContent = "";

  try {
    if (mode === "new") {
      const bookName = val("sh-name").trim();

      sheet.close();

      if (!S.books.some(book => book.name === bookName)) {
        S.books.push({ name: bookName, privada: false });
      }

      await openBook(bookName);
      await loadBooks();
      return;
    }

    if (mode === "delete") {
      const password = isPriv(name)
        ? val("sh-delete-pw")
        : null;

      await A.deleteNotebook(name, password);

      sheet.close();

      tk.del(name);
      S.cur = null;
      S.tasks = [];

      const books = await loadBooks();

      if (books === null) return;

      if (books.length) {
        await openBook(books[0].name);
      } else {
        S.cur = null;
        S.tasks = [];
        $("#app").classList.remove("pushed");
        $("#detail").classList.remove("locked");
        $("#title").textContent = "";
        $("#bar-title").textContent = "";
        renderBooks();
        renderTasks(false);
      }

      toast("Libreta eliminada");
      return;
    }

    if (mode === "remove") {
      await A.rmPw(name, val("sh-cur"));

      tk.del(name);
      setPriv(name, false);

      toast("La libreta ya no es privada");
    } else {
      const result = mode === "set"
        ? await A.setPw(name, val("sh-new"), keep)
        : await A.changePw(
            name,
            val("sh-cur"),
            val("sh-new"),
            keep
          );

      if (result?.token) {
        tk.set(name, result.token, keep);
      }

      setPriv(name, true);

      toast(
        mode === "set"
          ? "Libreta protegida"
          : "Contraseña cambiada"
      );
    }

    sheet.close();
    renderBooks();

  }    catch (error) {
    console.error(error);
    button.disabled = false;
    errorElement.textContent = msgFor(error);

    if (error.status === 403) {
      const input = mode === "delete"
        ? $("#sh-delete-pw")
        : ["change", "remove"].includes(mode)
          ? $("#sh-cur")
          : null;

      if (input) {
        input.classList.remove("shake");
        void input.offsetWidth;
        input.classList.add("shake");
        input.select();
      }
    }
  }
}
