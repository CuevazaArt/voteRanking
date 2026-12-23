// La rama de la comunidad: destilar (el perfume), ayudar (el carro) y diseñar
// (la mesa de dibujo).
import {
  ACERO, AGUA, banderin, caja, circulo, corazon, destello, gota, LILA, LIMA, MADERA, MORADO, NARANJA, ORO, ORO_CLARO, PAPEL,
  PIEDRA, PIEDRA_CLARA, poli, puntas, redonda, ROSA, ROSA_CLARO, TIERRA, TINTA, TURQUESA, VERDE, type Capa,
} from "./formas.ts";

// ---- El carro que se sube entre varios ----
/** La rampa sube de (3, 57) a (47, 30). */
const E: [number, number] = [0.853, -0.522];
const N: [number, number] = [-0.522, -0.853];
/** Un punto sobre la rampa: `t` a lo largo de la subida, `u` adelante y `v` arriba del piso. */
const en = (t: number, u: number, v: number): [number, number] =>
  [3 + 44 * t + u * E[0] + v * N[0], 57 - 27 * t + u * E[1] + v * N[1]];
const r1 = (n: number) => Math.round(n * 10) / 10;

function carro(t: number, desde: number, hasta: number, conCarga: boolean): Capa[] {
  const c = { desde, hasta };
  const rueda = (u: number) => circulo(r1(en(t, u, 2.1)[0]), r1(en(t, u, 2.1)[1]), 2.3);
  return [
    ...(conCarga ? [
      { d: poli(en(t, -4, 9.6), en(t, 0.4, 9.6), en(t, 0.4, 14), en(t, -4, 14)), fill: TURQUESA, width: 1, ...c },
      { d: poli(en(t, 1, 9.6), en(t, 4.6, 9.6), en(t, 4.6, 12.6), en(t, 1, 12.6)), fill: ROSA, width: 1, ...c },
    ] : []),
    { d: poli(en(t, -6.4, 3.4), en(t, 6.4, 3.4), en(t, 6.4, 9.6), en(t, -6.4, 9.6)), fill: ORO, ...c },
    { d: rueda(-3.8) + rueda(3.8), fill: TINTA, luz: true, ...c },
  ];
}
/** Quien empuja, `u` detrás del carro. */
function empuja(t: number, u: number, color: string, desde: number, hasta: number): Capa[] {
  const [hx, hy] = en(t, u, 10.4);
  const p = (a: [number, number], b: [number, number]) => `M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}`;
  return [
    { d: p(en(t, u - 0.4, 8.2), en(t, u - 2.6, 3.2)) + p(en(t, u - 2.6, 3.2), en(t, u - 4.6, 0.4)) + p(en(t, u - 2.6, 3.2), en(t, u - 0.6, 0.4)) + p(en(t, u - 0.8, 6.8), en(t, u + 3.4, 7)), linea: color, width: 1.9, desde, hasta },
    { d: circulo(r1(hx), r1(hy), 2.3), fill: color, desde, hasta, width: 1 },
  ];
}
/** Quien ya llegó y celebra, de pie en la subida. */
function celebra(x: number, y: number, color: string, retraso: number): Capa[] {
  return [
    { d: `M${x} ${y + 2.4}V${y + 8}M${x} ${y + 8}L${x - 2.2} ${y + 11.4}M${x} ${y + 8}L${x + 2.2} ${y + 11.4}M${x} ${y + 4.2}L${x - 3.2} ${y + 0.4}M${x} ${y + 4.2}L${x + 3.2} ${y + 0.4}`, linea: color, width: 1.9, desde: 5, anima: "flotar", retraso },
    { d: circulo(x, y, 2.3), fill: color, desde: 5, width: 1, anima: "flotar", retraso },
  ];
}

const MATRAZ = "M14.5 17H21.5V28A11.5 11.5 0 1 1 14.5 28Z";
const SERPENTIN = "M18 17V13Q18 7.5 25 7.5H34Q40.5 7.5 40.5 13.5Q46 15.5 40.5 18Q35 20.5 40.5 23Q46 25.5 40.5 28V31";
const TABLERO = poli([8, 22], [52, 14], [56, 40], [12, 48]);

export const COMUNIDAD: Record<string, Capa[]> = {
  // El alambique, de perfume y esencias: termina en un frasco de perfume.
  distill: [
    { d: caja(12.5, 60, 11, 2.6), fill: ACERO, desde: 3 },
    { d: "M18 51.6Q23 56.2 20.6 59.6Q18 62 15.4 59.6Q13 56.2 18 51.6Z", fill: NARANJA, desde: 4, anima: "latir", width: 1 },
    { d: "M18 55Q20 57.4 19 59.2Q18 60.2 17 59.2Q16 57.4 18 55Z", fill: ORO_CLARO, desde: 4, luz: true, anima: "latir" },
    { d: SERPENTIN, linea: LILA, width: 2.6, desde: 2 },
    { d: MATRAZ, fill: PAPEL },
    { d: "M7.2 43H28.8A11.5 11.5 0 0 1 7.2 43Z", fill: ROSA, desde: 3, width: 1 },
    { d: "M10.5 33Q12 28.6 15.5 27.6", linea: PAPEL, width: 1.4, desde: 4, opacidad: 0.9 },
    { d: circulo(14, 46.6, 1.5) + circulo(22.6, 45.4, 1.1), fill: PAPEL, desde: 4, luz: true, anima: "flotar" },
    { d: circulo(18.4, 48, 1.2), fill: PAPEL, desde: 4, luz: true, anima: "flotar", retraso: 2 },
    // El frasco que recibe: sencillo hasta la etapa 4.
    { d: caja(38, 35.6, 5, 5), fill: PIEDRA_CLARA, desde: 2, hasta: 4 },
    { d: redonda(34.6, 40, 11.8, 17.4, 2.6), fill: PAPEL, desde: 2, hasta: 4 },
    { d: caja(35.8, 50.4, 9.4, 5.8), fill: TURQUESA, desde: 3, hasta: 4, width: 0.9 },
    { d: gota(40.5, 33.4, 1.2), fill: ROSA, desde: 4, hasta: 4, luz: true, anima: "caer" },
    // Lo que se destila: flores.
    { d: "M54 44V58M54 51Q50.6 50 50 46.6M54 54Q57.4 53 58 49.6", linea: VERDE, width: 1.5, desde: 3, hasta: 4 },
    { d: puntas(54, 41, 5, 4.6, 2.3), fill: ROSA_CLARO, desde: 3, hasta: 4, width: 1 },
    { d: circulo(54, 41, 1.4), fill: ORO, desde: 3, hasta: 4, luz: true },
    { d: puntas(52.6, 27, 5, 3.6, 1.8), fill: LILA, desde: 4, width: 1, anima: "flotar", retraso: 3 },
    { d: puntas(55, 50, 5, 3.4, 1.7), fill: ROSA_CLARO, desde: 5, width: 1, anima: "flotar", retraso: 1 },
    { d: puntas(29, 34.6, 5, 2.8, 1.4), fill: ORO_CLARO, desde: 5, width: 1, anima: "flotar", retraso: 5 },
    // 5: el perfume.
    { d: poli([32.6, 43], [37.4, 39], [45.6, 39], [50.4, 43], [50.4, 54.4], [46.4, 58.4], [36.6, 58.4], [32.6, 54.4]), fill: ROSA, desde: 5 },
    { d: "M35.4 44.6L38.4 42H44.6L47.6 44.6", linea: ROSA_CLARO, width: 1.3, desde: 5 },
    { d: puntas(41.5, 50, 5, 3.6, 1.6), fill: ORO_CLARO, desde: 5, luz: true, anima: "latir" },
    { d: caja(38.6, 33.6, 5.8, 5.4), fill: ORO, desde: 5 },
    { d: "M44.4 36Q51 32.6 55.4 35.4", linea: TINTA, width: 1.2, desde: 5 },
    { d: circulo(57.6, 37, 3.2), fill: LILA, desde: 5, width: 1.1 },
    { d: destello(47, 27.6, 3), fill: PAPEL, desde: 5, luz: true, anima: "humo" },
    { d: destello(41, 25, 2.2), fill: ROSA_CLARO, desde: 5, luz: true, anima: "humo", retraso: 2 },
    { d: destello(34.6, 30, 2.4), fill: ORO_CLARO, desde: 5, luz: true, anima: "humo", retraso: 4 },
  ],
  // El carro: cada etapa sube un tramo y se suma alguien más.
  help: [
    { d: poli([3, 57], [47, 30], [61, 30], [61, 57]), fill: PIEDRA },
    { d: "M47 30V57", linea: ACERO, width: 1.2, desde: 3, opacidad: 0.7 },
    { d: "M2 57H62", linea: PIEDRA_CLARA, width: 1.6, desde: 2 },
    ...carro(0.34, 1, 2, false),
    ...empuja(0.34, -9.6, ROSA, 2, 2),
    ...carro(0.5, 3, 3, true),
    ...empuja(0.5, -9.6, ROSA, 3, 3),
    ...empuja(0.5, -16.6, TURQUESA, 3, 3),
    ...carro(0.74, 4, 4, true),
    ...empuja(0.74, -9.6, ROSA, 4, 4),
    ...empuja(0.74, -16.6, TURQUESA, 4, 4),
    ...empuja(0.74, -23.6, LIMA, 4, 4),
    { d: corazon(45, 14, 3.6), fill: ROSA, desde: 4, hasta: 4, anima: "latir", width: 1 },
    // 5: arriba, y todos celebran.
    { d: caja(49.6, 16.4, 4.6, 4.6), fill: TURQUESA, desde: 5, width: 1 },
    { d: caja(54.6, 18, 3.6, 3), fill: ROSA, desde: 5, width: 1 },
    { d: caja(47.6, 21, 12.8, 6.2), fill: ORO, desde: 5 },
    { d: circulo(50.4, 28, 2.3) + circulo(57.6, 28, 2.3), fill: TINTA, desde: 5, luz: true },
    { d: "M48.2 21V7.6", linea: PAPEL, width: 1.6, desde: 5 },
    { d: banderin(48.2, 7.6, 10, 6.4), fill: ROSA, desde: 5, anima: "mecer", width: 1 },
    ...celebra(38.5, 23.4, ROSA, 0),
    ...celebra(29.5, 29, TURQUESA, 2),
    ...celebra(20.5, 34.6, LIMA, 4),
    { d: corazon(31, 15, 3.4), fill: ROSA, desde: 5, anima: "latir", width: 1 },
    { d: corazon(19, 21, 2.4), fill: ROSA_CLARO, desde: 5, anima: "latir", retraso: 2, width: 1 },
  ],
  // La mesa de dibujo: del tablero vacío a una idea que despega de la hoja.
  design: [
    { d: "M16 47L11 61M51 41L55.6 61M13 56H54", linea: MADERA, width: 3 },
    { d: TABLERO, fill: TIERRA },
    { d: poli([14, 24.6], [46, 18.8], [49, 37.6], [17, 43.4]), fill: PAPEL, desde: 2 },
    { d: poli([48.2, 18.4], [51.4, 17.8], [54.8, 38.6], [51.6, 39.2]), fill: ORO, desde: 2 },
    { d: "M49.6 22L52.2 21.5M50.4 26.6L53 26.1M51.2 31.2L53.8 30.7M52 35.8L54.6 35.3", linea: TINTA, width: 0.8, desde: 4 },
    // Lo que se dibuja: primero un par de figuras, luego el plano entero.
    { d: "M20.6 39L26.6 27.6L33 36.8Z", linea: MORADO, width: 1.4, desde: 3 },
    { d: circulo(39.4, 28.6, 4.2), linea: MORADO, width: 1.4, desde: 3 },
    { d: "M18.6 27.6L44.6 23M26.6 27.6V41.4M39.4 20.6V36.6M33.6 30L46 27.8", linea: AGUA, width: 0.8, desde: 4, opacidad: 0.9 },
    { d: "M30.6 47L42 45", linea: ROSA, width: 2.8, desde: 3, anima: "andar" },
    { d: "M42 45L45 44.4", linea: TINTA, width: 2, desde: 3, anima: "andar" },
    // 4: la lámpara y el compás.
    { d: "M10 22.6L6 9L18.6 5", linea: PIEDRA_CLARA, width: 2, desde: 4 },
    { d: poli([15.6, 8.6], [23.6, 12.4], [35, 29], [15, 30.6]), fill: ORO_CLARO, desde: 4, luz: true, opacidad: 0.26, anima: "brillar" },
    { d: poli([17, 1.6], [26.6, 5], [23.6, 12.4], [14.6, 8.4]), fill: ORO, desde: 4 },
    { d: "M35.6 20.4L33 31.6M35.6 20.4L40.4 30.6", linea: PIEDRA, width: 1.5, desde: 4, hasta: 4 },
    { d: circulo(35.6, 20.4, 1.4), fill: PIEDRA_CLARA, desde: 4, hasta: 4, width: 0.8 },
    // 5: la idea despega: un papalote de colores, con su hilo y su cola.
    { d: "M40.5 26.6Q37 31 39.4 28.6", linea: PAPEL, width: 0.9, desde: 5 },
    { d: "M41.6 25.6Q46 31 43.4 34Q41.4 36.6 44.6 38.6", linea: ROSA, width: 1.4, desde: 5, anima: "mecer" },
    { d: poli([40.6, 3], [50.4, 12.4], [41.6, 25.6], [32.6, 13.6]), fill: ROSA, desde: 5, anima: "flotar" },
    { d: poli([40.6, 3], [50.4, 12.4], [41.2, 13]), fill: ORO, desde: 5, anima: "flotar", width: 1 },
    { d: poli([32.6, 13.6], [41.2, 13], [41.6, 25.6]), fill: TURQUESA, desde: 5, anima: "flotar", width: 1 },
    { d: destello(55, 9, 3.4), fill: LIMA, desde: 5, luz: true, anima: "brillar", retraso: 1 },
  ],
};
