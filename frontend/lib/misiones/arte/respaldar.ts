// La rama de respaldar: escalar (el camino que termina en tren), reparar (la
// placa), construir (el puente) y esculpir (el bloque).
import {
  ACERO, AGUA, banderin, caja, circulo, destello, LILA, LIMA, MADERA, ORO, ORO_CLARO, PAPEL, PIEDRA, PIEDRA_CLARA, poli,
  puntas, redonda, ROSA, ROSA_CLARO, TENUE, TIERRA, TINTA, TURQUESA, VERDE, type Capa,
} from "./formas.ts";

const VIA = "M4 53H44Q57 53 56 41.5Q55 31 42 31H24Q10 31 11.5 20.5Q13 10.5 27 10.5H34";
const DURMIENTES = "M8 49.6V56.4M14 49.6V56.4M20 49.6V56.4M26 49.6V56.4M32 49.6V56.4M38 49.6V56.4M44 49.6V56.4"
  + "M51 48.5L55.5 52.5M52.6 41.5H59.4M50.5 33L54 28.5M26 27.6V34.4M32 27.6V34.4M38 27.6V34.4M44 27.6V34.4"
  + "M17 28.5L13 33.5M8.2 20.5H15M14.5 11.5L18.5 16.5M24 7.2V13.8M30 7.2V13.8";

/** La locomotora, sobre el tramo de abajo, con la trompa en `x`. */
function locomotora(x: number, desde: number, hasta?: number): Capa[] {
  const c = { desde, hasta, anima: "andar" as const };
  return [
    { d: caja(x - 9, 38.6, 3.4, 5.4), fill: ACERO, ...c },
    { d: redonda(x - 18, 43.4, 16, 7.6, 3), fill: ROSA, ...c },
    { d: redonda(x - 25, 38, 9.4, 13, 1.6), fill: ORO, ...c },
    { d: caja(x - 23.2, 40.2, 5.6, 4.4), fill: AGUA, width: 1, ...c },
    { d: poli([x - 2.4, 51], [x + 1.6, 51], [x - 2.4, 46.4]), fill: ACERO, ...c },
    { d: circulo(x - 20.5, 51.6, 2.7) + circulo(x - 12.6, 51.6, 2.7) + circulo(x - 6, 51.8, 2.2), fill: TINTA, luz: true, ...c },
    { d: circulo(x - 20.5, 51.6, 0.9) + circulo(x - 12.6, 51.6, 0.9) + circulo(x - 6, 51.8, 0.8), fill: PAPEL, luz: true, ...c },
  ];
}

/** Un trozo de la placa, para la etapa de papel: se ve rota. */
const trozo = (fill: string, ...p: [number, number][]): Capa => ({ d: poli(...p), fill, desde: 2, hasta: 2 });
const PLACA = poli([15, 7], [56, 13], [49, 57], [8, 51]);
const GRIETA = "M33 9.6L28.5 21L36 29L27.5 38.5L32.5 47.5L29 54M36 29L49.5 31.5M27.5 38.5L11 36.2";

export const RESPALDAR: Record<string, Capa[]> = {
  // El camino: primero una raya, luego vía, luego el tren que la sube.
  climb: [
    { d: VIA, linea: TIERRA, width: 6.6 },
    { d: DURMIENTES, linea: TINTA, width: 1.7, desde: 3 },
    { d: VIA, linea: PIEDRA_CLARA, width: 1.3, desde: 3 },
    { d: circulo(4.5, 53, 2.4), fill: TENUE, hasta: 2 },
    { d: circulo(34, 10.5, 2.6), fill: ROSA, hasta: 1 },
    { d: "M34 10.5V1.4", linea: PAPEL, width: 1.8, desde: 2 },
    { d: banderin(34, 1.4, 10.5, 6.8), fill: ROSA, desde: 2, anima: "mecer" },
    // 3: una vagoneta de mano.
    { d: "M20 47.6V42.4M16.8 42.4H23.2", linea: TINTA, width: 1.8, desde: 3, hasta: 3 },
    { d: caja(13.5, 47.6, 13, 3), fill: ORO, desde: 3, hasta: 3 },
    { d: circulo(16.6, 52, 1.9) + circulo(23.4, 52, 1.9), fill: TINTA, desde: 3, hasta: 3, luz: true },
    // 4: la locomotora, con su humo.
    ...locomotora(35, 4, 4),
    { d: circulo(27.5, 35, 2.3), fill: PAPEL, desde: 4, hasta: 4, luz: true, anima: "humo" },
    { d: circulo(29.5, 30.5, 2.9), fill: PAPEL, desde: 4, hasta: 4, luz: true, anima: "humo", retraso: 2 },
    // 5: el tren completo.
    { d: redonda(5.5, 41.6, 12.5, 9.4, 1.6), fill: TURQUESA, desde: 5, anima: "andar" },
    { d: caja(7.6, 43.6, 3.4, 3.4) + caja(12.6, 43.6, 3.4, 3.4), fill: PAPEL, desde: 5, width: 0.9, anima: "andar" },
    { d: circulo(8.8, 51.8, 2.2) + circulo(14.8, 51.8, 2.2), fill: TINTA, desde: 5, luz: true, anima: "andar" },
    ...locomotora(44, 5),
    { d: circulo(36.5, 35, 2.3), fill: PAPEL, desde: 5, luz: true, anima: "humo" },
    { d: circulo(38.5, 30.2, 2.9), fill: PAPEL, desde: 5, luz: true, anima: "humo", retraso: 2 },
    { d: circulo(35.6, 25.4, 3.5), fill: PAPEL, desde: 5, luz: true, anima: "humo", retraso: 4 },
    { d: "M11.5 20.5V13.4", linea: PAPEL, width: 1.5, desde: 5 },
    { d: banderin(11.5, 13.4, 8, 5.4), fill: LIMA, desde: 5, anima: "mecer", retraso: 2, width: 1 },
  ],
  // La placa rota, que se une con oro.
  repair: [
    { d: PLACA, fill: TURQUESA, hasta: 1 },
    trozo(TURQUESA, [15, 7], [32, 9.4], [27.4, 20.6], [34.4, 28.6], [26.4, 37.4], [10.6, 35.2]),
    trozo(PIEDRA, [35, 10], [56, 13], [53.2, 30.6], [37.6, 27.6], [30.6, 20.8]),
    trozo(PAPEL, [38.2, 30.2], [53, 33], [49, 57], [31, 54.4], [34.4, 47.4], [29.6, 39]),
    trozo(PIEDRA, [10.4, 38], [26, 40.2], [30.6, 48], [27.4, 54], [8, 51]),
    { d: PLACA, fill: TURQUESA, desde: 3 },
    { d: poli([18.5, 11], [52, 16], [46, 53], [12, 48]), linea: PAPEL, width: 1, desde: 3, opacidad: 0.7 },
    { d: GRIETA, linea: TINTA, width: 1.9, hasta: 3 },
    // 3: las vendas, mientras pega.
    { d: poli([27, 14], [36.5, 17], [35.5, 20.2], [26, 17.2]) + poli([29.5, 41], [35, 46.6], [32.8, 48.8], [27.3, 43.2]), fill: PAPEL, desde: 3, hasta: 3, width: 1 },
    { d: GRIETA, linea: ORO, width: 2.8, desde: 4 },
    { d: GRIETA, linea: ORO_CLARO, width: 0.9, desde: 4, anima: "brillar" },
    { d: circulo(18, 12.6, 1.7) + circulo(50.6, 17.6, 1.7) + circulo(13.4, 46.6, 1.7) + circulo(45.6, 51.6, 1.7), fill: TINTA, desde: 2, luz: true },
    // La llave con que se aprieta.
    { d: "M52 50.5L58.6 57.6", linea: PIEDRA_CLARA, width: 3.2, desde: 3, hasta: 4 },
    { d: "M48.6 49.6A3.4 3.4 0 1 0 53.2 46.6L51 49.4Z", fill: PIEDRA_CLARA, desde: 3, hasta: 4, width: 1.1 },
    { d: destello(43.5, 22.5, 5), fill: PAPEL, desde: 4, luz: true, anima: "brillar", retraso: 2 },
    // 5: entera, con su estrella.
    { d: puntas(32, 31.5, 5, 10, 4.4), fill: ORO, desde: 5, anima: "latir" },
    { d: puntas(32, 31.5, 5, 5, 2.2), fill: ORO_CLARO, desde: 5, luz: true, anima: "latir" },
    { d: destello(17, 27, 3.4), fill: PAPEL, desde: 5, luz: true, anima: "brillar", retraso: 3 },
  ],
  // El puente entre las orillas de un mismo tema.
  build: [
    { d: "M11 50.5Q16.2 47 21.5 50.5T32 50.5T42.5 50.5T53 50.5V59H11Z", fill: AGUA, desde: 3, anima: "flotar" },
    // 5: una barca pasa por debajo.
    { d: poli([32, 42.4], [32, 50.4], [37.4, 50.4]), fill: PAPEL, desde: 5, anima: "flotar", width: 1 },
    { d: "M26.6 51.4H38L36 55.4H28.6Z", fill: ROSA, desde: 5, anima: "flotar", width: 1 },
    { d: "M14 52.4Q19 49.4 24 52.4T34 52.4T44 52.4T50 52.4", linea: AGUA, width: 1.6, hasta: 2 },
    { d: poli([1, 38], [11.6, 38], [14.6, 59], [1, 59]) + poli([52.4, 38], [63, 38], [63, 59], [49.4, 59]), fill: ACERO },
    { d: caja(2, 36.4, 9.6, 2.6) + caja(52.4, 36.4, 9.6, 2.6), fill: VERDE, desde: 3, width: 1 },
    { d: caja(19.6, 38, 5.8, 18.6) + caja(38.6, 38, 5.8, 18.6), fill: PIEDRA, desde: 2 },
    { d: "M11.6 46.5Q15.6 39.6 19.6 46.5M25.4 46.5Q32 37 38.6 46.5M44.4 46.5Q48.4 39.6 52.4 46.5", linea: PIEDRA_CLARA, width: 2, desde: 3 },
    // Las torres: primero a medias, luego enteras.
    { d: caja(19.4, 23, 6.2, 11) + caja(38.4, 23, 6.2, 11), fill: LILA, desde: 3, hasta: 3 },
    { d: caja(19.4, 11.6, 6.2, 22.4) + caja(38.4, 11.6, 6.2, 22.4), fill: LILA, desde: 4 },
    { d: caja(20.8, 14.6, 3.4, 4.4) + caja(39.8, 14.6, 3.4, 4.4), fill: TINTA, desde: 4, luz: true },
    { d: "M2 33.6Q13 30.5 22.5 12.4M22.5 12.4Q32 35 41.5 12.4M41.5 12.4Q51 30.5 62 33.6", linea: PAPEL, width: 1.4, desde: 4 },
    { d: "M9 31.6V33.6M14.6 27.6V33.6M28 24V33.6M32 26.4V33.6M36 24V33.6M49.4 27.6V33.6M55 31.6V33.6", linea: PAPEL, width: 0.8, desde: 4 },
    { d: caja(1, 33.6, 62, 5), fill: TIERRA },
    { d: "M9.5 33.6V38.6M17 33.6V38.6M32 33.6V38.6M47 33.6V38.6M54.5 33.6V38.6", linea: MADERA, width: 1, desde: 3 },
    { d: circulo(9, 31, 1.2) + circulo(55, 31, 1.2), fill: ORO_CLARO, desde: 4, luz: true, anima: "brillar" },
    { d: circulo(14.6, 27, 1.2) + circulo(49.4, 27, 1.2), fill: ORO_CLARO, desde: 5, luz: true, anima: "brillar", retraso: 1 },
    { d: circulo(28, 23.4, 1.2) + circulo(36, 23.4, 1.2), fill: ORO_CLARO, desde: 5, luz: true, anima: "brillar", retraso: 2 },
    { d: circulo(32, 25.8, 1.2), fill: ORO_CLARO, desde: 5, luz: true, anima: "brillar", retraso: 3 },
    { d: "M22.5 11.6V2.6M41.5 11.6V2.6", linea: PAPEL, width: 1.6, desde: 5 },
    { d: banderin(22.5, 2.6, 9, 6), fill: ROSA, desde: 5, anima: "mecer", width: 1 },
    { d: banderin(41.5, 2.6, 9, 6), fill: LIMA, desde: 5, anima: "mecer", retraso: 2, width: 1 },
  ],
  // El bloque: de piedra en bruto a una figura en su pedestal. Llega con el Ribbon.
  sculpt: [
    // 1 y 2: el bloque entero.
    { d: poli([40, 24], [50, 14], [50, 46], [40, 56]), fill: ACERO, hasta: 2 },
    { d: poli([12, 24], [22, 14], [50, 14], [40, 24]), fill: PIEDRA_CLARA, hasta: 2 },
    { d: caja(12, 24, 28, 32), fill: PIEDRA, hasta: 2 },
    // 3 en adelante: lo que queda del bloque es la base.
    { d: poli([40, 44], [46, 39], [46, 53], [40, 58]), fill: ACERO, desde: 3 },
    { d: poli([10, 44], [16, 39], [46, 39], [40, 44]), fill: PIEDRA_CLARA, desde: 3 },
    { d: caja(10, 44, 30, 14), fill: PIEDRA, desde: 3 },
    // 3: la figura apenas asoma, en facetas.
    { d: poli([15, 41.5], [14, 31], [19, 27], [18, 17], [24, 10.5], [32, 11], [37, 17.5], [35.5, 26.5], [40.5, 31.5], [40, 41.5]), fill: PIEDRA_CLARA, desde: 3, hasta: 3 },
    { d: "M19 27L26 30L35.5 26.5M24 10.5L27 19L18 17M27 19L37 17.5M26 30L27 41.5", linea: ACERO, width: 1.1, desde: 3, hasta: 3 },
    // 4 y 5: el busto.
    { d: "M13 41.6Q13.6 31.6 23 30.6H32Q41.4 31.6 42 41.6Z", fill: PIEDRA_CLARA, desde: 4 },
    { d: caja(24, 25.6, 7, 6.4), fill: PIEDRA_CLARA, desde: 4 },
    { d: circulo(27.5, 18.4, 8.8), fill: PIEDRA_CLARA, desde: 4 },
    { d: circulo(24.4, 17.6, 1.1) + circulo(30.6, 17.6, 1.1), fill: TINTA, desde: 4, luz: true },
    { d: "M24.4 21.6Q27.5 24.4 30.6 21.6", linea: TINTA, width: 1.3, desde: 4 },
    // Las herramientas: el cincel y el mazo.
    { d: "M49.6 21.6L55 31.6", linea: ACERO, width: 2.8, desde: 2, hasta: 4 },
    { d: poli([47.6, 22.6], [51.6, 20.4], [49, 16.6]), fill: PIEDRA_CLARA, desde: 2, hasta: 4, width: 1 },
    { d: "M54 44V58", linea: MADERA, width: 2.6, desde: 2, hasta: 4 },
    { d: redonda(48.4, 36.6, 11.2, 7.6, 1.8), fill: TIERRA, desde: 2, hasta: 4 },
    // Las esquirlas que saltan.
    { d: poli([41.5, 12], [44.5, 10], [44, 13.6]) + poli([9, 22], [12, 20.6], [11.4, 24]), fill: PIEDRA_CLARA, desde: 3, hasta: 4, width: 0.9, anima: "caer" },
    { d: poli([44, 27.6], [46.6, 26.6], [46, 29.6]) + poli([8.4, 33], [10.6, 31.4], [11, 34.4]), fill: PIEDRA_CLARA, desde: 4, hasta: 4, width: 0.9, anima: "caer", retraso: 2 },
    // 5: terminada, con laurel, estrella y placa.
    { d: "M19.6 14.6Q16.6 10 20.6 7.6Q21.6 11.6 19.6 14.6ZM23 10Q22.6 5 27 4.6Q26.6 8.6 23 10ZM35.4 14.6Q38.4 10 34.4 7.6Q33.4 11.6 35.4 14.6ZM32 10Q32.4 5 28 4.6Q28.4 8.6 32 10Z", fill: VERDE, desde: 5, width: 0.9 },
    { d: puntas(27.5, 36.4, 5, 4.4, 1.9), fill: ORO, desde: 5, width: 1, anima: "latir" },
    { d: redonda(15, 47.6, 20, 7, 1.4), fill: ORO, desde: 5, width: 1 },
    { d: "M18.6 51.1H31.4", linea: TINTA, width: 1.4, desde: 5 },
    { d: destello(50, 24, 5), fill: ROSA_CLARO, desde: 5, luz: true, anima: "brillar", retraso: 1 },
    { d: destello(53.5, 40, 3.2), fill: PAPEL, desde: 5, luz: true, anima: "brillar", retraso: 5 },
  ],
};
