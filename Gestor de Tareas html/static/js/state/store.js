/* ---------- Estado global ---------- */
export const S = {
  books: [],
  cur: null,
  filter: "all",
  tasks: [],
};

/* ---------- Filtros ---------- */
// [completas, incompletas]
export const FILTERS = {
  all: [true, true],
  pending: [false, true],
  done: [true, false],
};

/* ---------- Privacidad ---------- */
export const isPriv = n =>
  S.books.find(b => b.name === n)?.privada;

export const setPriv = (n, v) => {
  const b = S.books.find(x => x.name === n);
  if (b) b.privada = v;
};