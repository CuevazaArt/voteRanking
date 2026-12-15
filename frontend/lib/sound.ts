// Sonido de voteRanking: todo se sintetiza en el navegador con Web Audio,
// así no hay archivos de audio que licenciar. Dos ajustes, guardados en el
// navegador de cada quien:
//  - "vr-sound": la fanfarria al votar. Encendida por omisión, con un botón visible.
//  - "vr-sound-ui": sonidos cortos de la interfaz. Apagados por omisión.
// La voz es la de la identidad "Verbena" (docs/IDENTIDAD.md): marimba, palmas
// y sonaja en sol mayor. Si un día hay sonidos grabados, se registran con
// `loadSample` y suenan en lugar de los sintetizados, sin cambiar a quien los usa.

export type Cue = "tap" | "switch" | "rise" | "fall";
/** Los sonidos que pueden venir de un archivo: los dos tiempos del voto, los de la interfaz, la despedida y las gracias. */
export type SoundName = "signed" | "confirmed" | Cue | "tick" | "farewell" | "thanks";

/**
 * Las voces de la identidad "Verbena" (docs/IDENTIDAD.md): una marimba de
 * madera, palmas y una sonaja. Sin voz, la nota suena con su onda tal cual.
 */
export type Voice = "marimba" | "palma" | "sonaja";

export interface Note {
  /** Frecuencia en Hz. En palmas y sonaja no hay nota: es el color del ruido. */
  freq: number;
  /** Cuándo suena, en segundos desde ahora. */
  at: number;
  /** Cuánto dura, en segundos. */
  length: number;
  /** Volumen máximo, de 0 a 1. */
  gain: number;
  wave: OscillatorType;
  voice?: Voice;
}

const SOUND_KEY = "vr-sound";
const UI_KEY = "vr-sound-ui";
const CHANGE_EVENT = "vr-sound-change";

// Sol mayor, la tonalidad de la fiesta: alegre y sin choques entre notas.
const SOL4 = 392, LA4 = 440, SI4 = 493.88, DO5 = 523.25, RE5 = 587.33, MI5 = 659.25, FA5 = 739.99;
const SOL5 = 783.99, LA5 = 880, SI5 = 987.77, DO6 = 1046.5, RE6 = 1174.66;

// La marimba canta en terceras paralelas, como en una marimba de verdad
// tocada a cuatro manos.
const TERCERAS: [number, number][] = [[SOL4, SI4], [SI4, RE5], [RE5, SOL5], [SOL5, SI5], [SI5, RE6]];
/** Una corchea del compás de 6/8 de la fiesta, en segundos. */
const CORCHEA = 0.12;

const marimba = (freq: number, at: number, gain: number, length = 0.42): Note =>
  ({ freq, at, length, gain, wave: "sine", voice: "marimba" });
const palma = (at: number, gain = 0.16): Note => ({ freq: 1500, at, length: 0.09, gain, wave: "sine", voice: "palma" });
const sonaja = (at: number, gain = 0.07): Note => ({ freq: 6500, at, length: 0.08, gain, wave: "sine", voice: "sonaja" });

/**
 * Notas de la fanfarria del voto confirmado. El voto gratis sube tres terceras
 * y cierra con una palmada; el voto con más peso sube más alto, redobla en
 * hemiola (tres golpes donde el compás esperaba dos) y cierra con un acorde.
 */
export function fanfareNotes(power: number): Note[] {
  const steps = Math.max(3, Math.min(TERCERAS.length, 2 + Math.floor(power)));
  const notes: Note[] = [];
  TERCERAS.slice(0, steps).forEach(([low, high], i) => {
    notes.push(marimba(low, i * CORCHEA, 0.2), marimba(high, i * CORCHEA, 0.14));
  });
  let end = (steps - 1) * CORCHEA;
  if (power >= 3) {
    const [low, high] = TERCERAS[steps - 1];
    // Los votos de más peso redoblan dos compases en vez de uno.
    const golpes = power >= 5 ? 6 : 3;
    for (let golpe = 1; golpe <= golpes; golpe++) {
      const at = end + golpe * CORCHEA * 1.5;
      notes.push(marimba(golpe % 2 ? high : low, at, 0.16, 0.3), sonaja(at));
    }
    end += golpes * CORCHEA * 1.5 + CORCHEA;
    notes.push(palma(end, 0.2));
    for (const freq of [SOL4, RE5, SOL5]) notes.push(marimba(freq, end, 0.18, 1.1));
  } else {
    notes.push(palma(end));
  }
  return notes;
}

/** Primer tiempo del voto, al firmar: dos notas que suben y dejan la frase abierta. */
export function signedNotes(): Note[] {
  return [marimba(SI4, 0, 0.14, 0.2), marimba(RE5, 0.1, 0.16, 0.32)];
}

/** Notas de cada sonido corto de la interfaz. */
export function cueNotes(cue: Cue): Note[] {
  switch (cue) {
    case "tap":
      return [marimba(SOL5, 0, 0.08, 0.12)];
    case "switch":
      return [marimba(SI4, 0, 0.07, 0.12), marimba(RE5, 0.06, 0.07, 0.16)];
    case "rise":
      return [RE5, MI5, FA5, SOL5].map((freq, i) => marimba(freq, i * 0.07, 0.08, 0.18));
    case "fall":
      return [MI5, SI4].map((freq, i) => marimba(freq, i * 0.08, 0.06, 0.18));
  }
}

/**
 * La cuenta atrás de un ranking que se despide (docs/PORTADA.md): un golpe
 * por cada paso y, en el último, una nota más alta con una palmada.
 */
export function countdownNotes(last = false): Note[] {
  return last ? [marimba(RE5, 0, 0.16, 0.5), palma(0, 0.12)] : [marimba(SOL4, 0, 0.12, 0.22)];
}

/**
 * La despedida: la marimba baja la escala en terceras, cada vez más despacio,
 * y descansa en un acorde tocado de abajo hacia arriba, con la sonaja suave.
 */
export function farewellNotes(): Note[] {
  const bajada: [number, number][] = [
    [SI5, RE6], [LA5, DO6], [SOL5, SI5], [FA5, LA5], [MI5, SOL5], [RE5, FA5], [DO5, MI5], [SI4, RE5],
  ];
  const notes: Note[] = [];
  let at = 0;
  bajada.forEach(([low, high], i) => {
    notes.push(marimba(low, at, 0.14, 0.5), marimba(high, at, 0.1, 0.5));
    at += 0.16 + i * 0.018; // cada paso un poco más lento
  });
  at += 0.12;
  [SOL4, SI4, RE5, SOL5].forEach((freq, i) => notes.push(marimba(freq, at + i * 0.045, 0.15, 1.4)));
  notes.push(sonaja(at, 0.05), sonaja(at + 0.14, 0.04), sonaja(at + 0.28, 0.03));
  return notes;
}

/**
 * Las gracias por un apoyo al proyecto (docs/APOYO.md): la marimba sube el
 * acorde de sol tecla por tecla, descansa en un acorde abierto y la gente
 * aplaude. Entre más grande el apoyo, más largo el aplauso (`power` de 1 a 5).
 */
export function thanksNotes(power = 1): Note[] {
  const fuerza = Math.max(1, Math.min(5, Math.floor(power)));
  const notes: Note[] = [SOL4, SI4, RE5, SOL5].map((freq, i) => marimba(freq, i * CORCHEA, 0.15, 0.4));
  const acorde = 4 * CORCHEA + 0.06;
  for (const freq of [SI4, RE5, SOL5, SI5]) notes.push(marimba(freq, acorde, 0.15, 1.2));
  notes.push(sonaja(acorde, 0.06));
  // El aplauso: palmas sueltas que se van apagando.
  for (let i = 0; i < 2 + fuerza * 2; i++) notes.push(palma(acorde + 0.22 + i * 0.11, 0.13 - i * 0.006));
  return notes;
}

function read(key: string, fallback: boolean): boolean {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value === "on";
  } catch {
    return fallback;
  }
}

function write(key: string, on: boolean) {
  try {
    localStorage.setItem(key, on ? "on" : "off");
  } catch {
    // Sin almacenamiento (modo privado estricto): el ajuste dura lo que dure la página.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export const soundEnabled = () => read(SOUND_KEY, true);
export const setSoundEnabled = (on: boolean) => write(SOUND_KEY, on);
export const uiSoundEnabled = () => read(UI_KEY, false);
export const setUiSoundEnabled = (on: boolean) => write(UI_KEY, on);

/** Avisa cuando cambia cualquiera de los dos ajustes, también desde otra pestaña. */
export function onSoundChange(listener: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === SOUND_KEY || e.key === UI_KEY) listener();
  };
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

let context: AudioContext | null = null;

// Un solo contexto para toda la página; el navegador solo lo deja sonar
// después de un toque, por eso se crea al primer sonido y no antes.
function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!context) {
    const Ctx = window.AudioContext
      ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    context = new Ctx();
  }
  if (context.state === "suspended") void context.resume();
  return context;
}

let master: AudioNode | null = null;
let noise: AudioBuffer | null = null;

/** Todo pasa por un compresor suave: muchas notas juntas no saturan. */
function output(ctx: AudioContext): AudioNode {
  if (!master) {
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.ratio.value = 4;
    compressor.connect(ctx.destination);
    master = compressor;
  }
  return master;
}

/** Un segundo de ruido blanco, para el golpe de la baqueta, las palmas y la sonaja. */
function noiseBuffer(ctx: AudioContext): AudioBuffer {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noise;
}

function tone(ctx: AudioContext, out: AudioNode, wave: OscillatorType, freq: number, t: number, peak: number, length: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

function burst(
  ctx: AudioContext, out: AudioNode, type: BiquadFilterType, freq: number, q: number, t: number, peak: number, length: number,
) {
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = noiseBuffer(ctx);
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  gain.gain.setValueAtTime(peak, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  source.connect(filter).connect(gain).connect(out);
  source.start(t, Math.random() * 0.5, length + 0.02);
}

function play(notes: Note[]) {
  const ctx = audio();
  if (!ctx) return;
  const out = output(ctx);
  const now = ctx.currentTime;
  for (const note of notes) {
    const t = now + note.at;
    if (note.voice === "marimba") {
      // La tecla de madera: la nota, un armónico corto dos octavas arriba y el golpe de la baqueta.
      tone(ctx, out, "sine", note.freq, t, note.gain, note.length);
      tone(ctx, out, "sine", note.freq * 4, t, note.gain * 0.3, 0.07);
      burst(ctx, out, "bandpass", 2500, 1, t, note.gain * 0.4, 0.015);
    } else if (note.voice === "palma") {
      // Varias manos: tres golpes de ruido casi juntos.
      for (const lag of [0, 0.012, 0.026]) burst(ctx, out, "bandpass", note.freq, 1.2, t + lag, note.gain, note.length);
    } else if (note.voice === "sonaja") {
      burst(ctx, out, "highpass", note.freq, 0.7, t, note.gain, note.length);
    } else {
      tone(ctx, out, note.wave, note.freq, t, note.gain, note.length);
    }
  }
}

const samples = new Map<SoundName, AudioBuffer>();

/**
 * Registra un archivo de audio para un sonido. Desde entonces suena en lugar
 * del sintetizado. Devuelve false si no se pudo cargar (y sigue el sintetizado).
 */
export async function loadSample(name: SoundName, url: string): Promise<boolean> {
  const ctx = audio();
  if (!ctx) return false;
  try {
    const res = await fetch(url);
    if (!res.ok) return false;
    samples.set(name, await ctx.decodeAudioData(await res.arrayBuffer()));
    return true;
  } catch {
    return false;
  }
}

function sound(name: SoundName, notes: () => Note[]) {
  const sample = samples.get(name);
  const ctx = sample && audio();
  if (!sample || !ctx) return play(notes());
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = sample;
  gain.gain.value = 0.7;
  source.connect(gain).connect(output(ctx));
  source.start();
}

/** El sonido de la firma (primer tiempo del voto), si el sonido está encendido. */
export function signedSound() {
  if (soundEnabled()) sound("signed", signedNotes);
}

/** La fanfarria de un voto confirmado, si el sonido está encendido. */
export function fanfare(power: number) {
  if (soundEnabled()) sound("confirmed", () => fanfareNotes(power));
}

/** Un sonido corto de la interfaz, solo si la persona los encendió. */
export function cue(name: Cue) {
  if (soundEnabled() && uiSoundEnabled()) sound(name, () => cueNotes(name));
}

/** Un paso de la cuenta atrás de un ranking que se despide, si el sonido está encendido. */
export function countdownTick(last = false) {
  if (soundEnabled()) sound("tick", () => countdownNotes(last));
}

/** La despedida de un ranking, si el sonido está encendido. */
export function farewell() {
  if (soundEnabled()) sound("farewell", farewellNotes);
}

/** Las gracias por un apoyo al proyecto, si el sonido está encendido. */
export function thanks(power = 1) {
  if (soundEnabled()) sound("thanks", () => thanksNotes(power));
}

/**
 * Toca unas notas tal cual, sin mirar los ajustes: para la página de la
 * identidad, donde cada sonido suena porque alguien tocó su botón.
 */
export function audition(notes: Note[]) {
  play(notes);
}
