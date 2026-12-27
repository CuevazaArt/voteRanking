// El sonido de cada pieza (docs/MISIONES.md, "El arte"). Palabras de Juan:
// las piezas "incluso pueden estar animados y con sonidos y o musica".
//
// Cada pieza tiene su tonada, de nueve notas. Como el dibujo, empieza
// primitiva y madura: en boceto suena un solo golpe de madera, y cada etapa
// le agrega notas, hasta que en la fiesta suena entera, a dos voces, con
// palmas y sonaja. Cuántas notas suenan sale de la madurez de la pieza en esa
// etapa (lib/misiones/arte/caminos.ts), así que una pieza de nueve etapas gana
// una nota por etapa y una de cuatro las gana de golpe. Todo se sintetiza con
// las voces del sitio (lib/sound.ts): no hay archivos de audio. Lógica pura:
// aquí solo se escriben las notas.
import type { Note } from "../sound.ts";
import { madurezDe } from "./dibujos.ts";

/** Sol mayor de cinco notas, la escala de la fiesta: suena bien en cualquier orden. */
const ESCALA = [196, 220, 246.94, 293.66, 329.63, 392, 440, 493.88, 587.33, 659.25, 783.99, 880, 987.77, 1174.66];
/** Una corchea del 6/8 de la fiesta, en segundos. */
const CORCHEA = 0.13;

/** La tonada de cada pieza: nueve teclas de la escala. */
const TONADAS: Record<string, readonly number[]> = {
  evolve: [5, 7, 8, 7, 8, 10, 8, 10, 12],
  arrive: [3, 5, 5, 7, 8, 8, 10, 12, 13],
  complete: [7, 8, 7, 10, 8, 7, 5, 7, 8],
  open: [5, 5, 8, 5, 8, 10, 12, 10, 13],
  climb: [5, 5, 7, 5, 5, 8, 7, 8, 10],
  repair: [10, 8, 7, 5, 7, 8, 10, 8, 12],
  build: [5, 8, 5, 8, 10, 8, 10, 12, 10],
  sculpt: [8, 8, 7, 8, 10, 7, 8, 10, 12],
  distill: [12, 10, 8, 10, 12, 13, 12, 10, 13],
  help: [5, 7, 5, 7, 8, 7, 8, 10, 8],
  design: [7, 10, 8, 12, 10, 13, 12, 10, 12],
  fill: [3, 3, 5, 5, 7, 7, 8, 8, 10],
  cook: [8, 7, 8, 10, 8, 7, 5, 7, 10],
  read: [7, 5, 7, 10, 7, 8, 12, 10, 13],
};

export const PIEZAS_CON_SONIDO: readonly string[] = Object.keys(TONADAS);

const marimba = (freq: number, at: number, gain: number, length = 0.4): Note => ({ freq, at, length, gain, wave: "sine", voice: "marimba" });

/** Cuántas notas de la tonada suenan con una madurez: de 1 (un golpe) a 9 (entera). */
export const notasConMadurez = (madurez: number): number => Math.round(2 * Math.max(1, Math.min(5, madurez)) - 1);
/** Cuántas notas suenan en una etapa de una pieza. */
export const notasEnEtapa = (pieza: string, etapa: number): number => notasConMadurez(madurezDe(pieza, etapa));

/**
 * Las notas de una pieza en su etapa. La última nota siempre se queda sonando
 * un poco más. Cuando la pieza ya tiene vida cierra una palmada; en la fiesta,
 * las dos últimas van en terceras, con sonaja.
 */
export function notasDePieza(pieza: string, etapa: number): Note[] {
  const tonada = TONADAS[pieza];
  if (!tonada) return [];
  const m = madurezDe(pieza, etapa);
  const cuantas = notasConMadurez(m);
  const notas: Note[] = [];
  for (let i = 0; i < cuantas; i++) {
    const ultima = i === cuantas - 1;
    notas.push(marimba(ESCALA[tonada[i]], i * CORCHEA, m < 2 ? 0.13 : 0.15, ultima ? 0.7 : 0.36));
    // A dos voces: una tercera de la escala por encima, en las dos notas que cierran la fiesta.
    if (m === 5 && i >= cuantas - 2) notas.push(marimba(ESCALA[Math.min(ESCALA.length - 1, tonada[i] + 2)], i * CORCHEA, 0.1, ultima ? 0.7 : 0.36));
  }
  const fin = (cuantas - 1) * CORCHEA;
  if (m >= 2) notas.push(marimba(ESCALA[tonada[0]] / 2, 0, 0.07, 0.3));
  if (m >= 4) notas.push({ freq: 1500, at: fin, length: 0.09, gain: 0.13, wave: "sine", voice: "palma" });
  if (m === 5) {
    notas.push({ freq: 6500, at: fin, length: 0.08, gain: 0.06, wave: "sine", voice: "sonaja" });
    notas.push({ freq: 6500, at: fin + CORCHEA, length: 0.08, gain: 0.04, wave: "sine", voice: "sonaja" });
    notas.push({ freq: 1500, at: fin + 2 * CORCHEA, length: 0.09, gain: 0.11, wave: "sine", voice: "palma" });
  }
  return notas;
}

/** Cuánto dura la tonada de una etapa, en segundos. */
export const duracionDePieza = (pieza: string, etapa: number): number =>
  Math.max(0, ...notasDePieza(pieza, etapa).map((n) => n.at + n.length));
