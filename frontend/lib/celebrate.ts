// Celebración del voto: papel picado y una fanfarria corta, sin librerías.
// `power` va de 1 (voto gratis) hacia arriba: más papel y más notas.

const COLORS = ["#ff4d6d", "#ffb703", "#06d6a0", "#118ab2", "#8338ec", "#ff006e", "#8ac926"];

function reducedMotion(): boolean {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

export function soundEnabled(): boolean {
  return localStorage.getItem("vr-sound") !== "off";
}
export function setSoundEnabled(on: boolean) {
  localStorage.setItem("vr-sound", on ? "on" : "off");
}

function fanfare(power: number) {
  if (!soundEnabled()) return;
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  const ctx = new Ctx();
  // Arpegio mayor ascendente; los votos con más peso suman notas.
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5].slice(0, Math.min(5, 2 + power));
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    const t = ctx.currentTime + i * 0.12;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.4);
  });
  setTimeout(() => ctx.close(), 1500);
}

function confetti(power: number) {
  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, {
    position: "fixed", inset: "0", width: "100vw", height: "100vh",
    pointerEvents: "none", zIndex: "9999",
  });
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d")!;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  ctx.scale(dpr, dpr);

  const count = Math.min(600, 80 * power);
  const bursts = power >= 3 ? [0.2, 0.5, 0.8] : [0.5];
  const pieces = Array.from({ length: count }, (_, i) => {
    const originX = innerWidth * bursts[i % bursts.length];
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
    const speed = 6 + Math.random() * 8 + power;
    return {
      x: originX, y: innerHeight * 0.85,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      w: 6 + Math.random() * 6, h: 4 + Math.random() * 8,
      rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    };
  });

  const start = performance.now();
  const duration = 2200 + power * 400;
  function frame(now: number) {
    const t = now - start;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.globalAlpha = Math.max(0, 1 - t / duration);
    for (const p of pieces) {
      p.vy += 0.25; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 2)));
      ctx.restore();
    }
    if (t < duration) requestAnimationFrame(frame);
    else canvas.remove();
  }
  requestAnimationFrame(frame);
}

/** Celebra un voto. `power` crece con el peso del voto. */
export function celebrate(power = 1) {
  fanfare(power);
  if (!reducedMotion()) confetti(power);
}

/** Peso de la celebración según los drops pagados: 1 para el voto gratis. */
export function powerForDrops(drops: number, unitDrops: number): number {
  if (drops <= 1) return 1;
  return 1 + Math.round(Math.sqrt(drops / Math.max(1, unitDrops)));
}
