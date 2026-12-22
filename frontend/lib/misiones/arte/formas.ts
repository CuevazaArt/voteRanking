// Las herramientas con que se dibujan las piezas de las misiones
// (docs/MISIONES.md, "El arte"): colores, formas y el tipo de una capa.
// Sin React ni navegador: también dibuja el servidor, en las tarjetas.

/** Cómo se mueve una capa cuando la pieza ya tiene vida (etapas 4 y 5). */
export type Movimiento =
  | "mecer" | "flotar" | "latir" | "girar" | "parpadear" | "brillar" | "humo" | "andar" | "caer" | "temblar";

/**
 * Una capa del dibujo. Dice desde qué etapa sale (`desde`) y, si algo más
 * maduro la reemplaza, hasta cuál (`hasta`). Con `fill` es un recorte; sin él,
 * una línea del color `linea`.
 */
export type Capa = {
  d: string;
  fill?: string;
  linea?: string;
  width?: number;
  desde?: number;
  hasta?: number;
  anima?: Movimiento;
  /** Turno en que empieza a moverse, para que las capas iguales no vayan al parejo. */
  retraso?: number;
  /** Un brillo o una luz: va sin contorno de tinta. */
  luz?: boolean;
  opacidad?: number;
};

// Los colores del arte. Son los de la fiesta, sin símbolos de ningún lugar
// (punto 17 de la revisión de la alpha): un disfraz de temporada puede
// cambiarlos aquí sin tocar las formas.
export const TINTA = "#1a1430";
export const PAPEL = "#fff4e4";
export const TENUE = "#c4b9dd";
export const ORO = "#ffb52e";
export const ORO_CLARO = "#ffd97a";
export const NARANJA = "#ff8a3c";
export const FUEGO = "#e0662a";
export const ROSA = "#ff5fa8";
export const ROSA_CLARO = "#ffa3cb";
export const TURQUESA = "#2fd6c3";
export const AGUA = "#58b8ff";
export const LILA = "#b794ff";
export const MORADO = "#7d5fd6";
export const LIMA = "#bde84a";
export const VERDE = "#3f9a56";
export const TIERRA = "#c9803f";
export const MADERA = "#9a5a2c";
export const PIEDRA = "#9a8fc2";
export const PIEDRA_CLARA = "#c9c0e6";
export const ACERO = "#6f66a3";
export const CREMA = "#f3dcae";

const r1 = (n: number) => Math.round(n * 10) / 10;

export const circulo = (x: number, y: number, r: number) =>
  `M${r1(x - r)} ${r1(y)}a${r} ${r} 0 1 0 ${r1(2 * r)} 0a${r} ${r} 0 1 0 ${r1(-2 * r)} 0Z`;
export const elipse = (x: number, y: number, rx: number, ry: number) =>
  `M${r1(x - rx)} ${r1(y)}a${rx} ${ry} 0 1 0 ${r1(2 * rx)} 0a${rx} ${ry} 0 1 0 ${r1(-2 * rx)} 0Z`;
export const caja = (x: number, y: number, w: number, h: number) => `M${r1(x)} ${r1(y)}h${r1(w)}v${r1(h)}h${r1(-w)}Z`;
/** Una caja de esquinas redondas. */
export const redonda = (x: number, y: number, w: number, h: number, r: number) =>
  `M${r1(x + r)} ${r1(y)}h${r1(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${r1(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${r1(2 * r - w)}a${r} ${r} 0 0 1 ${-r} ${-r}v${r1(2 * r - h)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
/** Un polígono cerrado por sus puntos. */
export const poli = (...p: [number, number][]) => p.map(([x, y], i) => `${i ? "L" : "M"}${r1(x)} ${r1(y)}`).join("") + "Z";
/** Una línea quebrada, abierta. */
export const linea = (...p: [number, number][]) => p.map(([x, y], i) => `${i ? "L" : "M"}${r1(x)} ${r1(y)}`).join("");
/** Una estrella o una melena: `n` puntas entre dos radios. `giro` la voltea, en vueltas de punta. */
export const puntas = (x: number, y: number, n: number, fuera: number, dentro: number, giro = 0) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (Math.PI * (i + giro)) / n - Math.PI / 2;
    const r = i % 2 ? dentro : fuera;
    return `${i ? "L" : "M"}${r1(x + r * Math.cos(a))} ${r1(y + r * Math.sin(a))}`;
  }).join("") + "Z";
/** Un destello de cuatro puntas. */
export const destello = (x: number, y: number, r: number) => puntas(x, y, 4, r, r * 0.3);
/** Una gota que cae, con la punta arriba. */
export const gota = (x: number, y: number, r: number) =>
  `M${r1(x)} ${r1(y - r * 1.7)}Q${r1(x + r * 1.2)} ${r1(y - r * 0.2)} ${r1(x + r)} ${r1(y)}a${r} ${r} 0 1 1 ${r1(-2 * r)} 0Q${r1(x - r * 1.2)} ${r1(y - r * 0.2)} ${r1(x)} ${r1(y - r * 1.7)}Z`;
/** Un corazón pequeño, centrado. */
export const corazon = (x: number, y: number, r: number) =>
  `M${r1(x)} ${r1(y + r)}L${r1(x - r)} ${r1(y - r * 0.1)}a${r1(r * 0.55)} ${r1(r * 0.55)} 0 0 1 ${r1(r)} ${r1(-r * 0.5)}a${r1(r * 0.55)} ${r1(r * 0.55)} 0 0 1 ${r1(r)} ${r1(r * 0.5)}Z`;
/** Una nota de música: la cabeza y su plica, con banderita. */
export const nota = (x: number, y: number) =>
  elipse(x, y, 2.3, 1.8) + `M${r1(x + 2.1)} ${r1(y)}V${r1(y - 8)}L${r1(x + 6)} ${r1(y - 6.4)}V${r1(y - 4.4)}L${r1(x + 2.1)} ${r1(y - 6)}Z`;
/** Un banderín en su asta: el asta va aparte, como línea. */
export const banderin = (x: number, y: number, largo = 10, alto = 6) =>
  `M${r1(x)} ${r1(y)}L${r1(x + largo)} ${r1(y + alto / 2)}L${r1(x)} ${r1(y + alto)}Z`;
/** Gira unos puntos alrededor de un centro, en grados. */
export function gira(p: [number, number][], grados: number, ox: number, oy: number): [number, number][] {
  const a = (grados * Math.PI) / 180;
  const c = Math.cos(a), s = Math.sin(a);
  return p.map(([x, y]) => [ox + (x - ox) * c - (y - oy) * s, oy + (x - ox) * s + (y - oy) * c]);
}
/** Una nube de tres bolas. Todo en círculos: así ninguna forma le abre un hueco a otra. */
export const nube = (x: number, y: number, s = 1) =>
  circulo(x, y, 3.2 * s) + circulo(x + 4 * s, y - 1.8 * s, 3.9 * s) + circulo(x + 8.4 * s, y, 3 * s) + elipse(x + 4.2 * s, y + 1.2 * s, 5.4 * s, 2 * s);
