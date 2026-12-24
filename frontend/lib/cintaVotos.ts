// Qué costaría en votos un orden de la cinta (docs/CINTA.md, "La cinta en el
// teatro"). PROVISIONAL: es una cuenta del momento, no un voto ni una promesa;
// los demás siguen votando.
//
// Dos reglas del sitio mandan aquí:
//  - No hay votos en contra: nadie baja, solo lo rebasan. Todo se cuenta como
//    votos que otros tendrían que recibir.
//  - Con los mismos votos se comparte el lugar (lib/places.ts): alcanzar a
//    alguien no es pasarlo. Para pasarlo hace falta uno más.
//
// Lógica pura, sin React. Se prueba en cintaVotos.test.ts.
import { mismoOrden } from "./cinta.ts";
import { carreraMasCerrada } from "./rivalidad.ts";

export type ConVotos = { candidate: string; votes: number };
export type Falta = { slug: string; faltan: number };

/**
 * Cuántos votos más necesita cada pieza para que la tabla quede en ese orden,
 * con lo menos posible. Se cuenta de abajo hacia arriba: cada una debe pasar a
 * la que quedaría justo debajo. `filas` llega en el orden de la comunidad.
 */
export function votosQueFaltan(filas: readonly ConVotos[], orden: readonly string[]): Map<string, number> {
  const hoy = new Map(filas.map((f, i) => [f.candidate, { votos: f.votes, lugar: i }]));
  const faltan = new Map<string, number>();
  let abajo: { votos: number; tendria: number; lugar: number } | null = null;
  for (const slug of [...orden].reverse()) {
    const yo = hoy.get(slug);
    if (!yo) continue;
    // Dos empatadas que siguen como van, y a la de abajo no le llega ningún voto: no hay nada que mover.
    const comoVan: boolean = abajo !== null && yo.lugar < abajo.lugar && abajo.tendria === abajo.votos && yo.votos === abajo.votos;
    const tendria: number = !abajo || yo.votos > abajo.tendria || comoVan ? yo.votos : abajo.tendria + 1;
    faltan.set(slug, tendria - yo.votos);
    abajo = { votos: yo.votos, tendria, lugar: yo.lugar };
  }
  return faltan;
}

export type Lectura =
  /** Es el orden de hoy. `cerca`: a quién le falta menos para subir un lugar. */
  | { tipo: "igual"; cerca: { slug: string; pasa: string; faltan: number; lugar: number } | null }
  /** La que se movió sube: con `faltan` votos pasa a `pasa`. `total` cuenta todo el orden. */
  | { tipo: "sube"; slug: string; pasa: string; faltan: number; total: number; apoyar: Falta }
  /** La que se movió baja: solo pasa si las de `otras` la rebasan. */
  | { tipo: "baja"; slug: string; otras: Falta[]; total: number; apoyar: Falta }
  /** Varios cambios a la vez. */
  | { tipo: "varios"; otras: Falta[]; total: number; apoyar: Falta };

/** Lo que dice la cinta con ese orden. `movida`: la última pieza que se movió. */
export function leerOrden(filas: readonly ConVotos[], orden: readonly string[], movida: string | null): Lectura {
  const comunidad = filas.map((f) => f.candidate);
  if (mismoOrden(comunidad, orden)) {
    const c = carreraMasCerrada([...filas]);
    if (!c) return { tipo: "igual", cerca: null };
    const [pasa, slug] = c.tipo === "empate" ? [c.a, c.b] : [c.lider, c.persigue];
    return { tipo: "igual", cerca: { slug, pasa, faltan: (c.tipo === "empate" ? 0 : c.faltan) + 1, lugar: comunidad.indexOf(pasa) } };
  }
  const faltan = votosQueFaltan(filas, orden);
  const otras = orden.filter((s) => faltan.get(s)).map((slug) => ({ slug, faltan: faltan.get(slug)! }));
  const total = otras.reduce((suma, o) => suma + o.faltan, 0);
  // A quién apoyar: la que está más cerca de lograrlo.
  const cercana = otras.reduce((a, b) => (b.faltan < a.faltan ? b : a));
  if (movida) {
    const antes = comunidad.indexOf(movida), ahora = orden.indexOf(movida);
    const suyos = faltan.get(movida) ?? 0;
    if (ahora < antes && suyos > 0 && ahora + 1 < orden.length) {
      return { tipo: "sube", slug: movida, pasa: orden[ahora + 1], faltan: suyos, total, apoyar: { slug: movida, faltan: suyos } };
    }
    if (ahora > antes && !suyos) return { tipo: "baja", slug: movida, otras, total, apoyar: cercana };
  }
  return { tipo: "varios", otras, total, apoyar: cercana };
}

/** Dónde está el voto de la persona. `con`: en quién, null si no lo ha usado. `libre`: lo puede dar o mover ahora. */
export type MiVoto = { con: string | null; libre: boolean };

/**
 * Lo que la persona puede hacer hoy por esa pieza, y cuántos fans más harían
 * falta con un voto cada uno. Si mueve su voto desde otra, a la otra le queda
 * uno menos: la cuenta se rehace con los dos cambios.
 */
export function conMiVoto(filas: readonly ConVotos[], orden: readonly string[], slug: string, mio: MiVoto): {
  hace: "da" | "mueve" | "ya" | "espera"; fans: number;
} {
  const faltan = (f: readonly ConVotos[]) => votosQueFaltan(f, orden).get(slug) ?? 0;
  if (mio.con === slug) return { hace: "ya", fans: faltan(filas) };
  if (!mio.libre) return { hace: "espera", fans: faltan(filas) };
  const despues = filas.map((f) => (f.candidate === slug ? { ...f, votes: f.votes + 1 }
    : f.candidate === mio.con ? { ...f, votes: Math.max(0, f.votes - 1) } : f));
  return { hace: mio.con ? "mueve" : "da", fans: faltan(despues) };
}
