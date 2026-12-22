// La rama de volver: llenar (el barril) y cocinar (la estufa de las fiestas).
import {
  ACERO, AGUA, caja, circulo, corazon, CREMA, destello, FUEGO, gota, LIMA, MADERA, NARANJA, ORO, ORO_CLARO, PAPEL, PIEDRA,
  PIEDRA_CLARA, poli, puntas, redonda, ROSA, ROSA_CLARO, TIERRA, TINTA, TURQUESA, VERDE, type Capa,
} from "./formas.ts";

const BARRIL = "M17 9H47Q56 32 47 55H17Q8 32 17 9Z";
const AROS = "M14.2 17H49.8M14.2 47H49.8";

export const VOLVER: Record<string, Capa[]> = {
  // El barril, que se llena semana a semana. Lo que guarda es agua de fruta.
  fill: [
    { d: poli([24.6, 1.6], [39.4, 1.6], [34.6, 9], [29.4, 9]), fill: PIEDRA_CLARA, desde: 3 },
    { d: BARRIL, fill: TIERRA },
    { d: "M24.6 9.4Q20.6 32 24.6 54.6M39.4 9.4Q43.4 32 39.4 54.6", linea: MADERA, width: 1.3, desde: 2 },
    { d: AROS, linea: PIEDRA, width: 3.4, hasta: 4 },
    { d: AROS, linea: ORO, width: 3.4, desde: 5 },
    // La mirilla y lo que lleva: un tercio, dos tercios, lleno.
    { d: redonda(22, 22.4, 20, 21.6, 3), fill: TINTA, desde: 3 },
    { d: "M22.8 37.4H41.2V41.6Q41.2 43.2 39.6 43.2H24.4Q22.8 43.2 22.8 41.6Z", fill: TURQUESA, desde: 3, hasta: 3, width: 0.9 },
    { d: "M22.8 31.4Q27.4 29 32 31.4T41.2 31.4V41.6Q41.2 43.2 39.6 43.2H24.4Q22.8 43.2 22.8 41.6Z", fill: TURQUESA, desde: 4, hasta: 4, width: 0.9 },
    { d: "M22.8 25.6Q27.4 23.4 32 25.6T41.2 25.6V41.6Q41.2 43.2 39.6 43.2H24.4Q22.8 43.2 22.8 41.6Z", fill: TURQUESA, desde: 5, width: 0.9 },
    { d: circulo(27, 39.6, 1.4) + circulo(36.4, 37.6, 1.1), fill: PAPEL, desde: 4, luz: true, anima: "flotar" },
    { d: circulo(31.6, 35.4, 1.2), fill: PAPEL, desde: 4, luz: true, anima: "flotar", retraso: 2 },
    { d: puntas(32, 31.6, 5, 3.6, 1.6), fill: ORO_CLARO, desde: 5, luz: true, anima: "flotar", retraso: 3 },
    { d: "M24.6 25V40.6", linea: PAPEL, width: 1.1, desde: 4, opacidad: 0.5 },
    // La llave.
    { d: "M53.6 42.6V46.4", linea: ORO, width: 2.4, desde: 2 },
    { d: caja(50, 46.4, 7.6, 3.8), fill: ORO, desde: 2, width: 1.1 },
    { d: gota(55.4, 56, 1.5), fill: TURQUESA, desde: 4, luz: true, anima: "caer" },
    // 5: rebosa.
    { d: gota(21, 5.6, 1.4) + gota(43.4, 6.4, 1.2), fill: TURQUESA, desde: 5, luz: true, anima: "flotar", retraso: 1 },
    { d: gota(32, 0.6 + 3.4, 1.6), fill: AGUA, desde: 5, luz: true, anima: "flotar", retraso: 4 },
    { d: destello(51.6, 30, 3.6), fill: PAPEL, desde: 5, luz: true, anima: "brillar", retraso: 2 },
  ],
  // La estufa de las semanas de fiesta: de la olla vacía al pastel.
  cook: [
    { d: redonda(9, 34, 46, 25, 3), fill: PIEDRA },
    { d: "M9.6 39H54.4", linea: PIEDRA_CLARA, width: 1.2, desde: 4, opacidad: 0.8 },
    { d: redonda(14.6, 42, 24, 13.6, 2), fill: TINTA, desde: 2 },
    { d: circulo(46.4, 44.6, 2.6) + circulo(46.4, 52.6, 2.6), fill: ORO, desde: 2, width: 1 },
    { d: "M19.6 54Q22.6 46.6 25 51.6Q27.4 45.6 30.6 51.6Q32.4 48.6 33.6 54Z", fill: NARANJA, desde: 3, anima: "latir", width: 0.9 },
    { d: "M23.6 54Q25.4 50.6 26.8 53Q28.4 50.4 29.8 54Z", fill: ORO_CLARO, desde: 4, luz: true, anima: "latir" },
    // La olla, hasta la etapa 4.
    { d: "M13.6 24H18M46 24H50.4", linea: TINTA, width: 2.6, desde: 2, hasta: 4 },
    { d: caja(18, 20.6, 28, 13.4), fill: ROSA, hasta: 4 },
    { d: "M17 20.6Q32 12.6 47 20.6Z", fill: ROSA_CLARO, desde: 2, hasta: 4, anima: "temblar" },
    { d: circulo(32, 15, 1.9), fill: ORO, desde: 2, hasta: 4, width: 1, anima: "temblar" },
    // Los ingredientes: zanahoria, jitomate y queso.
    { d: poli([13.4, 5], [18.6, 7.6], [10.6, 15.6]), fill: NARANJA, desde: 3, hasta: 4, width: 1, anima: "flotar" },
    { d: "M15.4 5.4L17 1.6M17 6.4L20.6 3.6", linea: VERDE, width: 1.5, desde: 3, hasta: 4, anima: "flotar" },
    { d: circulo(49.4, 9.6, 4.2), fill: FUEGO, desde: 3, hasta: 4, width: 1, anima: "flotar", retraso: 2 },
    { d: puntas(49.4, 6, 5, 2.4, 1), fill: VERDE, desde: 3, hasta: 4, luz: true, anima: "flotar", retraso: 2 },
    { d: poli([27, 6.6], [37.6, 3.6], [37.6, 9.6]), fill: ORO, desde: 3, hasta: 4, width: 1, anima: "flotar", retraso: 4 },
    { d: "M22.6 13Q20.6 9.6 22.6 6.6M41.4 13Q39.4 9.6 41.4 6.6", linea: PAPEL, width: 1.6, desde: 4, hasta: 4, anima: "humo", opacidad: 0.9 },
    // 5: el pastel de la fiesta.
    { d: "M14 33.6H50", linea: PAPEL, width: 2.2, desde: 5 },
    { d: redonda(16.6, 23.6, 30.8, 10, 2), fill: ROSA, desde: 5 },
    { d: "M16.8 26.6Q19.4 30.6 22 26.6Q24.6 31.4 27.2 26.6Q29.8 30.6 32.4 26.6Q35 31.4 37.6 26.6Q40.2 30.6 42.8 26.6Q45.2 30.4 47.2 26.6V24.6Q47.2 23.6 46 23.6H18Q16.8 23.6 16.8 24.6Z", fill: PAPEL, desde: 5, width: 0.9 },
    { d: redonda(21.6, 14.6, 20.8, 9, 2), fill: CREMA, desde: 5 },
    { d: circulo(26, 19.2, 1.3) + circulo(32, 19.2, 1.3) + circulo(38, 19.2, 1.3), fill: FUEGO, desde: 5, luz: true },
    { d: caja(30.8, 8, 2.4, 6.6), fill: TURQUESA, desde: 5, width: 0.9 },
    { d: gota(32, 6.4, 1.5), fill: ORO, desde: 5, anima: "latir", width: 0.8 },
    { d: corazon(13, 14, 3), fill: ROSA_CLARO, desde: 5, anima: "humo", width: 0.9 },
    { d: corazon(51.6, 13, 2.6), fill: ROSA, desde: 5, anima: "humo", retraso: 3, width: 0.9 },
    { d: destello(20, 6, 2.6), fill: LIMA, desde: 5, luz: true, anima: "brillar", retraso: 2 },
    { d: "M9 34Q13.6 38.6 18.2 34Q22.8 38.6 27.4 34Q32 38.6 36.6 34Q41.2 38.6 45.8 34Q50.4 38.6 55 34", linea: ORO, width: 1.4, desde: 5 },
  ],
};
