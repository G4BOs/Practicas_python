
import { api } from "./client.js";

const A = {
  books: () => api("/get_notebooks"),

  tasks: (libreta, completas, incompletas) =>
    api("/get_tasks", { libreta, completas, incompletas }),

  add: (libreta, tarea) =>
    api("/add_task", { libreta, tarea }),

  done: (libreta, id) =>
    api("/complete_task", { libreta, id }),

  undo: (libreta, id) =>
    api("/uncomplete_task", { libreta, id }),

  del: (libreta, id) =>
    api("/delete_task", { libreta, id }),

  deleteNotebook: (libreta, password = null) =>
    api("/delete_notebook", { libreta, password }, false),

  unlock: (libreta, password, recordar) =>
    api("/unlock_notebook", { libreta, password, recordar }, false),

  setPw: (libreta, password, recordar) =>
    api("/set_password", { libreta, password, recordar }, false),

  changePw: (libreta, password_actual, password_nueva, recordar) =>
    api("/change_password", {
      libreta,
      password_actual,
      password_nueva,
      recordar,
    }, false),

  rmPw: (libreta, password) =>
    api("/remove_password", { libreta, password }, false),
};

export default A;
