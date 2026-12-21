// Toca la música de las fiestas por hitos: las voces de la identidad (marimba,
// palmas y sonaja) y las que suma la gran piñata (bombo, caja, pulso, campana,
// cascabel y subida), todo sintetizado con Web Audio. Nada sube el volumen:
// un compresor le pone tope a la suma.

export type Nota = { voz: string; freq: number; at: number; gan: number; dur: number; hasta?: number };

type Banda = { ctx: AudioContext; salida: AudioNode; ruido: AudioBuffer };
let banda: Banda | null = null;

function abre(): Banda | null {
  if (!banda) {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    const ctx = new Ctx();
    const tope = ctx.createDynamicsCompressor();
    tope.threshold.value = -14;
    tope.ratio.value = 4;
    const salida = ctx.createGain();
    salida.gain.value = 0.8;
    salida.connect(tope);
    tope.connect(ctx.destination);
    const ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const datos = ruido.getChannelData(0);
    for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;
    banda = { ctx, salida, ruido };
  }
  if (banda.ctx.state === "suspended") void banda.ctx.resume();
  return banda;
}

const audible = (g: number) => Math.max(0.0002, g);

function tono(b: Banda, a: AudioNode, tipo: OscillatorType, freq: number, t: number, pico: number, largo: number, corte?: number, cae?: number) {
  const o = b.ctx.createOscillator();
  const g = b.ctx.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(freq, t);
  if (cae) o.frequency.exponentialRampToValueAtTime(cae, t + 0.09);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(audible(pico), t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + largo);
  if (corte) {
    const f = b.ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = corte;
    o.connect(f).connect(g);
  } else o.connect(g);
  g.connect(a);
  o.start(t);
  o.stop(t + largo + 0.05);
}

function soplo(b: Banda, a: AudioNode, tipo: BiquadFilterType, freq: number, q: number, t: number, pico: number, largo: number, hasta?: number) {
  const s = b.ctx.createBufferSource();
  const f = b.ctx.createBiquadFilter();
  const g = b.ctx.createGain();
  s.buffer = b.ruido;
  f.type = tipo;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (hasta) {
    // La subida: un soplo que se afina hacia arriba y crece.
    f.frequency.exponentialRampToValueAtTime(hasta, t + largo);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(audible(pico), t + largo);
    g.gain.linearRampToValueAtTime(0.0001, t + largo + 0.03);
  } else {
    g.gain.setValueAtTime(audible(pico), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + largo);
  }
  s.connect(f).connect(g).connect(a);
  s.start(t, hasta ? 0 : Math.random() * 0.5, largo + 0.05);
}

const VOCES: Record<string, (b: Banda, a: AudioNode, n: Nota, t: number) => void> = {
  marimba(b, a, n, t) {
    tono(b, a, "sine", n.freq, t, n.gan, n.dur);
    tono(b, a, "sine", n.freq * 4, t, n.gan * 0.3, 0.07);
    soplo(b, a, "bandpass", 2500, 1, t, n.gan * 0.4, 0.015);
  },
  palma: (b, a, n, t) => [0, 0.012, 0.026].forEach((d) => soplo(b, a, "bandpass", n.freq, 1.2, t + d, n.gan, n.dur)),
  sonaja: (b, a, n, t) => soplo(b, a, "highpass", n.freq, 0.7, t, n.gan, n.dur),
  bombo(b, a, n, t) {
    tono(b, a, "sine", n.freq, t, n.gan, n.dur, undefined, 45);
    soplo(b, a, "bandpass", 900, 1, t, n.gan * 0.25, 0.012);
  },
  caja(b, a, n, t) {
    soplo(b, a, "highpass", n.freq, 0.7, t, n.gan, n.dur);
    tono(b, a, "sine", 190, t, n.gan * 0.5, 0.06);
  },
  pulso: (b, a, n, t) => tono(b, a, "square", n.freq, t, n.gan * 0.45, n.dur, Math.min(5000, n.freq * 7)),
  campana(b, a, n, t) {
    tono(b, a, "sine", n.freq, t, n.gan, n.dur);
    tono(b, a, "sine", Math.min(15000, n.freq * 2.76), t, n.gan * 0.3, n.dur * 0.55);
    tono(b, a, "sine", Math.min(15000, n.freq * 5.4), t, n.gan * 0.12, n.dur * 0.3);
  },
  cascabel(b, a, n, t) {
    [0, 0.03, 0.065].forEach((d, i) => soplo(b, a, "highpass", n.freq, 0.7, t + d, n.gan * (1 - i * 0.25), n.dur));
    tono(b, a, "sine", 6271.93, t, n.gan * 0.3, 0.07);
  },
  subida: (b, a, n, t) => soplo(b, a, "bandpass", n.freq, 1.4, t, n.gan, n.dur, n.hasta ?? n.freq * 8),
  trueno(b, a, n, t) {
    soplo(b, a, "lowpass", n.freq * 2.4, 0.8, t, n.gan * 2, n.dur);
    tono(b, a, "sine", n.freq * 0.5, t, n.gan, n.dur * 0.7);
  },
};

/** Las voces que este reproductor sabe tocar. */
export const VOCES_CONOCIDAS: readonly string[] = Object.keys(VOCES);

/**
 * Empieza a tocar una partitura. Las notas se agendan de a poco con `sigue`
 * (se le dice en qué segundo va la fiesta), así callarla es inmediato.
 */
export function empiezaMusica(notas: readonly Nota[]): { sigue(t: number): void; calla(): void } | null {
  const b = abre();
  if (!b) return null;
  const orden = [...notas].sort((x, y) => x.at - y.at);
  const voz = b.ctx.createGain();
  voz.connect(b.salida);
  const inicio = b.ctx.currentTime + 0.08;
  let i = 0;
  return {
    sigue(t) {
      while (i < orden.length && orden[i].at < t + 0.6) {
        const n = orden[i++];
        VOCES[n.voz]?.(b, voz, n, Math.max(b.ctx.currentTime, inicio + n.at));
      }
    },
    calla() {
      voz.gain.setTargetAtTime(0, b.ctx.currentTime, 0.03);
      setTimeout(() => voz.disconnect(), 250);
    },
  };
}
