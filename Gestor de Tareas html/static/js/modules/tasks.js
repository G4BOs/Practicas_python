import A from "../api/notebooks.js";
import { S, FILTERS } from "../state/store.js";
import { $ } from "../utils/dom.js";
import { esc } from "../utils/helpers.js";
import { ic } from "../utils/icons.js";
import { fail } from "./toast.js";

/* ---------- Estado interno ---------- */
let swiped = false;

export function setSwiped(value) {
  swiped = value;
}

/* ---------- Cargar tareas ---------- */
export async function loadTasks(anim) {
  const name = S.cur;
  const [complete, incomplete] = FILTERS[S.filter];

  try {
    const data = await A.tasks(name, complete, incomplete);

    if (name !== S.cur) return;

    S.tasks = Array.isArray(data?.tareas) ? data.tareas : [];

    renderTasks(anim);
  } catch (error) {
    fail(error, "No se pudo cargar la libreta. ¿Está corriendo el backend?");
  }
}

/* ---------- Renderizar tareas ---------- */
export function renderTasks(anim) {
  $("#tasks").innerHTML = S.tasks.map((task, index) =>
    `<li class="trow${anim ? " enter" : ""}${task.completo ? " done" : ""}" data-id="${esc(task.id)}" style="--i:${Math.min(index, 10)}">
      <button class="dbg" aria-label="Eliminar tarea">${ic("trash")}</button>
      <div class="fg">
        <button class="circ" aria-pressed="${!!task.completo}" aria-label="${task.completo ? "Marcar como pendiente" : "Marcar como completa"}">${ic("check")}</button>
        <span class="tt">${esc(task.tarea)}</span>
        <button class="x" aria-label="Eliminar tarea">${ic("trash")}</button>
      </div>
    </li>`
  ).join("");

  const count = S.tasks.length;
  const all = S.filter === "all";

  $("#count").textContent = count
    ? `${count} ${count === 1 ? "tarea" : "tareas"}`
    : "";

  $("#tasks").hidden = !count;

  const empty = $("#empty");
  empty.hidden = !!count;

  empty.innerHTML = `${ic("list")}<b>${all ? "Sin tareas" : "Nada por aquí"}</b>${all ? "Escribe la primera abajo." : "Ninguna tarea coincide con este filtro."}`;
}

/* ---------- Buscar tarea por ID ---------- */
export const byId = li =>
  S.tasks.find(task => String(task.id) === li.dataset.id);

/* ---------- Eventos de tareas ---------- */
export function initTasks() {
  $("#tasks").addEventListener("click", event => {
    if (swiped) return;

    const li = event.target.closest(".trow");
    const task = li && byId(li);

    if (!task) return;

    if (event.target.closest(".circ")) {
      toggle(task, li);
    } else if (event.target.closest(".x,.dbg")) {
      remove(task, li);
    }
  });

  /* ---------- Añadir tarea ---------- */
  const syncSend = () =>
    $(".send").disabled = !$("#add-text").value.trim();

  $("#add-text").oninput = syncSend;
  syncSend();

  $("#add").onsubmit = async event => {
    event.preventDefault();

    const input = $("#add-text");
    const value = input.value.trim();

    if (!value) return;

    input.value = "";
    syncSend();

    if (S.filter === "done") {
      S.filter = "all";
      setSeg();
    }

    try {
      await A.add(S.cur, value);
      await loadTasks(false);
    } catch (error) {
      input.value = value;
      syncSend();
      fail(error, "No se pudo agregar la tarea.");
    }
  };

  /* ---------- Filtros ---------- */
  $("#seg").onclick = event => {
    const button = event.target.closest("button");

    if (!button || button.dataset.f === S.filter) return;

    S.filter = button.dataset.f;
    setSeg();
    loadTasks(false);
  };

  /* ---------- Indicador de scroll ---------- */
  document.querySelectorAll(".scroll").forEach(element =>
    element.addEventListener("scroll", () =>
      element.parentElement
        .querySelector(".bar")
        .classList.toggle("scrolled", element.scrollTop > 44),
      { passive: true }
    )
  );
}

/* ---------- Actualizar filtro visual ---------- */
export function setSeg() {
  const segment = $("#seg");

  segment.style.setProperty(
    "--i",
    Object.keys(FILTERS).indexOf(S.filter)
  );

  segment.querySelectorAll("button").forEach(button =>
    button.setAttribute("aria-selected", button.dataset.f === S.filter)
  );
}

/* ---------- Completar o desmarcar ---------- */
async function toggle(task, li) {
  const name = S.cur;
  const was = !!task.completo;

  task.completo = !was;
  li.classList.toggle("done", !was);
  li.classList.add("just");

  const hide =
    (S.filter === "pending" && !was) ||
    (S.filter === "done" && was);

  try {
    await (was ? A.undo : A.done)(name, task.id);

    setTimeout(() => {
      if (name !== S.cur) return;

      if (hide) {
        li.classList.add("leave");
        setTimeout(() => {
          if (name === S.cur) loadTasks(false);
        }, 320);
      } else {
        loadTasks(false);
      }
    }, hide ? 700 : 350);

  } catch (error) {
    fail(
      error,
      was
        ? "No se pudo desmarcar la tarea."
        : "No se pudo completar la tarea."
    );

    loadTasks(false);
  }
}

/* ---------- Eliminar tarea ---------- */
export async function remove(task, li) {
  const name = S.cur;
  li.classList.add("leave");

  try {
    await A.del(name, task.id);
    setTimeout(() => {
      if (name === S.cur) loadTasks(false);
    }, 330);
  } catch (error) {
    fail(error, "No se pudo eliminar la tarea.");
    if (name === S.cur) loadTasks(false);
  }
}