// El emblema de papel picado: lo que la web muestra de un postulado mientras
// no tenga imagen propia (docs/IDENTIDAD.md). Es la misma hoja de papel de las
// imágenes (herramientas/imagenes/lienzo.py), con una roseta recortada que
// sale del slug: el mismo postulado siempre lleva el mismo emblema.

/** El contorno de la hoja: esquinas redondas arriba y cinco ondas abajo. Caja de 240 × 240. */
export const HOJA =
  "M10 18Q10 8 20 8H220Q230 8 230 18V214A22 22 0 0 1 186 214A22 22 0 0 1 142 214A22 22 0 0 1 98 214A22 22 0 0 1 54 214A22 22 0 0 1 10 214Z";

export const FORMAS = ["petalo", "rombo", "gota"] as const;
export const CENTROS = ["circulo", "rombo", "flor"] as const;

export interface Emblema {
  /** Cuántos pétalos tiene la roseta: de 6 a 10. */
  petalos: number;
  forma: (typeof FORMAS)[number];
  centro: (typeof CENTROS)[number];
  /** Cuántos puntos lleva el anillo de afuera. */
  anillo: number;
  /** Giro de la roseta, en grados. */
  giro: number;
}

const CX = 120;
const CY = 110;

function semilla(slug: string): number {
  let h = 2166136261;
  for (let i = 0; i < slug.length; i++) h = Math.imul(h ^ slug.charCodeAt(i), 16777619) >>> 0;
  return h;
}

/** El emblema que le toca a un slug. */
export function emblema(slug: string): Emblema {
  const h = semilla(slug);
  const petalos = 6 + (h % 5);
  return {
    petalos,
    forma: FORMAS[(h >>> 4) % FORMAS.length],
    centro: CENTROS[(h >>> 8) % CENTROS.length],
    anillo: (h >>> 12) % 2 ? petalos * 2 : petalos,
    giro: (h >>> 16) % 2 ? 180 / petalos : 0,
  };
}

const n = (valor: number) => String(Math.round(valor * 10) / 10);

function punto(distancia: number, grados: number, desvio = 0): [number, number] {
  const a = ((grados - 90) * Math.PI) / 180;
  return [CX + distancia * Math.cos(a) - desvio * Math.sin(a), CY + distancia * Math.sin(a) + desvio * Math.cos(a)];
}

const en = (p: [number, number]) => `${n(p[0])} ${n(p[1])}`;

function circulo(x: number, y: number, r: number): string {
  return `M${n(x + r)} ${n(y)}A${n(r)} ${n(r)} 0 1 0 ${n(x - r)} ${n(y)}A${n(r)} ${n(r)} 0 1 0 ${n(x + r)} ${n(y)}Z`;
}

function rombo(x: number, y: number, r: number): string {
  return `M${n(x)} ${n(y - r)}L${n(x + r)} ${n(y)}L${n(x)} ${n(y + r)}L${n(x - r)} ${n(y)}Z`;
}

/** Los recortes del marco, iguales a los de las imágenes propias. */
function marco(): string {
  let d = "";
  for (const [x, y] of [[32, 30], [208, 30], [30, 190], [210, 190]]) {
    d += circulo(x, y, 4);
    for (const [dx, dy] of [[0, -9], [9, 0], [0, 9], [-9, 0]]) d += circulo(x + dx, y + dy, 3);
  }
  for (const x of [76, 164]) d += rombo(x, 21, 6);
  for (const x of [21.5, 218.5]) d += rombo(x, 110, 6);
  for (let i = 0; i < 5; i++) d += circulo(10 + (2 * i + 1) * 22, 219, 5);
  return d;
}

/**
 * Los recortes del emblema, como un camino SVG para pintar junto con HOJA y
 * la regla "evenodd": por ellos se ve el fondo.
 */
export function recortes(e: Emblema): string {
  let d = marco();
  const paso = 360 / e.petalos;
  const ancho = Math.min(15, (2 * Math.PI * 42) / e.petalos / 2.6);
  for (let i = 0; i < e.petalos; i++) {
    const g = e.giro + i * paso;
    const base = punto(22, g);
    const punta = punto(64, g);
    if (e.forma === "rombo") {
      d += `M${en(base)}L${en(punto(46, g, ancho))}L${en(punta)}L${en(punto(46, g, -ancho))}Z`;
    } else {
      const panza = e.forma === "gota" ? 54 : 43;
      d += `M${en(base)}Q${en(punto(panza, g, ancho * 1.7))} ${en(punta)}Q${en(punto(panza, g, -ancho * 1.7))} ${en(base)}Z`;
    }
  }
  if (e.centro === "circulo") d += circulo(CX, CY, 11);
  else if (e.centro === "rombo") d += rombo(CX, CY, 13);
  else {
    d += circulo(CX, CY, 5);
    for (let i = 0; i < 6; i++) d += circulo(...punto(11, i * 60), 3.6);
  }
  const giroDelAnillo = e.giro + (e.anillo === e.petalos ? paso / 2 : paso / 4);
  for (let i = 0; i < e.anillo; i++) d += circulo(...punto(77, giroDelAnillo + (i * 360) / e.anillo), e.anillo > 10 ? 3.2 : 4.4);
  return d;
}
