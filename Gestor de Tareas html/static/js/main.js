/* ---------- Imports ---------- */
import { initIcons } from "./utils/icons.js";
import { S } from "./state/store.js";

import {
  loadBooks,
  renderBooks,
  openBook,
  lock,
  initNotebooks,
} from "./modules/notebooks.js";

import {
  initTasks,
  loadTasks,
  renderTasks,
  setSeg,
} from "./modules/tasks.js";

import { initGestures } from "./modules/gestures.js";
import { initMenu } from "./modules/menu.js";
import { initSheets, openSheet } from "./modules/sheets.js";

import { setUnauthorizedHandler } from "./modules/toast.js";

/* ---------- Inicialización ---------- */
function init() {
  // Iconos del HTML
  initIcons();

  // Conectar módulos
  initNotebooks({
    loadTasks,
    renderTasks,
    setSeg,
  });

  initTasks();
  initGestures();
  initSheets();

  initMenu({
    lock,
    openSheet,
  });

  // Respuesta global ante errores 401
  setUnauthorizedHandler(lock);
}

/* ---------- Arranque ---------- */
async function start() {
  init();

  setSeg();

  const books = await loadBooks();

  if (!books || !books.length) {
    S.books = [{ name: "General", privada: false }];
    renderBooks();
  }

  // En escritorio se abre la primera libreta automáticamente.
  // En móvil se empieza mostrando la lista.
  if (matchMedia("(min-width:820px)").matches) {
    openBook(S.books[0].name);
  }
}

start();