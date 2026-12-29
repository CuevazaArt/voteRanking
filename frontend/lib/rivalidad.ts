// La rivalidad de un tema: qué tan cerca está cada candidato del lugar de
// arriba, y cuál es la carrera más cerrada de la tabla. Sale de los votos que
// la página ya tiene; no pide nada al lector. Lógica pura, con prueba.

export type Contendiente = { candidate: string; votes: number };

export type Rivalidad =
  /** Va primero y solo: `ventaja` son los votos que le lleva a `rival`, el segundo.
   * `varios`: el segundo lugar está empatado, y nombrar a uno sería elegirlo al azar. */
  | { tipo: "lider"; ventaja: number; rival: string; varios?: true }
  /** Comparte lugar (con votos): `con` son los otros del empate. */
  | { tipo: "empate"; lugar: number; con: string[] }
  /** Va detrás: con `faltan` votos alcanza a `rival`, que va en `lugar`. */
  | { tipo: "persigue"; faltan: number; rival: string; lugar: number };

/** Ordena por votos sin perder el orden en que llegaron (así rompe los empates el lector). */
function porVotos<T extends Contendiente>(filas: T[]): T[] {
  return filas.map((f, i) => ({ f, i })).sort((a, b) => b.f.votes - a.f.votes || a.i - b.i).map(({ f }) => f);
}

/** El lugar compartido de quien tiene `votos`: cuántos tienen más, más uno (1, 1, 3). */
const lugarDe = (filas: Contendiente[], votos: number) => filas.filter((f) => f.votes > votos).length + 1;

/**
 * Cómo va `candidato` frente a los demás. null cuando no hay nada que contar:
 * no está en la tabla, está solo, o nadie tiene votos todavía.
 */
export function rivalidad(filas: Contendiente[], candidato: string): Rivalidad | null {
  const yo = filas.find((f) => f.candidate === candidato);
  if (!yo || filas.length < 2) return null;
  const orden = porVotos(filas);
  if (orden[0].votes <= 0) return null;

  const iguales = orden.filter((f) => f.votes === yo.votes && f.candidate !== candidato);
  if (iguales.length && yo.votes > 0) {
    return { tipo: "empate", lugar: lugarDe(orden, yo.votes), con: iguales.map((f) => f.candidate) };
  }
  // El de arriba más cercano: el último, en el orden de la tabla, que tiene más votos.
  const arriba = orden.filter((f) => f.votes > yo.votes).at(-1);
  if (!arriba) {
    const segundo = orden.find((f) => f.candidate !== candidato);
    if (!segundo) return null;
    const varios = orden.filter((f) => f.votes === segundo.votes).length > 1;
    return { tipo: "lider", ventaja: yo.votes - segundo.votes, rival: segundo.candidate, ...(varios ? { varios } : {}) };
  }
  return { tipo: "persigue", faltan: arriba.votes - yo.votes, rival: arriba.candidate, lugar: lugarDe(orden, arriba.votes) };
}

export type Carrera =
  /** Dos empatados con votos: un voto decide el lugar. */
  | { tipo: "empate"; lugar: number; a: string; b: string }
  /** `persigue` está a `faltan` votos de alcanzar a `lider`, que va en `lugar`. `cuantos`: los que
   * están empatados ahí, si son más de uno. */
  | { tipo: "cerca"; faltan: number; lider: string; persigue: string; lugar: number; cuantos?: number };

/**
 * La carrera más cerrada de la tabla: los dos vecinos con menos votos de
 * diferencia, donde el de arriba ya tiene votos. Si hay varias igual de
 * cerradas, gana la de más arriba. null si no hay carrera (nadie con votos).
 */
export function carreraMasCerrada(filas: Contendiente[]): Carrera | null {
  const orden = porVotos(filas);
  let mejor: { arriba: Contendiente; abajo: Contendiente; faltan: number } | null = null;
  for (let i = 0; i + 1 < orden.length; i++) {
    const arriba = orden[i];
    const abajo = orden[i + 1];
    if (arriba.votes <= 0) break;
    const faltan = arriba.votes - abajo.votes;
    if (!mejor || faltan < mejor.faltan) mejor = { arriba, abajo, faltan };
  }
  if (!mejor) return null;
  const lugar = lugarDe(orden, mejor.arriba.votes);
  if (mejor.faltan === 0) return { tipo: "empate", lugar, a: mejor.arriba.candidate, b: mejor.abajo.candidate };
  const { votes } = mejor.abajo;
  const cuantos = orden.filter((f) => f.votes === votes).length;
  return {
    tipo: "cerca", faltan: mejor.faltan, lider: mejor.arriba.candidate, persigue: mejor.abajo.candidate, lugar,
    ...(cuantos > 1 ? { cuantos } : {}),
  };
}

/**
 * La carrera que se anuncia arriba de la lista: la más cerrada entre candidatos
 * que ya tienen votos. Con el que persigue en cero no hay carrera que contar:
 * "8 candidates are 1 vote away" era la lista entera esperando su primer voto
 * (decisión del 28 de diciembre de 2026). La cinta sigue usando
 * `carreraMasCerrada`, que sí mira a los que están en cero para invitar a moverlos.
 */
export function carreraConVotos(filas: Contendiente[]): Carrera | null {
  return carreraMasCerrada(filas.filter((f) => f.votes > 0));
}

/** La tabla con los votos de un candidato cambiados (el veredicto del voto llega antes que la tabla nueva). */
export function conVotos<T extends Contendiente>(filas: T[], candidato: string, votos: number | null | undefined): T[] {
  if (votos == null) return filas;
  return filas.map((f) => (f.candidate === candidato ? { ...f, votes: votos } : f));
}

/**
 * La tabla con el voto recién confirmado, o null si contradice al lector. El veredicto dice cómo va
 * el candidato ahora; las demás filas son de cuando se abrió la página. Si otros votaron mientras
 * tanto, juntarlas decía "#1" arriba y "3rd of 5" abajo. Entonces no se dice nada de los demás hasta
 * que llegue la tabla nueva, que se pide al confirmarse. A quien movió su voto se le resta del
 * candidato que dejó, si la tabla todavía no trae el cambio.
 */
export function tablaConfirmada<T extends Contendiente>(
  filas: T[], candidato: string, v: { rank?: number | null; candidate_votes?: number | null; moved_from?: string | null },
): T[] | null {
  const suya = filas.find((f) => f.candidate === candidato);
  const votos = v.candidate_votes;
  if (!suya || votos == null) return filas;
  const deAntes = suya.votes < votos;
  const tabla = conVotos(filas, candidato, votos)
    .map((f) => (deAntes && f.candidate === v.moved_from ? { ...f, votes: Math.max(0, f.votes - 1) } : f));
  return v.rank != null && lugarDe(tabla, votos) !== v.rank ? null : tabla;
}
