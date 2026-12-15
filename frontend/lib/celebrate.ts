// La fiesta del voto, en dos tiempos (docs/DISENO.md, sección 4):
//   1. Al firmar: un destello corto. El voto va en camino.
//   2. Al confirmarse en la cadena: la fiesta grande, con una guirnalda de
//      papel picado, confeti y la fanfarria.
// También da las gracias por un apoyo al proyecto (docs/APOYO.md).
// `power` va de 1 (voto gratis) hacia arriba: más papel, más notas, más rato.
// Con las animaciones en pausa (por el botón de la cabecera o por "reducir
// movimiento" del sistema) no se anima nada: quedan el sonido, si está
// encendido, y el sello fijo que muestra la página. Solo se dibuja en un
// canvas encima de todo, sin tocar el contenido, y nada de aquí bloquea los toques.
import { alCambiarAnimaciones, animacionesEnPausa } from "./animaciones";
import { fanfare, farewell, signedSound, thanks } from "./sound";
import { PAPELES } from "./verbena";

export { setSoundEnabled, soundEnabled } from "./sound";

// El papel de la fiesta, con los colores de la identidad (lib/verbena.ts).
const COLORS = PAPELES;

const reducedMotion = animacionesEnPausa;

/** Una vibración corta en el celular. Cuenta como movimiento: se omite con las animaciones en pausa. */
function haptic(pattern: number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Sin vibración: no pasa nada.
  }
}

type Draw = (ctx: CanvasRenderingContext2D, t: number, width: number, height: number) => void;

/** Un canvas a pantalla completa que se dibuja `duration` ms y se quita solo. */
function stage(duration: number, draw: Draw) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed", inset: "0", width: "100vw", height: "100vh",
    pointerEvents: "none", zIndex: "9999",
  });
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas.remove();
  const dpr = window.devicePixelRatio || 1;
  const width = innerWidth;
  const height = innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);
  const start = performance.now();
  // Si la persona pausa las animaciones a media fiesta, el papel se va en ese momento.
  let stopped = false;
  const forget = alCambiarAnimaciones(() => { stopped = animacionesEnPausa(); });
  function frame(now: number) {
    const t = now - start;
    ctx!.clearRect(0, 0, width, height);
    if (!stopped && t < duration) {
      draw(ctx!, t, width, height);
      requestAnimationFrame(frame);
    } else {
      forget();
      canvas.remove();
    }
  }
  requestAnimationFrame(frame);
}

type Piece = { x: number; y: number; vx: number; vy: number; w: number; h: number; rot: number; vr: number; color: string };

function pieces(count: number, origins: number[], speed: number, width: number, height: number): Piece[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
    const v = speed * (0.6 + Math.random() * 0.8);
    return {
      x: width * origins[i % origins.length], y: height * 0.88,
      vx: Math.cos(angle) * v, vy: Math.sin(angle) * v,
      w: 6 + Math.random() * 6, h: 4 + Math.random() * 8,
      rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    };
  });
}

function drawPieces(ctx: CanvasRenderingContext2D, list: Piece[], alpha: number) {
  ctx.globalAlpha = alpha;
  for (const p of list) {
    p.vy += 0.25; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 2)));
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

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

/** La guirnalda: cae desde arriba, se mece y se desvanece. */
function drawGarland(ctx: CanvasRenderingContext2D, t: number, duration: number, width: number) {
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
  ctx.globalAlpha = alpha;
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
    ctx.rotate(Math.sin(t / 420 + i * 1.3) * 0.07);
    flag(ctx, w, h, COLORS[i % COLORS.length]);
    ctx.restore();
  }
  ctx.restore();
}

/** Primer tiempo: el voto quedó firmado y va en camino. Corto y ligero. */
export function celebrateSigned(power = 1) {
  signedSound();
  if (reducedMotion()) return;
  haptic([20]);
  const duration = 1300;
  let list: Piece[] | null = null;
  stage(duration, (ctx, t, width, height) => {
    const current = (list ??= pieces(Math.min(90, 30 + 10 * power), [0.5], 9, width, height));
    drawPieces(ctx, current, Math.max(0, 1 - t / duration));
  });
}

/** Segundo tiempo: la cadena confirmó el voto. La fiesta grande. */
export function celebrateConfirmed(power = 1) {
  fanfare(power + 1);
  if (reducedMotion()) return;
  haptic(power >= 3 ? [30, 50, 30, 50, 90] : [30, 50, 60]);
  const duration = Math.min(5200, 2800 + power * 400);
  const origins = power >= 3 ? [0.2, 0.5, 0.8] : [0.35, 0.65];
  let list: Piece[] | null = null;
  stage(duration, (ctx, t, width, height) => {
    const current = (list ??= pieces(Math.min(600, 110 * (power + 1)), origins, 12 + Math.min(6, power), width, height));
    drawGarland(ctx, t, duration, width);
    drawPieces(ctx, current, Math.max(0, 1 - t / duration));
  });
}

/**
 * Las gracias por un apoyo al proyecto (docs/APOYO.md): baja la guirnalda y
 * el papel salta desde las dos orillas, como un aplauso. `power` va
 * de 1 a 5 según el monto: más papel y un poco más de rato, nunca más ruido.
 */
export function celebrateSupport(power = 1) {
  const fuerza = Math.max(1, Math.min(5, Math.floor(power)));
  thanks(fuerza);
  if (reducedMotion()) return;
  haptic(fuerza >= 3 ? [25, 40, 25, 40, 70] : [25, 40, 50]);
  const duration = 3000 + fuerza * 300;
  let list: Piece[] | null = null;
  stage(duration, (ctx, t, width, height) => {
    const current = (list ??= pieces(120 + 60 * fuerza, [0.12, 0.88], 12, width, height));
    drawGarland(ctx, t, duration, width);
    drawPieces(ctx, current, Math.max(0, 1 - t / duration));
  });
}

/** Papel que cae despacio desde arriba, meciéndose: el de la despedida. */
function drawFalling(ctx: CanvasRenderingContext2D, list: Piece[], t: number, alpha: number) {
  ctx.globalAlpha = alpha;
  for (const p of list) {
    p.y += p.vy; p.x += p.vx + Math.sin(t / 600 + p.rot) * 0.6; p.rot += p.vr;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 2)));
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

/**
 * La fiesta de despedida de un tema que dejó el ranking general
 * (docs/IDENTIDAD.md): la guirnalda baja una última vez y el papel cae
 * despacio, sin estallar, mientras la marimba baja la escala.
 */
export function celebrateFarewell() {
  farewell();
  if (reducedMotion()) return;
  haptic([40]);
  const duration = 5600;
  let list: Piece[] | null = null;
  stage(duration, (ctx, t, width, height) => {
    const current = (list ??= Array.from({ length: Math.min(90, Math.round(width / 9)) }, () => ({
      x: Math.random() * width, y: -Math.random() * height * 0.9,
      vx: (Math.random() - 0.5) * 0.4, vy: 1.1 + Math.random() * 1.3,
      w: 6 + Math.random() * 6, h: 4 + Math.random() * 8,
      rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.08,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    })));
    drawGarland(ctx, t, duration, width);
    drawFalling(ctx, current, t, Math.max(0, Math.min(1, (duration - t) / 1200)));
  });
}

/** Celebra un voto de una sola vez (la prueba de la portada). */
export function celebrate(power = 1) {
  celebrateConfirmed(power);
}

/** Peso de la celebración según los drops pagados: 1 para el voto gratis. */
export function powerForDrops(drops: number, unitDrops: number): number {
  if (drops <= 1) return 1;
  return 1 + Math.round(Math.sqrt(drops / Math.max(1, unitDrops)));
}
