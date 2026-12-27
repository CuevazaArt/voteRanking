// El arte de las misiones (docs/MISIONES.md, "El arte"; punto 8 de la revisión
// de la alpha). Palabras de Juan: "los diferentes assets empiesan siendo muy
// primitivos y al ir votando se van llenando de detalles y avanzando en
// complegidad y madurez, incluso pueden estar animados y con sonidos".
//
// Cinco aspectos, por los que una pieza madura:
//   1 Boceto  unas cuantas formas a lápiz, con sus líneas de guía.
//   2 Papel   recortes de papel sin color, con su sombra.
//   3 Color   el dibujo entero, entintado.
//   4 Vida    más detalle, y se mueve.
//   5 Fiesta  la pieza madura, con destellos; es cuando suena completa
//             (lib/misiones/sonidos.ts).
//
// Pero cada pieza tiene su propio número de etapas, de 4 a 9, y su propio
// camino por esos aspectos (lib/misiones/arte/caminos.ts): Juan pidió, el 22
// de diciembre de 2026, que la evolución sea secreta e irregular. Una etapa
// intermedia (madurez 2.5) se dibuja como el aspecto de abajo y ya trae la
// mitad de lo que agrega el de arriba.
//
// Cada pieza es una lista de capas (lib/misiones/arte/): cada capa dice desde
// qué etapa sale y hasta cuál. Nadie más en el código sabe cómo se dibuja una
// pieza: la página, la estantería, el momento después de votar y las tarjetas
// para compartir se la piden todas a `trazosDePieza`. Para cambiar el arte
// basta con cambiar las capas.
//
// Formas propias, en una caja de 64 × 64. Sin React ni navegador, porque
// también las dibuja el servidor en las imágenes.
import { luminancia } from "../verbena.ts";
import { CAMINOS } from "./arte/caminos.ts";
import { COMUNIDAD } from "./arte/comunidad.ts";
import { EXPLORAR } from "./arte/explorar.ts";
import { circulo, destello, LIMA, ORO, PAPEL, ROSA, TINTA, TURQUESA, type Capa, type Movimiento } from "./arte/formas.ts";
import { LEDGER } from "./arte/ledger.ts";
import { RAIZ } from "./arte/raiz.ts";
import { RESPALDAR } from "./arte/respaldar.ts";
import { VOLVER } from "./arte/volver.ts";

export type { Movimiento } from "./arte/formas.ts";
/** Un trazo del dibujo, listo para pintarse. `anima` solo llega cuando la pieza ya tiene vida. */
export type Trazo = {
  d: string; fill?: string; stroke?: string; width?: number; dash?: string; opacity?: number;
  /** Cuánto se corre, en la caja de 64: la sombra del papel y el segundo trazo del lápiz. */
  dx?: number; dy?: number;
  anima?: Movimiento; retraso?: number;
};

/** Los aspectos por los que madura una pieza: lápiz, papel, color, vida y fiesta. */
export const ASPECTOS = 5;

const PIEZAS: Record<string, Capa[]> = { ...RAIZ, ...EXPLORAR, ...RESPALDAR, ...COMUNIDAD, ...VOLVER, ...LEDGER };
export const PIEZAS_DIBUJADAS: readonly string[] = Object.keys(PIEZAS);

/** Lo que lleva cualquier pieza terminada: destellos alrededor. */
const DESTELLOS: Capa[] = [
  { d: destello(7, 11, 5.5), fill: ORO, desde: 5, anima: "brillar", luz: true },
  { d: destello(58, 21, 4.5), fill: ROSA, desde: 5, anima: "brillar", retraso: 2, luz: true },
  { d: destello(55, 5.5, 3.2), fill: LIMA, desde: 5, anima: "brillar", retraso: 4, luz: true },
  { d: destello(5.5, 47, 3.2), fill: TURQUESA, desde: 5, anima: "brillar", retraso: 3, luz: true },
];

const CINCO: readonly number[] = [1, 2, 3, 4, 5];
const caminoDe = (pieza: string): readonly number[] => CAMINOS[pieza] ?? CINCO;
/** Cuántas etapas tiene una pieza. Es dato del código: la página no lo enseña. */
export const etapasDe = (pieza: string): number => caminoDe(pieza).length;
/** ¿Es la última etapa de la pieza? */
export const esLaUltima = (pieza: string, etapa: number): boolean => etapa >= etapasDe(pieza);
/** La madurez de una pieza en una etapa: de 1 (lápiz) a 5 (fiesta), a veces con medio. Con etapa 0, el boceto. */
export function madurezDe(pieza: string, etapa: number): number {
  const camino = caminoDe(pieza);
  const n = Math.max(1, Math.min(camino.length, Math.trunc(etapa) || 1));
  return camino[n - 1];
}
/** El aspecto con que se pinta: 1 lápiz, 2 papel, 3 color, 4 vida, 5 fiesta. */
export const aspectoDe = (pieza: string, etapa: number): number => Math.floor(madurezDe(pieza, etapa));

const todas = (pieza: string): Capa[] => [...(PIEZAS[pieza] ?? []), ...DESTELLOS];
/** Las capas de una madurez. Con medio: las del entero de abajo y la primera mitad de las que estrena el de arriba. */
function capasDe(pieza: string, madurez: number): Capa[] {
  const base = Math.floor(madurez), parte = madurez - base;
  const capas = todas(pieza);
  const estrena = capas.filter((c) => (c.desde ?? 1) === base + 1);
  const asoman = new Set(estrena.slice(0, Math.ceil(estrena.length * parte)));
  return capas.filter((c) => ((c.desde ?? 1) <= base && base <= (c.hasta ?? ASPECTOS)) || asoman.has(c));
}

/** Cuántas capas lleva una pieza en una etapa: la medida de su detalle. */
export const detalleDePieza = (pieza: string, etapa: number): number => capasDe(pieza, madurezDe(pieza, etapa)).length;

// ---- 1. Boceto: lápiz sobre el fondo, con las guías de quien empieza a dibujar ----
const GRAFITO = "#e4dcf7";
const GUIAS: Trazo[] = [
  { d: circulo(32, 33, 27), stroke: GRAFITO, width: 0.7, dash: "1.2 3.2", opacity: 0.32 },
  { d: "M32 4V62M4 33H60", stroke: GRAFITO, width: 0.7, dash: "1.2 3.2", opacity: 0.24 },
];
const aLapiz = (c: Capa): Trazo[] => [
  // El lápiz pasa dos veces y no cae en el mismo sitio.
  { d: c.d, stroke: GRAFITO, width: 0.8, opacity: 0.38, dx: 0.9, dy: -0.7 },
  { d: c.d, stroke: GRAFITO, width: 1.5 },
];

// ---- 2. Papel: recortes sin color, uno encima de otro ----
const SOMBRA = "#07041a";
const PAPEL_TINTA = "#2c2352";
/** Papeles de recorte: blanco, dos de estraza (para lo cálido) y dos grises (para lo frío). */
const BLANCO = "#fff4e4", ESTRAZA = "#e8cfa6", ESTRAZA_OSCURA = "#b98d5e", GRIS = "#c9bfe6", GRIS_OSCURO = "#7d70a8";
/** El papel que le toca a un color: no lleva su color, solo si es cálido o frío y qué tan oscuro. */
export function papelDe(color: string): string {
  if (color === TINTA) return PAPEL_TINTA;
  const n = Number.parseInt(color.slice(1), 16);
  const calido = ((n >> 16) & 255) > (n & 255) + 30;
  const l = luminancia(color);
  if (l > 0.72) return BLANCO;
  if (calido) return l > 0.34 ? ESTRAZA : ESTRAZA_OSCURA;
  return l > 0.34 ? GRIS : GRIS_OSCURO;
}
function dePapel(c: Capa): Trazo[] {
  if (c.fill) {
    return [
      { d: c.d, fill: SOMBRA, opacity: 0.45, dx: 0.9, dy: 1.3 },
      { d: c.d, fill: c.luz ? BLANCO : papelDe(c.fill), opacity: c.opacidad },
    ];
  }
  const ancho = c.width ?? 1.8;
  // Una línea gruesa también es un recorte, con su sombra; una delgada, una marca de lápiz.
  if (ancho >= 2.4) {
    return [
      { d: c.d, stroke: SOMBRA, width: ancho, opacity: 0.45, dx: 0.9, dy: 1.3 },
      { d: c.d, stroke: papelDe(c.linea ?? TINTA), width: ancho, opacity: c.opacidad },
    ];
  }
  return [{ d: c.d, stroke: c.linea === PAPEL ? BLANCO : "#4b3d7c", width: ancho, opacity: c.opacidad }];
}

// ---- 3 a 5. Color, entintado; desde la 4, con movimiento ----
const deColor = (c: Capa, vivo: boolean): Trazo => {
  const mueve = vivo && c.anima ? { anima: c.anima, retraso: c.retraso } : {};
  if (!c.fill) return { d: c.d, stroke: c.linea ?? TINTA, width: c.width ?? 1.8, opacity: c.opacidad, ...mueve };
  return { d: c.d, fill: c.fill, ...(c.luz ? {} : { stroke: TINTA, width: c.width ?? 1.3 }), opacity: c.opacidad, ...mueve };
};

/**
 * Los trazos de una pieza en una etapa, de atrás hacia adelante. Con etapa 0
 * devuelve el boceto: la página lo pinta tenue, como lo que todavía no empieza.
 */
export function trazosDePieza(pieza: string, etapa: number): Trazo[] {
  const madurez = madurezDe(pieza, etapa);
  const aspecto = Math.floor(madurez);
  const capas = capasDe(pieza, madurez);
  if (aspecto === 1) return [...GUIAS, ...capas.flatMap(aLapiz)];
  if (aspecto === 2) return capas.flatMap(dePapel);
  return capas.map((c) => deColor(c, aspecto >= 4));
}

const atributos = (t: Trazo): string => [
  `d="${t.d}"`, `fill="${t.fill ?? "none"}"`,
  t.stroke ? `stroke="${t.stroke}" stroke-width="${t.width}" stroke-linecap="round" stroke-linejoin="round"` : "",
  t.dash ? `stroke-dasharray="${t.dash}"` : "",
  t.opacity != null ? `opacity="${t.opacity}"` : "",
  t.dx != null || t.dy != null ? `transform="translate(${t.dx ?? 0} ${t.dy ?? 0})"` : "",
].filter(Boolean).join(" ");

/** La pieza como SVG suelto, para las imágenes. */
export function piezaSvg(pieza: string, etapa: number, lado = 64, opacidad = 1): string {
  const cuerpo = trazosDePieza(pieza, etapa).map((t) => `<path ${atributos(t)}/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 64 64" opacity="${opacidad}">${cuerpo}</svg>`;
}
