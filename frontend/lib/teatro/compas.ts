// Qué pasa con cada compás de la marimba en el teatro (docs/CINTA.md, sección 6).
// Palabras de Juan, 23 de diciembre de 2026: "me imaginava la cinta integrada
// en la animacion de la marimba, la marimba mas pequeña y en una esquina".
// Primero toca con el marcador y luego con la cinta, donde cada pieza cae justo
// cuando suena una nota de la melodía. Lógica pura: se prueba en compas.test.ts.

/** Lo que hace falta de la partitura: cuándo empieza, cuánto dura un compás y en qué segundos suena la melodía. */
export type Melodia = { t0: number; compas: number; golpes: readonly { t: number }[] };

/** Los primeros cuatro compases son del marcador; los otros cuatro, de la cinta. */
const MARCADOR = 4;
const COMPASES = 8;

/** El segundo en que el marcador deja su lugar a la cinta: al empezar la segunda frase. */
export const saleLaCinta = (m: Melodia) => m.t0 + MARCADOR * m.compas;

/**
 * El segundo en que cae cada una de `n` piezas: las dos primeras son los
 * rivales, que se miran compás y medio, con medio compás entre uno y otro; las
 * demás los siguen al mismo paso, o más juntas si son muchas: sean cinco o
 * quinientas, caen antes de que acabe la melodía. Cada una se ajusta a la nota
 * más cercana.
 */
export function caidas(n: number, m: Melodia): number[] {
  const medio = m.compas / 2;
  const primera = saleLaCinta(m) + 3 * medio;
  const desde = primera + 2 * medio;
  const hasta = m.t0 + COMPASES * m.compas;
  const resto = Math.max(0, n - 2);
  const paso = resto ? Math.min(medio, (hasta - desde) / resto) : 0;
  const quiere = Array.from({ length: Math.max(0, n) }, (_, i) => (i < 2 ? primera + i * medio : desde + (i - 2) * paso));
  return quiere.map((t) => m.golpes.reduce((mejor, g) => (Math.abs(g.t - t) < Math.abs(mejor - t) ? g.t : mejor), m.golpes[0]?.t ?? t));
}
