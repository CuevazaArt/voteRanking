// Sonido de voteRanking: todo se sintetiza en el navegador con Web Audio,
// así no hay archivos de audio que licenciar. Dos ajustes, guardados en el
// navegador de cada quien:
//  - "vr-sound": la fanfarria al votar. Encendida por omisión, con un botón visible.
//  - "vr-sound-ui": sonidos cortos de la interfaz. Apagados por omisión.
// Cuando haya sonidos con archivos (la misión de identidad y sonidos), se
// registran con `loadSample` y suenan en lugar de los sintetizados, sin
// cambiar a quien los usa.

export type Cue = "tap" | "switch" | "rise" | "fall";
/** Los sonidos que pueden venir de un archivo: los dos tiempos del voto y los de la interfaz. */
export type SoundName = "signed" | "confirmed" | Cue;

export interface Note {
  /** Frecuencia en Hz. */
  freq: number;
  /** Cuándo suena, en segundos desde ahora. */
  at: number;
  /** Cuánto dura, en segundos. */
  length: number;
  /** Volumen máximo, de 0 a 1. */
  gain: number;
  wave: OscillatorType;
}

const SOUND_KEY = "vr-sound";
const UI_KEY = "vr-sound-ui";
const CHANGE_EVENT = "vr-sound-change";

// Escala mayor de do: alegre y sin choques entre notas.
const ARPEGGIO = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];

/** Notas de la fanfarria: el voto con más peso suma notas y un acorde final. */
export function fanfareNotes(power: number): Note[] {
  const steps = Math.max(2, Math.min(ARPEGGIO.length, 2 + Math.floor(power)));
  const notes: Note[] = ARPEGGIO.slice(0, steps).map((freq, i) => ({
    freq, at: i * 0.11, length: 0.35, gain: 0.22, wave: "triangle" as OscillatorType,
  }));
  if (power >= 3) {
    const end = steps * 0.11;
    for (const freq of [523.25, 659.25, 783.99]) {
      notes.push({ freq, at: end, length: 0.9, gain: 0.12, wave: "sine" });
    }
  }
  return notes;
}

/** Primer tiempo del voto, al firmar: dos notas que suben y dejan la frase abierta. */
export function signedNotes(): Note[] {
  return [
    { freq: 392, at: 0, length: 0.16, gain: 0.14, wave: "triangle" },
    { freq: 523.25, at: 0.1, length: 0.28, gain: 0.16, wave: "triangle" },
  ];
}

/** Notas de cada sonido corto de la interfaz. */
export function cueNotes(cue: Cue): Note[] {
  switch (cue) {
    case "tap":
      return [{ freq: 880, at: 0, length: 0.06, gain: 0.08, wave: "sine" }];
    case "switch":
      return [
        { freq: 660, at: 0, length: 0.07, gain: 0.07, wave: "sine" },
        { freq: 990, at: 0.06, length: 0.08, gain: 0.07, wave: "sine" },
      ];
    case "rise":
      return [523.25, 659.25, 783.99].map((freq, i) => ({ freq, at: i * 0.07, length: 0.14, gain: 0.08, wave: "triangle" as OscillatorType }));
    case "fall":
      return [659.25, 523.25].map((freq, i) => ({ freq, at: i * 0.08, length: 0.14, gain: 0.06, wave: "sine" as OscillatorType }));
  }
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

function play(notes: Note[]) {
  const ctx = audio();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const note of notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = note.wave;
    osc.frequency.value = note.freq;
    const t = now + note.at;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(note.gain, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + note.length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + note.length + 0.05);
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
  source.connect(gain).connect(ctx.destination);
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
