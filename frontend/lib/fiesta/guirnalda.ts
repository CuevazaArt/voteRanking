// La guirnalda que baja con las fiestas de la página (docs/IDENTIDAD.md):
// lleva los adornos del disfraz puesto (docs/DISFRACES.md) y, con Verbena, su
// papel picado. Nació en lib/celebrate.ts.
import type { IdDeDisfraz } from "../disfraces.ts";
import { colgantesDe, pintaEnElHilo } from "./colgantes.ts";
import { PAPELES } from "./piezas.ts";

/** Una banderita de papel picado: orilla en ondas y recortes que dejan ver el fondo. */
function flag(ctx: CanvasRenderingContext2D, w: number, h: number, color: string) {
  const body = h * 0.84;
  const waves = 4;
  const r = w / (waves * 2);
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.lineTo(w / 2, 0);
  ctx.lineTo(w / 2, body);
  for (let i = 0; i < waves; i++) {
    ctx.arc(w / 2 - r - i * 2 * r, body, r, 0, Math.PI, false);
  }
  ctx.closePath();
  // Recortes: un rombo al centro, dos hileras de puntos y cuatro pétalos.
  const hole = (x: number, y: number, radius: number) => {
    ctx.moveTo(x + radius, y);
    ctx.arc(x, y, radius, 0, Math.PI * 2);
  };
  const d = w * 0.16;
  const cy = body * 0.52;
  ctx.moveTo(0, cy - d); ctx.lineTo(d, cy); ctx.lineTo(0, cy + d); ctx.lineTo(-d, cy); ctx.closePath();
  for (const x of [-0.3, -0.1, 0.1, 0.3]) {
    hole(w * x, body * 0.14, w * 0.035);
    hole(w * x, body * 0.9, w * 0.035);
  }
  for (const [x, y] of [[-0.3, 0.36], [0.3, 0.36], [-0.3, 0.68], [0.3, 0.68]]) {
    hole(w * x, body * y, w * 0.06);
  }
  ctx.fillStyle = color;
  ctx.fill("evenodd");
}

/** La guirnalda: cae desde arriba, se mece y se desvanece. `t` y `duration`, en milisegundos. */
export function drawGarland(ctx: CanvasRenderingContext2D, t: number, duration: number, width: number, disfraz: IdDeDisfraz) {
  const otra = colgantesDe(disfraz);
  const count = Math.max(5, Math.min(12, Math.floor(width / 96)));
  const gap = width / count;
  const w = Math.min(96, gap * 0.82);
  const h = w * 1.05;
  const drop = Math.min(1, t / 520);
  const eased = 1 - (1 - drop) ** 3;
  const offset = (eased - 1) * (h + 80);
  const alpha = Math.max(0, Math.min(1, (duration - t) / 600));
  const sag = Math.min(54, width * 0.06);
  const y = (x: number) => 14 + sag * 4 * (x / width) * (1 - x / width);

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(0, offset);
  ctx.strokeStyle = "rgba(255, 244, 228, 0.75)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= width; x += 16) ctx.lineTo(x, y(x));
  ctx.lineTo(width, y(width));
  ctx.stroke();
  for (let i = 0; i < count; i++) {
    const x = gap * (i + 0.5);
    ctx.save();
    ctx.translate(x, y(x));
    if (otra) pintaEnElHilo(ctx, otra, i, t / 1000, w);
    else {
      ctx.rotate(Math.sin(t / 420 + i * 1.3) * 0.07);
      flag(ctx, w, h, PAPELES[i % PAPELES.length]);
    }
    ctx.restore();
  }
  ctx.restore();
}
