import { API_BASE, METHOD } from "../config.js";

/* ---------- Errores de API ---------- */
export class ApiError extends Error {
  constructor(status, data) {
    super("HTTP " + status);
    this.status = status;
    this.data = data;
  }
}

/* ---------- Token de acceso ---------- */
// Token por libreta (nunca se almacena la contraseña).
export const tk = {
  get(b) {
    try {
      return sessionStorage.getItem("tk:" + b) || localStorage.getItem("tk:" + b);
    } catch {
      return null;
    }
  },

  set(b, t, keep) {
    this.del(b);
    try {
      (keep ? localStorage : sessionStorage).setItem("tk:" + b, t);
    } catch {}
  },

  del(b) {
    try {
      sessionStorage.removeItem("tk:" + b);
      localStorage.removeItem("tk:" + b);
    } catch {}
  },
};

/* ---------- Peticiones HTTP ---------- */
export async function api(path, body = {}, auth = true) {
  const headers = {
    "Content-Type": "application/json",
    "Accept": "application/json",
  };

  const t = auth && body.libreta && tk.get(body.libreta);
  if (t) headers["X-Libreta-Token"] = t;

  const res = await fetch(API_BASE + path, {
    method: METHOD,
    headers,
    body: JSON.stringify(body),
  });

  const data = (res.headers.get("content-type") || "").includes("json")
    ? await res.json().catch(() => null)
    : null;

  if (!res.ok) throw new ApiError(res.status, data);

  return data;
}