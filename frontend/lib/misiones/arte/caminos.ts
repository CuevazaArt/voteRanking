// El camino de cada pieza (docs/MISIONES.md, "El arte"). Palabras de Juan, 22
// de diciembre de 2026: "debe ser secreto la evolución de los logros si no
// pierden la gracia, y la cantidad de evoluciones o progreso debe ser
// irregular e inconsistente (unos serán 9 avances otros serán 4 o 7 u 8),
// debe ser misterioso".
//
// Cada pieza tiene sus propias etapas, de 4 a 9. Aquí se dice cómo se ve cada
// una: un número del 1 al 5 que es su madurez (1 lápiz, 2 papel, 3 color,
// 4 con vida, 5 fiesta). Un número con medio (2.5) es un paso intermedio: se
// dibuja como el entero de abajo y ya asoma la mitad de lo que trae el de
// arriba. Ninguna pieza recorre el camino igual que otra: unas se saltan el
// papel, otras se detienen dos veces en el lápiz.
//
// El largo de cada lista debe ser el de `stages` de esa pieza en reglas.json
// (una prueba lo exige). La página nunca enseña estas listas ni cuántas etapas
// faltan: solo dibuja la etapa en la que está cada fan.
export const CAMINOS: Record<string, readonly number[]> = {
  evolve: [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5],
  arrive: [1, 1.5, 2, 3, 3.5, 4, 5],
  complete: [1, 2, 2.5, 3, 4, 5],
  open: [1, 2, 4, 5],
  climb: [1, 2, 2.5, 3, 3.5, 4, 4.5, 5],
  repair: [1, 2, 3, 4, 5],
  build: [1, 2, 2.5, 3, 4, 4.5, 5],
  sculpt: [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5],
  distill: [1, 1.5, 2, 3, 4, 5],
  help: [1, 1.5, 2, 2.5, 3, 4, 5],
  design: [1, 3, 4, 5],
  fill: [1, 1.5, 2, 3, 3.5, 4, 4.5, 5],
  cook: [1, 1.5, 3, 4, 5],
  read: [1, 2, 3, 3.5, 4, 5],
};
