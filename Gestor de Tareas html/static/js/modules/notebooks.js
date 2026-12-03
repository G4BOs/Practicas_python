import A from "../api/notebooks.js";
import { tk } from "../api/client.js";
import { S, setPriv, isPriv } from "../state/store.js";
import { $, } from "../utils/dom.js";
import { esc, colorOf } from "../utils/helpers.js";
import { ic } from "../utils/icons.js";
import { toast, msgFor } from "./toast.js";

/* ---------- Dependencias ---------- */
let loadTasks;
let renderTasks;
let setSeg;

export function initNotebooks(dependencies) {
  loadTasks = dependencies.loadTasks;
  renderTasks = dependencies.renderTasks;
  setSeg = dependencies.setSeg;

  $("#books").onclick = e => {
    const row = e.target.closest(".row");
    if (row) openBook(row.dataset.n);
  };

  $("#back").onclick = () => {
    $("#app").classList.remove("pushed");
  };

  $("#lockview").onsubmit = handleUnlock;
}

/* ---------- Procesamiento de libretas ---------- */
export function parseBooks(data) {
  const list = Array.isArray(data)
    ? data
    : (data?.libretas ?? data?.notebooks ?? []);

  const map = new Map();

  list.forEach(item => {
    const name = typeof item === "string"
      ? item
      : (item?.libreta ?? item?.nombre ?? item?.name);

    if (typeof name === "string" && name.trim()) {
      map.set(name, {
        name,
        privada: !!(item && item.privada),
      });
    }
  });

  return [...map.values()];
}

/* ---------- Cargar libretas ---------- */
export async function loadBooks() {
  try {
    const list = parseBooks(await A.books());

    if (S.cur && !list.some(book => book.name === S.cur)) {
      list.push({ name: S.cur, privada: false });
    }

    S.books = list;
    renderBooks();

    return list;
  } catch (error) {
    toast("No se pudo cargar la lista de libretas.");
    console.error(error);
    return null;
  }
}

/* ---------- Renderizar libretas ---------- */
export function renderBooks() {
  $("#books").innerHTML = S.books.map(book =>
    `<button class="row" data-n="${esc(book.name)}" aria-current="${book.name === S.cur}">
      <span class="ico" style="--c:${colorOf(book.name)}">${ic("book")}</span>
      <span class="nm">${esc(book.name)}</span>
      ${book.privada ? ic("lock", "lk") : ""}
      ${ic("chev", "chev")}
    </button>`
  ).join("");
}

/* ---------- Abrir libreta ---------- */
export async function openBook(name) {
  S.cur = name;
  S.filter = "all";

  setSeg();

  $("#title").textContent = $("#bar-title").textContent = name;
  $("#app").classList.add("pushed");
  $("#scroll").scrollTop = 0;

  renderBooks();

  if (isPriv(name) && !tk.get(name)) {
    return lock();
  }

  $("#detail").classList.remove("locked");

  await loadTasks(true);
}

/* ---------- Bloquear libreta ---------- */
export function lock() {
  setPriv(S.cur, true);
  S.tasks = [];

  renderTasks(false);

  $("#detail").classList.add("locked");
  $("#lk-pw").value = "";
  $("#lk-err").textContent = "";

  renderBooks();

  if (matchMedia("(min-width:820px)").matches) {
    setTimeout(() => $("#lk-pw").focus(), 60);
  }
}

/* ---------- Desbloquear libreta ---------- */
async function handleUnlock(event) {
  event.preventDefault();

  const password = $("#lk-pw").value;
  const keep = $("#lk-keep").checked;
  const button = $("#lk-btn");

  if (!password) return;

  button.disabled = true;

  try {
    const result = await A.unlock(S.cur, password, keep);

    if (result?.token) {
      tk.set(S.cur, result.token, keep);
    }

    $("#lk-pw").value = "";
    $("#detail").classList.remove("locked");

    await loadTasks(true);
  } catch (error) {
    $("#lk-err").textContent = msgFor(error);

    const input = $("#lk-pw");
    input.classList.remove("shake");
    void input.offsetWidth;
    input.classList.add("shake");
    input.select();
  } finally {
    button.disabled = false;
  }
}