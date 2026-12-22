// ARTE PROVISIONAL de las misiones (docs/MISIONES.md). El definitivo lo hace
// otro trabajo (punto 8 de la revisión de la alpha) y entra AQUÍ: basta con
// cambiar las capas de `PIEZAS`, o hacer que `trazosDePieza` devuelva otra
// cosa. Nadie más en el código sabe cómo se dibuja una pieza: la página, la
// estantería y las tarjetas para compartir la piden todas a `trazosDePieza`.
//
// Cinco etapas, iguales para todas: boceto, papel, color, vida y fiesta. Cada
// capa dice desde qué etapa sale (`desde`) y, si algo la reemplaza, hasta cuál
// (`hasta`). Una pieza no se dibuja cinco veces: cada etapa agrega.
//
// Formas propias, en una caja de 64 × 64. Sin React ni navegador, porque
// también las dibuja el servidor en las imágenes.
import { VERBENA } from "../verbena.ts";

export type Movimiento = "mecer" | "flotar" | "latir";
/** Un trazo del dibujo. `anima` solo cuenta desde la etapa 4. */
export type Trazo = { d: string; fill?: string; stroke?: string; width?: number; dash?: string; anima?: Movimiento };
type Capa = {
  d: string;
  /** El color del relleno; sin él, la capa es una línea. */
  fill?: string;
  /** Color de la línea cuando no es un relleno. */
  linea?: string;
  width?: number;
  desde?: number;
  hasta?: number;
  anima?: Movimiento;
};

export const ETAPAS = 5;
const TINTA = VERBENA.noche;
const { papel: PAPEL, cempasuchil: ORO, rosa: ROSA, turquesa: TURQUESA, jacaranda: LILA, lima: LIMA } = VERBENA;
const TIERRA = "#c9803f";
const PIEDRA = "#9a8fc2";

const r1 = (n: number) => Math.round(n * 10) / 10;
const circulo = (x: number, y: number, r: number) =>
  `M${r1(x - r)} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const caja = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}Z`;
/** Una estrella o melena: `n` puntas entre dos radios. */
const puntas = (x: number, y: number, n: number, fuera: number, dentro: number) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (Math.PI * i) / n - Math.PI / 2;
    const r = i % 2 ? dentro : fuera;
    return `${i ? "L" : "M"}${r1(x + r * Math.cos(a))} ${r1(y + r * Math.sin(a))}`;
  }).join("") + "Z";

/** Lo que lleva cualquier pieza terminada: destellos alrededor. */
const DESTELLOS: Capa[] = [
  { d: puntas(8, 12, 4, 6, 1.8), fill: ORO, desde: 5, anima: "latir" },
  { d: puntas(57, 20, 4, 5, 1.5), fill: ROSA, desde: 5, anima: "latir" },
  { d: puntas(54, 6, 4, 3.5, 1.2), fill: LIMA, desde: 5, anima: "latir" },
  { d: puntas(6, 46, 4, 3.5, 1.2), fill: TURQUESA, desde: 5, anima: "latir" },
];

const PIEZAS: Record<string, Capa[]> = {
  // De gatito a león.
  evolve: [
    { d: puntas(32, 35, 14, 27, 20), fill: "#e0662a", desde: 4, anima: "latir" },
    { d: "M18 31L17 13L31 22ZM46 31L47 13L33 22Z", fill: ORO },
    { d: "M20 25L20 18L26 22ZM44 25L44 18L38 22Z", fill: ROSA, desde: 3 },
    { d: circulo(32, 37, 16), fill: ORO },
    { d: circulo(26, 35, 2.3) + circulo(38, 35, 2.3), fill: TINTA, desde: 2 },
    { d: "M29 41H35L32 44.5Z", fill: ROSA, desde: 2 },
    { d: "M32 44.5Q28 49 25 45.5M32 44.5Q36 49 39 45.5", linea: TINTA, desde: 2 },
    { d: "M19 40L9 38M19 43L10 45M45 40L55 38M45 43L54 45", linea: PAPEL, width: 1.4, desde: 3 },
    { d: "M22 14L24 4L29 10L32 2L35 10L40 4L42 14Z", fill: LILA, desde: 5 },
  ],
  // La montaña: subir y plantar la bandera.
  arrive: [
    { d: circulo(50, 15, 7), fill: ORO, desde: 3 },
    { d: "M34 56L49 27L62 56Z", fill: LILA, desde: 2 },
    { d: "M4 56L28 14L52 56Z", fill: PIEDRA },
    { d: "M28 14L20 28L25 26L28 30L32 26L36 28Z", fill: PAPEL, desde: 3 },
    { d: "M12 56L20 48L18 42L27 37L25 31", linea: TINTA, width: 1.6, desde: 2 },
    { d: "M28 14V2", linea: PAPEL, width: 2, desde: 4 },
    { d: "M28 2L41 5L28 9Z", fill: ROSA, desde: 4, anima: "mecer" },
  ],
  // El pergamino: sus símbolos aparecen de tres en tres.
  complete: [
    { d: "M15 10H49V52H15Z", fill: "#f3dcae" },
    { d: "M11 6H53Q57 10 53 14H11Q7 10 11 6Z", fill: TIERRA },
    { d: "M11 49H53Q57 53 53 57H11Q7 53 11 49Z", fill: TIERRA },
    { d: "M20 25L24 18L28 25Z", fill: ROSA, desde: 2 },
    { d: circulo(33, 21.5, 3.5), fill: TURQUESA, desde: 2 },
    { d: caja(39, 18, 7, 7), fill: LILA, desde: 2 },
    { d: circulo(24, 32, 3.5) + caja(30, 28.5, 6.5, 6.5), fill: ORO, desde: 3 },
    { d: "M39 36L43 28L47 36Z", fill: "#3f9a56", desde: 3 },
    { d: puntas(24, 42, 5, 4.6, 2) + puntas(33, 42, 5, 4.6, 2) + puntas(43, 42, 5, 4.6, 2), fill: ROSA, desde: 4, anima: "latir" },
  ],
  // La bóveda: se abre con las piezas de su rueda, no con llaves.
  open: [
    { d: "M7 8H57V56H7Z", fill: PIEDRA },
    { d: circulo(32, 32, 19), fill: LILA },
    { d: circulo(12, 13, 1.8) + circulo(52, 13, 1.8) + circulo(12, 51, 1.8) + circulo(52, 51, 1.8), fill: TINTA, desde: 2 },
    { d: circulo(32, 18, 3) + circulo(44, 25, 3) + circulo(44, 39, 3) + circulo(32, 46, 3) + circulo(20, 39, 3) + circulo(20, 25, 3), fill: TURQUESA, desde: 3 },
    { d: "M32 22V42M22 32H42", linea: TINTA, width: 3, desde: 2, hasta: 4 },
    { d: circulo(32, 32, 5), fill: ORO, desde: 2, hasta: 4, anima: "latir" },
    { d: circulo(32, 32, 13), fill: TINTA, desde: 5 },
    { d: "M24 29L28 24H36L40 29L32 41Z", fill: TURQUESA, desde: 5, anima: "latir" },
  ],
  // El camino que después lleva tren.
  climb: [
    { d: "M8 57C46 57 52 45 34 40C14 35 14 26 34 23C48 21 48 12 38 7", linea: TIERRA, width: 7 },
    { d: "M8 57C46 57 52 45 34 40C14 35 14 26 34 23C48 21 48 12 38 7", linea: PAPEL, width: 1.6, desde: 3 },
    { d: "M20 52V61M30 51L32 60M41 48L46 55M31 36L27 43M20 29L13 32M28 21L30 28M42 17L48 21", linea: TINTA, width: 2, desde: 3 },
    { d: "M36 1V12M36 1L47 4L36 7", linea: ROSA, width: 2.4, desde: 2 },
    { d: "M22 28H42V39H22Z", fill: ROSA, desde: 4, anima: "flotar" },
    { d: "M25 20H31V28H25ZM36 23H41V28H36Z", fill: ORO, desde: 4, anima: "flotar" },
    { d: circulo(27, 40, 3) + circulo(37, 40, 3), fill: TINTA, desde: 4, anima: "flotar" },
  ],
  // La placa rota, que se une con oro.
  repair: [
    { d: "M16 7L55 13L48 57L9 51Z", fill: TURQUESA },
    { d: "M34 10L29 21L36 29L28 38L33 47L29 54M36 29L47 32M28 38L15 36", linea: TINTA, width: 2, hasta: 2 },
    { d: "M34 10L29 21L36 29L28 38L33 47L29 54M36 29L47 32M28 38L15 36", linea: ORO, width: 3, desde: 3 },
    { d: circulo(18, 13, 1.8) + circulo(49, 18, 1.8) + circulo(15, 46, 1.8) + circulo(44, 51, 1.8), fill: TINTA, desde: 2 },
    { d: puntas(43, 23, 4, 6, 1.8), fill: PAPEL, desde: 4, anima: "latir" },
  ],
  // El puente entre las dimensiones de un tema.
  build: [
    { d: "M2 52Q12 48 22 52T42 52T62 52V61H2Z", fill: TURQUESA, desde: 3 },
    { d: "M2 32H62V38H2Z", fill: TIERRA },
    { d: "M5 38H12V54H5ZM28 38H35V54H28ZM52 38H59V54H52Z", fill: PIEDRA, desde: 2 },
    { d: "M12 47Q20 34 28 47M35 47Q43 34 52 47", linea: PAPEL, width: 1.8, desde: 2 },
    { d: "M15 32V9M47 32V9", linea: LILA, width: 4, desde: 3 },
    { d: "M2 32L15 11L31 31L47 11L62 32", linea: PAPEL, width: 1.6, desde: 3 },
    { d: "M15 9V1L25 4L15 8ZM47 9V1L57 4L47 8Z", fill: ROSA, desde: 4, anima: "mecer" },
  ],
  // El bloque por esculpir: llega con el Ribbon.
  sculpt: [
    { d: "M12 20L24 12H50V44L38 54H12Z", fill: PIEDRA },
    { d: "M12 20H38V54M38 20L50 12", linea: TINTA, width: 1.6 },
    { d: "M44 58L54 44L58 47L49 61Z", fill: ORO, desde: 2 },
    { d: circulo(25, 32, 7), fill: PAPEL, desde: 3 },
    { d: "M16 53Q25 38 34 53Z", fill: PAPEL, desde: 4 },
  ],
  // El alambique, de perfume y esencias.
  distill: [
    { d: "M14 30V18H24V30L31 49Q32 55 26 55H12Q6 55 7 49Z", fill: PAPEL },
    { d: "M10.5 40H27.5L31 49Q32 55 26 55H12Q6 55 7 49Z", fill: ROSA, desde: 2 },
    { d: "M19 18Q19 7 33 9Q43 10 41 17Q39 22 45 23Q50 25 47 31", linea: LILA, width: 3 },
    { d: "M40 40H54V56H40ZM43 35H51V40H43Z", fill: TURQUESA, desde: 2 },
    { d: "M47 41Q42 47 47 51Q52 47 47 41Z", fill: PAPEL, desde: 3 },
    { d: circulo(14, 48, 2) + circulo(21, 45, 1.6) + circulo(24, 50, 2), fill: PAPEL, desde: 4, anima: "flotar" },
    { d: circulo(33, 40, 3.5) + circulo(37, 45, 3.5) + circulo(32, 46, 3.5), fill: ORO, desde: 4, anima: "latir" },
  ],
  // El carro que se sube entre varios.
  help: [
    { d: "M3 57H61V26Z", fill: PIEDRA },
    { d: "M27 31L46 20L51 29L32 40Z", fill: ORO },
    { d: circulo(35, 40, 4) + circulo(50, 32, 4), fill: TINTA, desde: 2 },
    { d: circulo(19, 28, 4.5), fill: ROSA, desde: 2 },
    { d: "M18 33L14 48M17 38L28 36", linea: ROSA, width: 3.4, desde: 2 },
    { d: circulo(9, 34, 4), fill: TURQUESA, desde: 3 },
    { d: "M8 38L6 52M8 42L15 41", linea: TURQUESA, width: 3.2, desde: 3 },
    { d: "M34 24Q31 18 36 17Q39 16 40 19Q42 15 45 17Q48 20 42 24L38 27Z", fill: ROSA, desde: 4, anima: "latir" },
  ],
  // La mesa de dibujo.
  design: [
    { d: "M9 43L4 60M55 43L60 60", linea: TIERRA, width: 3.4 },
    { d: "M6 14H58V46H6Z", fill: TIERRA },
    { d: "M12 18H46V42H12Z", fill: PAPEL, desde: 2 },
    { d: "M50 18H54V42H50Z", fill: ORO, desde: 2 },
    { d: "M17 37L24 25L31 37Z", linea: TINTA, width: 1.8, desde: 3 },
    { d: "M36 22L33 37M36 22L41 36", linea: ROSA, width: 2.2, desde: 3 },
    { d: puntas(29, 30, 5, 10, 4.4), fill: TURQUESA, desde: 4, anima: "latir" },
  ],
  // El barril que se llena semana a semana.
  fill: [
    { d: "M17 8H47Q57 32 47 56H17Q7 32 17 8Z", fill: TIERRA },
    { d: "M25 9Q21 32 25 55M39 9Q43 32 39 55", linea: TINTA, width: 1.4, desde: 2 },
    { d: "M14 17H50M14 47H50", linea: PIEDRA, width: 3.4, desde: 2 },
    { d: "M22 23H42V42H22Z", fill: TINTA, desde: 2 },
    { d: "M22 36H42V42H22Z", fill: TURQUESA, desde: 2, hasta: 2 },
    { d: "M22 31H42V42H22Z", fill: TURQUESA, desde: 3, hasta: 3 },
    { d: "M22 26Q27 23 32 26T42 26V42H22Z", fill: TURQUESA, desde: 4 },
    { d: circulo(27, 36, 1.8) + circulo(34, 32, 1.5) + circulo(37, 38, 1.8), fill: PAPEL, desde: 4, anima: "flotar" },
    { d: "M50 48H58V52H50ZM54 44V48", linea: ORO, width: 2.6, desde: 3 },
  ],
  // La estufa de las fiestas.
  cook: [
    { d: "M9 36H55V58H9Z", fill: PIEDRA },
    { d: "M15 42H36V54H15Z", fill: TINTA, desde: 2 },
    { d: circulo(45, 44, 2.6) + circulo(45, 52, 2.6), fill: ORO, desde: 2 },
    { d: "M17 20H45V36H17Z", fill: ROSA },
    { d: "M12 24H17M45 24H50", linea: TINTA, width: 2.6, desde: 2 },
    { d: "M20 50Q23 44 25.5 49Q28 44 31 50Z", fill: "#ff8a3c", desde: 3 },
    { d: circulo(24, 17, 4) + circulo(38, 17, 4), fill: LIMA, desde: 3 },
    { d: "M27 19L31 8L35 19Z", fill: ORO, desde: 3 },
    { d: "M22 10Q19 6 22 2M41 10Q38 6 41 2", linea: PAPEL, width: 2, desde: 4, anima: "flotar" },
  ],
};

export const PIEZAS_DIBUJADAS: readonly string[] = Object.keys(PIEZAS);

/**
 * Los trazos de una pieza en una etapa, de atrás hacia adelante.
 *   1 boceto: solo el contorno, a lápiz.   2 papel: recortes sin color.
 *   3 color.   4 vida: se mueve.   5 fiesta: destellos.
 * Con etapa 0 devuelve el boceto: la página lo pinta tenue.
 */
export function trazosDePieza(pieza: string, etapa: number): Trazo[] {
  const n = Math.max(1, Math.min(ETAPAS, Math.trunc(etapa) || 1));
  const capas = [...(PIEZAS[pieza] ?? []), ...DESTELLOS].filter((c) => (c.desde ?? 1) <= n && n <= (c.hasta ?? ETAPAS));
  return capas.map((c, i): Trazo => {
    if (n === 1) return { d: c.d, stroke: PAPEL, width: 1.6, dash: "3 2.4" };
    const anima = n >= 4 ? c.anima : undefined;
    if (!c.fill) return { d: c.d, stroke: n === 2 ? (c.linea === TINTA ? TINTA : VERBENA.tenue) : c.linea, width: c.width ?? 1.8, anima };
    // El papel va en dos tonos, para que un recorte se distinga del de atrás.
    const papel = c.fill === TINTA ? TINTA : i % 2 ? VERBENA.tenue : PAPEL;
    return { d: c.d, fill: n === 2 ? papel : c.fill, stroke: TINTA, width: 1.4, anima };
  });
}

/** La pieza como SVG suelto, para las imágenes. */
export function piezaSvg(pieza: string, etapa: number, lado = 64, opacidad = 1): string {
  const cuerpo = trazosDePieza(pieza, etapa).map((t) =>
    `<path d="${t.d}" fill="${t.fill ?? "none"}"${t.stroke
      ? ` stroke="${t.stroke}" stroke-width="${t.width}" stroke-linecap="round" stroke-linejoin="round"${t.dash ? ` stroke-dasharray="${t.dash}"` : ""}` : ""}/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 64 64" opacity="${opacidad}">${cuerpo}</svg>`;
}
