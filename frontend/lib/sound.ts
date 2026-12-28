// Sonido de voteRanking: todo se sintetiza en el navegador con Web Audio,
// así no hay archivos de audio que licenciar. Dos ajustes, guardados en el
// navegador de cada quien:
//  - "vr-sound": todo el sonido del sitio, con su botón en la cabecera
//    (docs/SONIDO_Y_ANIMACION.md).
//  - "vr-sound-ui": sonidos cortos de la interfaz. Solo suenan si además está
//    encendido el sonido del sitio.
// Con qué empieza quien no ha elegido lo dice SOUND_DEFAULTS. El navegador no
// deja sonar nada hasta el primer toque: lo que quiso sonar antes se pierde,
// no se guarda para después.
// La voz es la de la identidad "Verbena" (docs/IDENTIDAD.md): marimba, palmas
// y sonaja en sol mayor. Si un día hay sonidos grabados, se registran con
// `loadSample` y suenan en lugar de los sintetizados, sin cambiar a quien los usa.

export type Cue = "tap" | "switch" | "rise" | "fall";
/** Los sonidos que pueden venir de un archivo: los dos tiempos del voto, los de la interfaz, la despedida y las gracias. */
export type SoundName = "signed" | "confirmed" | Cue | "tick" | "farewell" | "thanks" | "on" | "ribbon";

/**
 * Las voces de la identidad "Verbena" (docs/IDENTIDAD.md): una marimba de
 * madera, palmas y una sonaja. Sin voz, la nota suena con su onda tal cual.
 */
export type Voice = "marimba" | "palma" | "sonaja" | "trueno";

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
const MUTED_EVENT = "vr-sound-muted";
const AWAKE_EVENT = "vr-sound-awake";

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

/**
 * El trueno de los cohetes de la fiesta: un golpe grave y lejano y, detrás,
 * el chisporroteo. Muy por debajo de la fanfarria: acompaña, no asusta.
 * `times` son los segundos en que se abre cada cohete.
 */
export function thunderNotes(times: readonly number[]): Note[] {
  return times.flatMap((at, i) => [
    { freq: 150 - (i % 3) * 18, at, length: 0.38, gain: 0.13, wave: "sine" as const, voice: "trueno" as const },
    sonaja(at + 0.16, 0.022), sonaja(at + 0.25, 0.018), sonaja(at + 0.37, 0.012),
  ]);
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
 * El sonidito de la guía de después de votar (docs/ACCESO_RAPIDO.md): dos teclas
 * de marimba que se abren, una tercera o una cuarta. Cada paso (comentar, compartir, siguiente
 * tema) suena un poco más arriba, como si la frase siguiera. Más bajo que la
 * fiesta: acaba de sonar y esto solo señala.
 */
export function guideNotes(paso: number): Note[] {
  const [low, high] = TERCERAS[Math.max(0, Math.min(2, Math.floor(paso))) + 2];
  return [marimba(low, 0, 0.07, 0.22), marimba(high, 0.11, 0.08, 0.5)];
}

/**
 * La cuenta atrás de un tema que se despide (docs/PORTADA.md): un golpe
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

// La cinta (Your Ribbon): cada lugar es una tecla. Con pocas piezas, la
// escala de cinco notas, que suena bien en cualquier orden; con más, la mayor.
const CINCO_NOTAS = [196, 220, 246.94, 293.66, 329.63, SOL4, LA4, SI4, RE5, MI5, SOL5, LA5, SI5, RE6];
const SIETE_NOTAS = [
  196, 220, 246.94, 261.63, 293.66, 329.63, 369.99, SOL4, LA4, SI4, DO5, RE5, MI5, FA5, SOL5, LA5, SI5, DO6, RE6,
];

/** La tecla de un lugar de la cinta (desde 0): entre más arriba, más aguda. */
export function ribbonFreq(place: number, total: number): number {
  const teclas = total <= CINCO_NOTAS.length ? CINCO_NOTAS : SIETE_NOTAS;
  const parte = total > 1 ? Math.min(1, Math.max(0, place / (total - 1))) : 0;
  return teclas[Math.round((1 - parte) * (teclas.length - 1))];
}

/** Una pieza de la cinta cae en su lugar: golpe de madera y su nota. En el primero, además, un acorde y la sonaja. */
export function ribbonDropNotes(place: number, total: number): Note[] {
  const nota = ribbonFreq(place, total);
  const golpe: Note[] = [marimba(nota, 0, 0.17, 0.5), marimba(nota / 2, 0, 0.09, 0.3)];
  if (place > 0) return golpe;
  return [...golpe, marimba(SOL5, 0.09, 0.12, 0.4), marimba(SI5, 0.18, 0.12, 0.4), marimba(RE6, 0.27, 0.14, 0.9), sonaja(0.27, 0.05)];
}

/**
 * El saludo al encender el sonido: la marimba sube el acorde de sol y la
 * sonaja contesta. Corto y suave: solo dice "ya se oye".
 */
export function soundOnNotes(): Note[] {
  return [
    marimba(SOL4, 0, 0.1, 0.22), marimba(SI4, 0.07, 0.1, 0.22), marimba(RE5, 0.14, 0.11, 0.22),
    marimba(SOL5, 0.21, 0.12, 0.4), sonaja(0.21, 0.05), sonaja(0.3, 0.035),
  ];
}

/**
 * Lo que vale un ajuste guardado. Solo "on" y "off" cuentan; sin nada
 * guardado (o con otra cosa) vale lo de partida.
 */
export function settingValue(stored: string | null, fallback: boolean): boolean {
  return stored === "on" ? true : stored === "off" ? false : fallback;
}

/**
 * Lo de partida para quien no ha elegido: la música y los sonidos encendidos,
 * por ahora (decisión del 24 de diciembre de 2026). Para volver al silencio de antes
 * basta con poner los dos en false: lo demás sirve igual en los dos casos.
 */
export const SOUND_DEFAULTS: { readonly sound: boolean; readonly ui: boolean } = { sound: true, ui: true };

function read(key: string, fallback: boolean): boolean {
  try {
    return settingValue(localStorage.getItem(key), fallback);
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

export const soundEnabled = () => read(SOUND_KEY, SOUND_DEFAULTS.sound);
export const setSoundEnabled = (on: boolean) => write(SOUND_KEY, on);
export const uiSoundEnabled = () => read(UI_KEY, SOUND_DEFAULTS.ui);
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

/**
 * Avisa cuando un sonido de la fiesta (la firma, la fanfarria, las gracias o
 * la despedida) se quedó callado porque el sonido sigue apagado de origen. El
 * botón de la cabecera lo usa para hacerse notar: "aquí se enciende".
 */
export function onSoundMuted(listener: () => void): () => void {
  window.addEventListener(MUTED_EVENT, listener);
  return () => window.removeEventListener(MUTED_EVENT, listener);
}

/** ¿La persona ya eligió, encender o apagar? Quien eligió silencio no recibe avisos. */
function soundChosen(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) !== null;
  } catch {
    return false;
  }
}

let hinted = false;

/**
 * Toca el sonido si está encendido. Si no, y la persona todavía no ha elegido,
 * avisa una sola vez por visita que la fiesta se quedó callada.
 */
function party(name: SoundName, notes: () => Note[]) {
  if (soundEnabled()) return sound(name, notes);
  if (hinted || typeof window === "undefined" || soundChosen()) return;
  hinted = true;
  window.dispatchEvent(new Event(MUTED_EVENT));
}

let context: AudioContext | null = null;
let touched = false;

/** ¿La persona ya tocó la página? Antes de eso el navegador no deja sonar nada. */
const wasTouched = () => navigator.userActivation?.hasBeenActive ?? touched;

/**
 * El único contexto de audio de la página, también para la música del teatro y
 * de las fiestas. Nace con el primer toque y no antes: pedirlo sin toque solo
 * deja una queja en la consola. Sin toque todavía, null.
 */
export function siteAudio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!context) {
    if (!wasTouched()) return null;
    const Ctx = window.AudioContext
      ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    context = new Ctx();
    context.onstatechange = () => { if (soundAwake()) window.dispatchEvent(new Event(AWAKE_EVENT)); };
  }
  // También despierta tras una llamada o al volver de otra aplicación.
  if (!soundAwake() && context.state !== "closed") void context.resume().catch(() => undefined);
  return context;
}

/** ¿El navegador ya deja sonar a esta página? */
export const soundAwake = () => context?.state === "running";

/** Avisa cuando el navegador empieza a dejar que la página suene. */
export function onSoundAwake(listener: () => void): () => void {
  window.addEventListener(AWAKE_EVENT, listener);
  return () => window.removeEventListener(AWAKE_EVENT, listener);
}

/**
 * Toca algo cuando el navegador lo deje. Si tarda más que `patience`
 * milisegundos, ya no viene a cuento y se pierde: así nada se acumula para
 * sonar de golpe con el primer toque.
 */
export function withAudio(plays: (ctx: AudioContext) => void, patience = 400) {
  const ctx = siteAudio();
  if (!ctx) return;
  if (soundAwake()) return plays(ctx);
  const asked = performance.now();
  ctx.resume().then(() => { if (performance.now() - asked <= patience) plays(ctx); }, () => undefined);
}

/**
 * Despierta el audio con el primer toque o la primera tecla, estén donde
 * estén. El botón de sonido no cuenta: quien lo toca primero quiere apagarlo,
 * y no debe oír nada antes de lograrlo.
 */
export function wakeOnTouch(): () => void {
  const wake = (e: Event) => {
    touched = true;
    if (soundAwake() || !soundEnabled()) return;
    if (e.target instanceof Element && e.target.closest(".sound-toggle")) return;
    siteAudio();
  };
  const events = ["pointerup", "click", "keydown"] as const;
  for (const name of events) window.addEventListener(name, wake, true);
  return () => { for (const name of events) window.removeEventListener(name, wake, true); };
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

const play = (notes: Note[]) => withAudio((ctx) => schedule(ctx, notes));

function schedule(ctx: AudioContext, notes: Note[]) {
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
    } else if (note.voice === "trueno") {
      burst(ctx, out, "lowpass", note.freq * 2.4, 0.8, t, note.gain * 2, note.length);
      tone(ctx, out, "sine", note.freq * 0.5, t, note.gain, note.length * 0.7);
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
  try {
    // Para abrir el archivo basta un contexto que no suena: no hay que esperar al primer toque.
    const ctx = new OfflineAudioContext(1, 1, 48000);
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
  if (!sample) return play(notes());
  withAudio((ctx) => {
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = sample;
    gain.gain.value = 0.7;
    source.connect(gain).connect(output(ctx));
    source.start();
  });
}

/** El sonido de la firma (primer tiempo del voto), si el sonido está encendido. */
export function signedSound() {
  party("signed", signedNotes);
}

/** La fanfarria de un voto confirmado, si el sonido está encendido. */
export function fanfare(power: number) {
  party("confirmed", () => fanfareNotes(power));
}

/** Los truenos de los cohetes, si el sonido está encendido. No avisa: la fanfarria ya lo hizo. */
export function thunder(times: readonly number[]) {
  if (soundEnabled()) play(thunderNotes(times));
}

/** Un sonido corto de la interfaz, si los dos ajustes están encendidos. */
export function cue(name: Cue) {
  if (soundEnabled() && uiSoundEnabled()) sound(name, () => cueNotes(name));
}

/** La guía señala un paso (0, 1 o 2): es un sonido de la interfaz, con sus dos ajustes. */
export function guideStep(paso: number) {
  if (soundEnabled() && uiSoundEnabled()) play(guideNotes(paso));
}

/** Un paso de la cuenta atrás de un tema que se despide, si el sonido está encendido. */
export function countdownTick(last = false) {
  if (soundEnabled()) sound("tick", () => countdownNotes(last));
}

/** La despedida de un tema, si el sonido está encendido. */
export function farewell() {
  party("farewell", farewellNotes);
}

/** Las gracias por un apoyo al proyecto, si el sonido está encendido. */
export function thanks(power = 1) {
  party("thanks", () => thanksNotes(power));
}

/** Una pieza de la cinta cae en su lugar, si el sonido está encendido. */
export function ribbonDrop(place: number, total: number) {
  party("ribbon", () => ribbonDropNotes(place, total));
}

/** Una pieza pasa por encima de un lugar mientras la arrastran: su nota, apenas. */
export function ribbonPass(place: number, total: number) {
  if (soundEnabled()) play([marimba(ribbonFreq(place, total), 0, 0.045, 0.12)]);
}

/**
 * Enciende o apaga el sonido del sitio desde el botón de la cabecera. Al
 * encenderlo suena el saludo: así se oye que quedó encendido, y el navegador
 * deja sonar lo que venga después porque nació de un toque de la persona.
 */
export function switchSound(on: boolean) {
  setSoundEnabled(on);
  if (on) sound("on", soundOnNotes);
}

/**
 * Toca unas notas tal cual, sin mirar los ajustes: para la página de la
 * identidad, donde cada sonido suena porque alguien tocó su botón, y para la
 * tonada de un Treasure (docs/SORTEO.md), que también nace de su botón.
 */
export function audition(notes: Note[]) {
  play(notes);
}
