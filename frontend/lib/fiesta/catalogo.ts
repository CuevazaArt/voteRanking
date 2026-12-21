// El catálogo de premios que brotan de las piñatas: cada dibujo se pinta una
// vez, en una cuadrícula, y el motor lo estampa cuantas veces haga falta.
import type { Catalogo } from "./motor.ts";

/** Un premio: su dibujo en papel recortado, centrado en (0, 0) y dentro de un radio `r`. */
export type Pieza = {
  id: string;
  /** 1 común, 2 raro, 3 joya: decide su tamaño y qué tan seguido sale. */
  valor: number;
  peso?: number;
  /** Gira como moneda, enseñando el canto. */
  voltea?: boolean;
  dibuja(ctx: CanvasRenderingContext2D, r: number, variante: number): void;
};

/** Cuántas versiones de color guarda cada pieza (doce da para dos, tres, cuatro y seis colores). */
export const VARIANTES = 12;
const LADO = 96;

/** Las celdas de las piezas de un valor, con su peso, para una ráfaga. */
export function celdasDe(piezas: readonly Pieza[], valor: number): { celda: number; peso: number; voltea?: boolean }[] {
  return piezas.flatMap((p, fila) => (p.valor !== valor ? [] : Array.from({ length: VARIANTES }, (_, v) => ({
    celda: fila * VARIANTES + v, peso: (p.peso ?? 1) / VARIANTES, voltea: p.voltea,
  }))));
}

const PAPEL = "#fff4e4";
const NOCHE = "#251d45";

/** La roseta y el disco claro que llevan detrás las joyas. */
function roseta(ctx: CanvasRenderingContext2D, r: number) {
  ctx.fillStyle = PAPEL;
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i / 8) * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(0, -r); ctx.lineTo(r * 0.1, -r * 0.78); ctx.lineTo(0, -r * 0.55); ctx.lineTo(-r * 0.1, -r * 0.78);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = NOCHE;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2); ctx.fill();
}

type Lienzo = HTMLCanvasElement;
const lienzoNuevo = (ancho: number, alto: number): Lienzo => {
  const c = document.createElement("canvas");
  c.width = ancho;
  c.height = alto;
  return c;
};

/** Pinta el catálogo: una fila por pieza y una columna por variante. */
export function pintaCatalogo(piezas: readonly Pieza[], crea: (ancho: number, alto: number) => Lienzo = lienzoNuevo): Catalogo | null {
  const imagen = crea(LADO * VARIANTES, LADO * Math.max(1, piezas.length));
  const ctx = imagen.getContext("2d");
  if (!ctx) return null;
  piezas.forEach((p, fila) => {
    for (let v = 0; v < VARIANTES; v++) {
      ctx.save();
      ctx.translate((v + 0.5) * LADO, (fila + 0.5) * LADO);
      const r = LADO * 0.47;
      if (p.valor === 3) roseta(ctx, r);
      p.dibuja(ctx, p.valor === 3 ? r * 0.42 : r * 0.88, v);
      ctx.restore();
    }
  });
  return { imagen, columnas: VARIANTES, filas: Math.max(1, piezas.length) };
}
