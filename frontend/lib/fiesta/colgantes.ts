// Los colgantes de cada disfraz (lib/guirnaldas.ts), dibujados en un lienzo:
// así la guirnalda que baja en la fiesta del voto y la del teatro son las
// mismas que cuelgan sobre el título de la página (docs/DISFRACES.md, 5).
// Decisión del 23 de diciembre de 2026: la guirnalda cambia con el disfraz.
//
// Con Verbena no pasa por aquí: quien la cuelga dibuja su papel picado de
// siempre, y `colgantesDe` contesta null.
import type { IdDeDisfraz } from "../disfraces.ts";
import { GUIRNALDAS, type Colgante, type Guirnalda } from "../guirnaldas.ts";

/** La caja en que está trazado cada colgante. */
export const CAJA = { ancho: 56, alto: 60 } as const;

/** La guirnalda de un disfraz para el lienzo; null con Verbena, que lleva papel picado. */
export const colgantesDe = (disfraz: IdDeDisfraz): Guirnalda | null => (disfraz === "verbena" ? null : GUIRNALDAS[disfraz]);

const trazados = new Map<string, Path2D>();
function trazado(d: string): Path2D {
  let p = trazados.get(d);
  if (!p) trazados.set(d, (p = new Path2D(d)));
  return p;
}

/** Cómo está el colgante `i` en el segundo `t`: cuánto gira, cuánto sube y qué tan encendido. */
export function gestoEn(gesto: Guirnalda["gesto"], t: number, i: number): { giro: number; sube: number; luz: number } {
  if (gesto === "titilar") {
    // Despacio y sin apagarse nunca: una vuelta cada cuatro segundos, lejos de ser un destello.
    return { giro: Math.sin(t * 1.2 + i) * 0.03, sube: 0, luz: 0.85 + 0.15 * Math.sin(t * 1.6 + i * 2.1) };
  }
  if (gesto === "flotar") return { giro: Math.sin(t * 1.6 + i * 1.3) * 0.05, sube: Math.sin(t * 1.4 + i * 1.7) * 1.6, luz: 1 };
  return { giro: Math.sin(t * 2.4 + i * 1.3) * 0.07, sube: 0, luz: 1 };
}

/** Un colgante con el hilo en el origen, `ancho` de lado a lado. */
export function pintaColgante(ctx: CanvasRenderingContext2D, capas: Colgante, ancho: number) {
  const k = ancho / CAJA.ancho;
  ctx.save();
  ctx.scale(k, k);
  ctx.translate(-CAJA.ancho / 2, 0);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const alfa = ctx.globalAlpha;
  for (const c of capas) {
    ctx.globalAlpha = alfa * (c.alfa ?? 1);
    if (c.trazo) {
      ctx.strokeStyle = c.color;
      ctx.lineWidth = c.trazo;
      ctx.stroke(trazado(c.d));
    } else {
      ctx.fillStyle = c.color;
      ctx.fill(trazado(c.d), c.recortes ? "evenodd" : "nonzero");
    }
  }
  ctx.restore();
}

/** El colgante número `i` de una guirnalda, con su gesto, en el segundo `t`. */
export function pintaEnElHilo(ctx: CanvasRenderingContext2D, g: Guirnalda, i: number, t: number, ancho: number) {
  const { giro, sube, luz } = gestoEn(g.gesto, t, i);
  ctx.save();
  ctx.rotate(giro);
  ctx.translate(0, (sube * ancho) / CAJA.ancho);
  ctx.globalAlpha *= luz;
  pintaColgante(ctx, g.colgantes[i % g.colgantes.length], ancho);
  ctx.restore();
}
