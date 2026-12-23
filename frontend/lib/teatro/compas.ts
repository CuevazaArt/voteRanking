// Cuándo cae cada pieza en la cinta del teatro, con la marimba tocando a un
// lado (docs/CINTA.md, sección 6). Palabras de Juan, 23 de diciembre de 2026:
// "me imaginava la cinta integrada en la animacion de la marimba, la marimba
// mas pequeña y en una esquina". Cada pieza cae justo cuando suena una nota de
// la melodía. Lógica pura: se prueba en compas.test.ts.

/** Lo que hace falta de la partitura: cuándo empieza, cuánto dura un compás y en qué segundos suena la melodía. */
export type Melodia = { t0: number; compas: number; golpes: readonly { t: number }[] };

/** Compases que la melodía toca antes de que caiga el primero: ahí se miran los dos rivales. */
const DUELO = 1;
/** La melodía dura ocho compases: en ese rato caen todos, sean cinco o quinientos. */
const COMPASES = 8;

/**
 * El segundo en que cae cada una de `n` piezas: las dos primeras son los
 * rivales, con medio compás entre uno y otro; las demás los siguen al mismo
 * paso, o más juntas si son muchas. Cada una se ajusta a la nota más cercana.
 */
export function caidas(n: number, m: Melodia): number[] {
  const medio = m.compas / 2;
  const desde = m.t0 + (DUELO + 1) * m.compas;
  const hasta = m.t0 + COMPASES * m.compas;
  const resto = Math.max(0, n - 2);
  const paso = resto ? Math.min(medio, (hasta - desde) / resto) : 0;
  const quiere = Array.from({ length: Math.max(0, n) }, (_, i) =>
    (i < 2 ? m.t0 + DUELO * m.compas + i * medio : desde + (i - 2) * paso));
  return quiere.map((t) => m.golpes.reduce((mejor, g) => (Math.abs(g.t - t) < Math.abs(mejor - t) ? g.t : mejor), m.golpes[0]?.t ?? t));
}
