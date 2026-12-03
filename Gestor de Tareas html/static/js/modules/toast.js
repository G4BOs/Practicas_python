import { $ } from "../utils/dom.js";
import { ApiError, tk } from "../api/client.js";
import { S } from "../state/store.js";

/* ---------- Notificaciones ---------- */
let toastTimer;

export function toast(message) {
  const t = $("#toast");
  t.textContent = message;
  t.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(
    () => t.classList.remove("show"),
    3200
  );
}

/* ---------- Mensajes de error ---------- */
export function msgFor(error) {
  if (!(error instanceof ApiError)) {
    return "No se pudo conectar con el servidor.";
  }

  if (error.status === 401) {
    return "Acceso no autorizado.";
  }

  if (error.status === 403) {
    return "Contraseña incorrecta.";
  }

  if (error.status === 429) {
    const retry = error.data?.retry_after;

    return `Demasiados intentos. Prueba de nuevo ${
      retry ? "en " + retry + " s" : "más tarde"
    }.`;
  }

  return "Algo salió mal en el servidor.";
}

/* ---------- Manejo de errores ---------- */
let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function fail(error, message) {
  console.error(error);

  if (error instanceof ApiError && error.status === 401) {
    tk.del(S.cur);
    unauthorizedHandler?.();
    return;
  }

  toast(message);
}