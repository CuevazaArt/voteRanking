// Evolucionar: de gatito a león. Es la raíz del árbol: crece con cada voto.
import {
  circulo, elipse, FUEGO, LILA, NARANJA, ORO, ORO_CLARO, PAPEL, puntas, ROSA, ROSA_CLARO, TINTA, type Capa,
} from "./formas.ts";

export const RAIZ: Record<string, Capa[]> = {
  evolve: [
    // 5: la melena entera, en dos vueltas.
    { d: puntas(32, 37, 14, 30, 23.5), fill: FUEGO, desde: 5, anima: "latir" },
    { d: puntas(32, 37, 14, 25.5, 20.5, 1), fill: NARANJA, desde: 5, anima: "latir", retraso: 2 },
    // 4: al cachorro le empieza a salir.
    { d: puntas(32, 38, 12, 22.5, 18), fill: NARANJA, desde: 4, hasta: 4, anima: "latir" },
    // Las orejas: de gatito, en punta; de león, redondas.
    { d: "M20 31L18 15L31 25ZM44 31L46 15L33 25Z", fill: ORO, hasta: 3 },
    { d: "M21.6 26.5L21 19.5L26.6 23.6ZM42.4 26.5L43 19.5L37.4 23.6Z", fill: ROSA_CLARO, desde: 3, hasta: 3 },
    { d: circulo(19.5, 24.5, 6) + circulo(44.5, 24.5, 6), fill: ORO, desde: 4 },
    { d: circulo(19.5, 24.5, 2.8) + circulo(44.5, 24.5, 2.8), fill: FUEGO, desde: 4, luz: true },
    // La cabeza.
    { d: circulo(32, 39, 15), fill: ORO },
    { d: "M22 31Q27 25.5 32 25.5", linea: ORO_CLARO, width: 2, desde: 4, opacidad: 0.9 },
    { d: "M28.5 26.5V30.5M32 25.5V30.5M35.5 26.5V30.5", linea: FUEGO, width: 1.7, desde: 3, hasta: 3 },
    { d: elipse(32, 45.5, 8, 6), fill: PAPEL, desde: 4, luz: true },
    { d: circulo(22.5, 43.5, 2.6) + circulo(41.5, 43.5, 2.6), fill: ROSA_CLARO, desde: 3, hasta: 3, luz: true, opacidad: 0.75 },
    // La cara.
    { d: circulo(26, 37, 2.3) + circulo(38, 37, 2.3), fill: TINTA, desde: 2, anima: "parpadear", luz: true },
    { d: circulo(26.8, 36.2, 0.8) + circulo(38.8, 36.2, 0.8), fill: PAPEL, desde: 3, luz: true },
    { d: "M29.4 42.2H34.6L32 45.4Z", fill: ROSA, desde: 2, width: 1 },
    { d: "M32 45.4Q29 49.6 26.2 46.6M32 45.4Q35 49.6 37.8 46.6", linea: TINTA, width: 1.5, desde: 2 },
    { d: "M22.5 43L12.5 41M22.5 46L13.5 48.5M41.5 43L51.5 41M41.5 46L50.5 48.5", linea: PAPEL, width: 1.2, desde: 3 },
    // 5: la corona.
    { d: "M23 24L24 12.5L29 18.5L32 9.5L35 18.5L40 12.5L41 24Z", fill: LILA, desde: 5 },
    { d: circulo(32, 12.5, 1.5) + circulo(24.2, 14.6, 1.2) + circulo(39.8, 14.6, 1.2), fill: ROSA, desde: 5, luz: true, anima: "brillar" },
  ],
};
