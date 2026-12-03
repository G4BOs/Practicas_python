import { $ } from "../utils/dom.js";
import { byId, remove, setSwiped } from "./tasks.js";

/* ---------- Gestos táctiles ---------- */
export function initGestures() {
  const tasksEl = $("#tasks");
  let sw = null;

  const closeSwipes = except => {
    tasksEl.querySelectorAll('.fg[data-o="-88"]').forEach(fg => {
      if (fg !== except) {
        fg.dataset.o = 0;
        fg.style.transform = "";
      }
    });
  };

  tasksEl.addEventListener("pointerdown", event => {
    if (event.pointerType !== "touch") return;

    const fg = event.target.closest(".fg");
    if (!fg) return;

    closeSwipes(fg);

    sw = {
      fg,
      x: event.clientX,
      y: event.clientY,
      base: +fg.dataset.o || 0,
      dx: 0,
      on: false,
    };
  });

  tasksEl.addEventListener("pointermove", event => {
    if (!sw) return;

    const dx = event.clientX - sw.x;

    if (!sw.on) {
      if (Math.abs(dx) < 8) return;

      if (Math.abs(event.clientY - sw.y) > Math.abs(dx)) {
        sw = null;
        return;
      }

      sw.on = true;
      sw.fg.classList.add("drag");
      sw.fg.setPointerCapture(event.pointerId);
    }

    const width = sw.fg.clientWidth;
    const limit = width * 0.15;
    const raw = sw.base + dx;

    // Resistencia progresiva desde el 55%
    const resisted = raw < -limit
      ? -limit - (Math.abs(raw) - limit) * 0.12
      : raw;

    sw.dx = Math.max(
      -Math.max(201, width * 0.82),
      Math.min(0, resisted)
    );

    sw.fg.style.transform = `translateX(${sw.dx}px)`;
  });

  function endSwipe() {
    if (!sw) return;

    const { fg, dx, on } = sw;
    sw = null;

    if (!on) return;

    fg.classList.remove("drag");

    setSwiped(true);
    setTimeout(() => setSwiped(false), 60);

    if (dx < -200) {
      const li = fg.closest(".trow");
      const task = byId(li);

      fg.style.transform = "translateX(-100%)";

      if (task) remove(task, li);
      return;
    }

    const open = dx < -44;

    fg.dataset.o = open ? -88 : 0;
    fg.style.transform = open ? "translateX(-88px)" : "";
  }

  tasksEl.addEventListener("pointerup", endSwipe);
  tasksEl.addEventListener("pointercancel", endSwipe);
}