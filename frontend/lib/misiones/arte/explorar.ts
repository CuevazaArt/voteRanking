// La rama de explorar: llegar (la montaña), completar (el pergamino) y abrir (la bóveda).
import {
  ACERO, AGUA, banderin, caja, circulo, CREMA, LILA, LIMA, MADERA, MORADO, NARANJA, nota, nube, ORO, ORO_CLARO, PAPEL,
  PIEDRA, PIEDRA_CLARA, poli, puntas, redonda, ROSA, ROSA_CLARO, TENUE, TIERRA, TINTA, TURQUESA, VERDE, type Capa,
} from "./formas.ts";

/** Quien sube la montaña: cabeza y cuerpo, con los brazos abajo o arriba. */
const escalador = (x: number, y: number, arriba = false): Pick<Capa, "d">[] => [
  { d: `M${x} ${y + 2.2}V${y + 7.5}M${x} ${y + 7.5}L${x - 2} ${y + 11}M${x} ${y + 7.5}L${x + 2} ${y + 11}` +
       (arriba ? `M${x} ${y + 4}L${x - 3} ${y + 0.5}M${x} ${y + 4}L${x + 3} ${y + 0.5}` : `M${x} ${y + 4}L${x - 2.6} ${y + 6}M${x} ${y + 4}L${x + 2.6} ${y + 6}`) },
  { d: circulo(x, y, 2.1) },
];
const sube = (x: number, y: number, desde: number, hasta?: number, arriba = false): Capa[] => {
  const [cuerpo, cabeza] = escalador(x, y, arriba);
  return [
    { ...cuerpo, linea: ROSA, width: 1.7, desde, hasta },
    { ...cabeza, fill: ROSA_CLARO, desde, hasta, width: 1 },
  ];
};

/** Los ocho botones de la rueda de la bóveda, de dos en dos. */
const boton = (k: number) => {
  const a = (k * Math.PI) / 4;
  return circulo(32 + 16.3 * Math.sin(a), 32 - 16.3 * Math.cos(a), 2.3);
};

export const EXPLORAR: Record<string, Capa[]> = {
  // La montaña: alguien sube y, al llegar, planta la bandera y hay música.
  arrive: [
    { d: puntas(50, 13, 10, 10.5, 7.6), fill: ORO_CLARO, desde: 5, luz: true, anima: "girar", opacidad: 0.9 },
    { d: circulo(50, 13, 6), fill: ORO, desde: 3 },
    { d: poli([31, 56], [47, 27], [62, 56]), fill: LILA, desde: 2 },
    { d: "M47 27L43.6 33.6L46.6 32.6L48.4 35.4L50.4 33.2Z", fill: PAPEL, desde: 4, width: 1 },
    { d: poli([3, 56], [27, 13], [51, 56]), fill: PIEDRA },
    { d: poli([27, 13], [51, 56], [36, 56]), fill: ACERO, desde: 4, luz: true, opacidad: 0.55 },
    { d: "M27 13L19.5 26.6L24 24.6L27.5 29L31 24.6L35.4 27Z", fill: PAPEL, desde: 3 },
    { d: "M2 56H62", linea: TENUE, width: 2 },
    { d: "M9 56L17 49.5L14 44L22.5 39L20 33.5L24.5 28.5", linea: TIERRA, width: 1.6, desde: 3 },
    { d: poli([5, 56], [8.5, 46.5], [12, 56]) + poli([10.5, 56], [14, 49], [17.5, 56]), fill: VERDE, desde: 4 },
    { d: poli([52, 56], [55.5, 47.5], [59, 56]), fill: VERDE, desde: 4 },
    { d: nube(5, 21, 0.85), fill: PAPEL, desde: 4, luz: true, anima: "andar", opacidad: 0.92 },
    ...sube(11, 44, 2, 2),
    ...sube(21, 30.5, 3, 3),
    ...sube(23.5, 16, 4, 4),
    ...sube(19.6, 12.4, 5, 5, true),
    { d: "M27 13.5V1.6", linea: PAPEL, width: 1.8, desde: 5 },
    { d: banderin(27, 1.6, 11.5, 7.4), fill: ROSA, desde: 5, anima: "mecer" },
    { d: nota(36, 22), fill: LIMA, desde: 5, anima: "flotar", width: 0.9 },
    { d: nota(7, 36), fill: TURQUESA, desde: 5, anima: "flotar", retraso: 2, width: 0.9 },
  ],
  // El pergamino: sus símbolos aparecen de tres en tres.
  complete: [
    { d: puntas(32, 32, 16, 30, 24), fill: ORO, desde: 5, luz: true, opacidad: 0.4, anima: "girar" },
    { d: caja(15, 11, 34, 42), fill: CREMA },
    { d: redonda(10, 6, 44, 9, 4.5), fill: TIERRA },
    { d: redonda(10, 49, 44, 9, 4.5), fill: TIERRA },
    { d: "M15 10.5H49M15 53.5H49", linea: MADERA, width: 1.2, desde: 3 },
    { d: "M15 15.5H49", linea: MADERA, width: 0.9, desde: 4, opacidad: 0.5 },
    // Primera fila.
    { d: poli([20, 24.6], [23.5, 18], [27, 24.6]), fill: ROSA, desde: 2, width: 1, anima: "brillar" },
    { d: circulo(32, 21.4, 3.3), fill: TURQUESA, desde: 2, width: 1, anima: "brillar", retraso: 1 },
    { d: caja(37.3, 18.2, 6.4, 6.4), fill: LILA, desde: 2, width: 1, anima: "brillar", retraso: 2 },
    // Segunda fila.
    { d: "M21 27.6L26 33.4M26 27.6L21 33.4", linea: NARANJA, width: 2.2, desde: 3, anima: "brillar", retraso: 3 },
    { d: circulo(32, 30.5, 2.9), linea: VERDE, width: 2.1, desde: 3, anima: "brillar", retraso: 4 },
    { d: "M40.5 27.2V33.8M37.2 30.5H43.8", linea: ROSA, width: 2.2, desde: 3, anima: "brillar", retraso: 5 },
    // Tercera fila.
    { d: "M25.6 36.4A4.2 4.2 0 1 0 25.6 44A5.4 5.4 0 0 1 25.6 36.4Z", fill: NARANJA, desde: 4, width: 1, anima: "brillar", retraso: 6 },
    { d: puntas(32, 40.3, 5, 4.5, 1.9), fill: ORO, desde: 4, width: 1, anima: "latir" },
    { d: poli([40.5, 36], [44, 40.2], [40.5, 44.4], [37, 40.2]), fill: AGUA, desde: 4, width: 1, anima: "brillar", retraso: 7 },
    // 5: el sello de cera, con sus listones.
    { d: "M42.5 53L40.5 62L44.6 59.4L47 62.4L49.5 53Z", fill: ROSA, desde: 5 },
    { d: puntas(46, 50.5, 10, 6.6, 5.3), fill: ROSA, desde: 5 },
    { d: puntas(46, 50.5, 5, 3.2, 1.4), fill: ORO_CLARO, desde: 5, luz: true, anima: "latir" },
  ],
  // La bóveda: se abre con los botones de su rueda, no con llaves.
  open: [
    { d: caja(12, 55, 8, 4.5) + caja(44, 55, 8, 4.5), fill: ACERO, desde: 2 },
    { d: redonda(7, 8, 50, 48, 5), fill: PIEDRA },
    { d: "M11 13H53", linea: PIEDRA_CLARA, width: 1.4, desde: 4, opacidad: 0.8 },
    { d: caja(7.6, 21, 5, 6.5) + caja(7.6, 36.5, 5, 6.5), fill: ACERO, desde: 2 },
    { d: circulo(32, 32, 19.5), fill: LILA },
    { d: circulo(32, 32, 13), fill: MORADO, desde: 3, hasta: 4 },
    { d: circulo(11.6, 12.6, 1.3) + circulo(52.4, 12.6, 1.3) + circulo(11.6, 51.4, 1.3) + circulo(52.4, 51.4, 1.3), fill: TINTA, desde: 2, luz: true },
    // Los botones: primero apagados, luego tres, luego todos.
    { d: [0, 1, 2, 3, 4, 5, 6, 7].map(boton).join(""), fill: ACERO, desde: 3, width: 1 },
    { d: [0, 1, 2].map(boton).join(""), fill: TURQUESA, desde: 3, hasta: 3, width: 1 },
    { d: boton(0) + boton(4), fill: TURQUESA, desde: 4, width: 1, anima: "brillar" },
    { d: boton(1) + boton(5), fill: LIMA, desde: 4, width: 1, anima: "brillar", retraso: 1 },
    { d: boton(2) + boton(6), fill: ORO, desde: 4, width: 1, anima: "brillar", retraso: 2 },
    { d: boton(3) + boton(7), fill: ROSA, desde: 4, width: 1, anima: "brillar", retraso: 3 },
    // La rueda, que gira cuando ya tiene vida.
    { d: "M32 22.5V41.5M22.5 32H41.5M25.3 25.3L38.7 38.7M38.7 25.3L25.3 38.7", linea: TINTA, width: 2.2, desde: 2, hasta: 4, anima: "girar" },
    { d: circulo(32, 32, 4), fill: ORO, desde: 2, hasta: 4 },
    // 5: abierta, con lo que guardaba.
    { d: circulo(32, 32, 13), fill: TINTA, desde: 5 },
    { d: puntas(32, 32, 12, 12.4, 5.5), fill: ORO_CLARO, desde: 5, luz: true, opacidad: 0.55, anima: "girar" },
    { d: poli([25, 30], [28.5, 25.4], [35.5, 25.4], [39, 30], [32, 39.6]), fill: TURQUESA, desde: 5, anima: "latir" },
    { d: "M25 30H39M28.5 25.4L32 30L35.5 25.4M32 30V39.6", linea: PAPEL, width: 0.9, desde: 5, anima: "latir" },
  ],
};
