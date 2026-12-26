// La rama del ledger: leer (la llave). Su siguiente pieza, el testigo del cierre
// de temporada, se construye después (docs/MISIONES.md, "La prueba de lectura").
import {
  ACERO, AGUA, caja, circulo, CREMA, destello, LILA, LIMA, linea, MADERA, MORADO, NARANJA, ORO, ORO_CLARO, PAPEL, poli, puntas, redonda,
  ROSA, TIERRA, TINTA, TURQUESA, VERDE, type Capa,
} from "./formas.ts";

/** Un eslabón del ledger: una hoja sellada con dos renglones. */
const hoja = (x: number, y: number) => redonda(x, y, 11, 11, 2.4);
const renglones = (x: number, y: number) => `M${x + 2.8} ${y + 4}H${x + 8.2}M${x + 2.8} ${y + 7}H${x + 6.6}`;

export const LEDGER: Record<string, Capa[]> = {
  // La llave: de alambre, de cartón, de oro; y lo que abre.
  read: [
    // 5, atrás: la luz que sale de lo que abrió.
    { d: puntas(32, 30, 14, 30, 15), fill: ORO_CLARO, desde: 5, luz: true, opacidad: 0.5, anima: "girar" },
    // La cadena de hojas que cuelga detrás de la llave.
    { d: "M12 23.5V40M52 23.5V40", linea: LILA, width: 1.8, desde: 4, hasta: 4 },
    { d: hoja(6.5, 12.5) + hoja(46.5, 12.5), fill: AGUA, desde: 4, hasta: 4, width: 1, anima: "flotar" },
    { d: hoja(6.5, 40) + hoja(46.5, 40), fill: TURQUESA, desde: 4, hasta: 4, width: 1, anima: "flotar", retraso: 3 },
    { d: renglones(6.5, 12.5) + renglones(46.5, 12.5) + renglones(6.5, 40) + renglones(46.5, 40), linea: TINTA, width: 1.1, desde: 4, hasta: 4 },
    // La llave, de pie: la cabeza, la caña y los dientes.
    { d: caja(29.4, 25, 5.2, 34), fill: ORO, hasta: 4 },
    { d: caja(34.6, 47.6, 8, 4.4) + caja(34.6, 54.4, 6, 4.6), fill: ORO, hasta: 4 },
    { d: circulo(32, 16.6, 12), fill: ORO, hasta: 4 },
    { d: circulo(32, 16.6, 6.4), fill: TINTA, hasta: 4 },
    { d: redonda(26.4, 27.6, 11.2, 4.2, 1.6), fill: NARANJA, desde: 2, hasta: 4 },
    { d: redonda(27.4, 41.4, 9.2, 3, 1.2), fill: NARANJA, desde: 2, hasta: 4 },
    // 3: una piedra en la cabeza y un listón con su etiqueta.
    { d: poli([32, 11.2], [36.8, 16.6], [32, 22], [27.2, 16.6]), fill: TURQUESA, desde: 3, hasta: 4, width: 1, anima: "latir" },
    { d: "M26.8 30Q22 26.4 17.6 27.6", linea: ROSA, width: 1.8, desde: 3, hasta: 4 },
    { d: poli([13.4, 29.6], [17.6, 26.4], [21.8, 29.6], [21.8, 38], [13.4, 38]), fill: CREMA, desde: 3, hasta: 4, width: 1.1 },
    { d: "M15.6 32H19.6M15.6 34.8H18.4", linea: MADERA, width: 1, desde: 3, hasta: 4 },
    { d: "M31 27.4V57", linea: PAPEL, width: 1.1, desde: 3, hasta: 4, opacidad: 0.7 },
    { d: "M23.4 13.4A9.4 9.4 0 0 1 28.4 8.2", linea: PAPEL, width: 1.6, desde: 4, hasta: 4 },
    { d: destello(43, 7.6, 3.6), fill: PAPEL, desde: 4, hasta: 4, luz: true, anima: "brillar" },
    // 5: el gran libro abierto, con la llave puesta en su cerradura.
    { d: "M4 26Q18 19.6 32 27Q46 19.6 60 26V54.6Q46 48.6 32 56Q18 48.6 4 54.6Z", fill: MORADO, desde: 5 },
    { d: "M7 24Q19.6 18.4 32 25.4V52.6Q19.6 45.8 7 51.2Z", fill: PAPEL, desde: 5, width: 1.1 },
    { d: "M57 24Q44.4 18.4 32 25.4V52.6Q44.4 45.8 57 51.2Z", fill: CREMA, desde: 5, width: 1.1 },
    { d: "M11.4 29.4Q19.4 26.6 27.4 30.2M11.4 35Q19.4 32.2 27.4 35.8M11.4 40.6Q19.4 37.8 27.4 41.4", linea: ACERO, width: 1.3, desde: 5 },
    { d: linea([37, 42.4], [41.2, 36.6], [45.6, 39], [52.4, 30.4]), linea: VERDE, width: 2, desde: 5 },
    { d: circulo(37, 42.4, 1.7) + circulo(41.2, 36.6, 1.7) + circulo(45.6, 39, 1.7), fill: ROSA, desde: 5, width: 0.8 },
    { d: puntas(52.4, 30, 5, 3.4, 1.5), fill: ORO, desde: 5, width: 0.8, anima: "latir" },
    { d: circulo(32, 9.4, 6.4), fill: ORO, desde: 5, anima: "flotar" },
    { d: circulo(32, 9.4, 3), fill: TURQUESA, desde: 5, width: 0.9, anima: "flotar" },
    { d: caja(30.6, 15.6, 2.8, 12) + caja(33.4, 21, 4, 2.2) + caja(33.4, 24.8, 3, 2.2), fill: ORO, desde: 5, width: 1, anima: "flotar" },
    { d: destello(18, 13, 3), fill: LIMA, desde: 5, luz: true, anima: "brillar", retraso: 1 },
    { d: destello(46.6, 12.6, 2.6), fill: TIERRA, desde: 5, luz: true, anima: "brillar", retraso: 5 },
  ],
};
