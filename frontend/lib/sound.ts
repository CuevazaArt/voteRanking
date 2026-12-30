// Sonido de voteRanking: todo se sintetiza en el navegador con Web Audio,
// así no hay archivos de audio que licenciar. Dos ajustes, guardados en el
// navegador de cada quien:
//  - "vr-sound": todo el sonido del sitio, con su botón en la cabecera
//    (docs/SONIDO_Y_ANIMACION.md).
//  - "vr-sound-ui": sonidos cortos de la interfaz. Solo suenan si además está
//    encendido el sonido del sitio.
// Con qué empieza quien no ha elegido lo dice SOUND_DEFAULTS. El navegador no
// deja sonar nada hasta el primer toque: lo que quiso sonar mucho antes se
// pierde, no se guarda para después.
// Ningún botón tiene que pedir su sonido: `answerTouches` contesta a todo lo que
// se toca, en un solo lugar (lib/toques.ts dice con qué). En qué terminó lo que
// alguien hizo lo dice `say`, con la familia que le toca (lib/lenguaje.ts).
// La voz es la de la identidad "Verbena" (docs/IDENTIDAD.md): marimba, palmas
// y sonaja en sol mayor. Si un día hay sonidos grabados, se registran con
// `loadSample` y suenan en lugar de los sintetizados, sin cambiar a quien los usa.
import { alVerse, oculta } from "./alVerse.ts";
import type { Familia } from "./lenguaje.ts";
import { CALLADO, cueOf } from "./toques.ts";

export type Cue = "tap" | "switch";
/** Los sonidos que pueden venir de un archivo: los dos tiempos del voto, los toques, el lenguaje sonoro, la despedida y las gracias. */
export type SoundName = "signed" | "confirmed" | Cue | Exclude<Familia, "camino" | "exito"> | "tick" | "farewell" | "thanks" | "on" | "ribbon";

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
const LOW_KEY = "vr-sound-low";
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

/** Primer tiempo del voto, al firmar: la fanfarria empieza y queda abierta. La cierra el ledger, cuando el voto cuenta. */
export function signedNotes(): Note[] {
  const [[sol, si], [si2, re]] = TERCERAS;
  return [marimba(sol, 0, 0.13, 0.3), marimba(si, 0, 0.1, 0.3), marimba(si2, CORCHEA, 0.14, 0.5), marimba(re, CORCHEA, 0.11, 0.5)];
}

/** La única nota fuera de la escala en todo el sitio: choca con el mi, y solo la usa el error. */
const FA_NATURAL5 = 698.46;

/**
 * Las notas de cada familia del lenguaje sonoro (lib/lenguaje.ts). La bocina de
 * un celular casi no da los graves: lo que baja lleva también la misma nota una octava arriba.
 */
export function familyNotes(family: Familia): Note[] {
  switch (family) {
    // Dos golpes iguales y uno que sube: se queda preguntando.
    case "toca":
      return [marimba(RE5, 0, 0.14, 0.16), marimba(RE5, 0.13, 0.14, 0.16), marimba(LA5, 0.26, 0.14, 0.4)];
    case "camino":
      return signedNotes();
    // La última nota de "camino", otra vez y despacio.
    case "sigue":
      return [marimba(RE5, 0, 0.1, 0.24), marimba(RE5, 0.34, 0.08, 0.3)];
    // La frase cierra en la nota de casa.
    case "chico":
      return [RE5, MI5, FA5, SOL5].map((freq, i) => marimba(freq, i * 0.07, 0.14, 0.22));
    case "exito":
      return fanfareNotes(2);
    // Baja a la nota de casa y descansa.
    case "vuelta":
      return [marimba(SI4, 0, 0.11, 0.24), marimba(SI5, 0, 0.066, 0.19), marimba(SOL4, 0.13, 0.12, 0.5), marimba(SOL5, 0.13, 0.09, 0.4)];
    // El espejo de "toca": dos golpes iguales y uno que baja, sin llegar a casa.
    case "fallo":
      return [marimba(MI5, 0, 0.16, 0.16), marimba(MI5, 0.12, 0.16, 0.16), marimba(DO5, 0.24, 0.19, 0.45), marimba(DO5 / 2, 0.24, 0.1, 0.4)];
    // Dos notas vecinas que chocan, dos veces, y algo que se cae.
    case "error":
      return [
        ...[0, 0.2].flatMap((at) => [MI5 / 2, FA_NATURAL5 / 2, MI5, FA_NATURAL5]
          .map((freq, i) => marimba(freq, at, (i < 2 ? 0.1 : 0.12) - (at ? (i < 2 ? 0.01 : 0.02) : 0), at ? 0.26 : 0.2))),
        sonaja(0.4, 0.09), sonaja(0.47, 0.065), sonaja(0.52, 0.045),
      ];
  }
}

/**
 * Notas de cada sonido corto de la interfaz. Son teclas cortas: con menos
 * volumen o menos largo que esto, en la bocina de un celular no se oyen.
 */
export function cueNotes(cue: Cue): Note[] {
  switch (cue) {
    case "tap":
      return [marimba(SOL5, 0, 0.17, 0.2)];
    case "switch":
      return [marimba(SI4, 0, 0.14, 0.18), marimba(RE5, 0.06, 0.15, 0.24)];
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
  return [marimba(low, 0, 0.12, 0.26), marimba(high, 0.11, 0.13, 0.5)];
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
/** Enciende o apaga todo el sonido. Al apagar se calla también lo que ya iba sonando. */
export function setSoundEnabled(on: boolean) {
  write(SOUND_KEY, on);
  if (!on) hush();
}
/** Volumen bajo: la música, la fiesta y los toques, los tres a la vez. */
export const lowVolume = () => read(LOW_KEY, false);
export const setLowVolume = (on: boolean) => write(LOW_KEY, on);
/** ¿La persona ya dijo cómo quiere el sonido? A ella ya no hay que enseñarle dónde se cambia. */
export function soundTouched(): boolean {
  try {
    return [SOUND_KEY, LOW_KEY].some((key) => localStorage.getItem(key) !== null);
  } catch {
    return false;
  }
}
export const uiSoundEnabled = () => read(UI_KEY, SOUND_DEFAULTS.ui);
export const setUiSoundEnabled = (on: boolean) => write(UI_KEY, on);

/** Avisa cuando cambia cualquiera de los ajustes, también desde otra pestaña. */
export function onSoundChange(listener: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === SOUND_KEY || e.key === UI_KEY || e.key === LOW_KEY) listener();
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
function party(name: SoundName, notes: () => Note[], patience = PARTY_PATIENCE) {
  if (soundEnabled()) {
    fresh(name === "signed" ? "camino" : "exito");
    return sound(name, notes, { kind: "party", patience });
  }
  if (hinted || typeof window === "undefined" || soundChosen()) return;
  hinted = true;
  window.dispatchEvent(new Event(MUTED_EVENT));
}

let context: AudioContext | null = null;
let touched = false;

/**
 * Hasta cuándo se espera el clic de un toque en el botón que apaga el sonido. Entre que se levanta
 * el dedo y llega el clic, el navegador ya da permiso de sonar: si justo ahí el teatro pedía su
 * música, a quien acababa de pedir silencio le sonaba.
 */
let choosing = 0;
const CHOICE_MS = 400;

/** ¿La persona ya tocó la página? Antes de eso el navegador no deja sonar nada. */
const wasTouched = () => performance.now() >= choosing && (navigator.userActivation?.hasBeenActive ?? touched);

/** Con el ícono en la pantalla de inicio, el navegador deja sonar sin toque (docs/EN_EL_CELULAR.md). */
function fromItsIcon(): boolean {
  try {
    return window.matchMedia("(display-mode: standalone)").matches;
  } catch {
    return false;
  }
}

/**
 * El único contexto de audio de la página, también para la música del teatro y
 * de las fiestas. Nace con el primer toque y no antes: pedirlo sin toque solo
 * deja una queja en la consola. Sin toque todavía, null. La fiesta (`forParty`)
 * no espera el toque si la página corre desde su ícono: ahí vuelve Xaman, a una
 * página recién abierta que nadie ha tocado.
 */
export function siteAudio(forParty = false): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (context?.state === "closed") context = null;
  if (!context) {
    if (!wasTouched() && !(forParty && fromItsIcon())) return null;
    const Ctx = window.AudioContext
      ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    const mine = new Ctx();
    context = mine;
    mixer(mine); // desde ya: cuando llegue la fiesta, el compresor ya se soltó
    mine.onstatechange = () => {
      if (context !== mine || !soundAwake()) return;
      window.dispatchEvent(new Event(AWAKE_EVENT));
      playWaiting();
    };
  }
  // También despierta tras una llamada o al volver de otra aplicación.
  if (!soundAwake()) void context.resume().then(playWaiting, () => undefined);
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
 * De qué es un sonido. Mientras el audio despierta, de cada clase espera solo lo
 * último: así nada se acumula para sonar de golpe. La música lleva su propia
 * cuenta (components/Teatro.tsx).
 */
type Kind = "touch" | "say" | "party" | "thunder" | "music";
/** Milisegundos que un sonido corto espera a que el audio despierte: más tarde ya no contesta a nada. */
const TOUCH_PATIENCE = 700;
/** Lo que espera la fiesta: mientras el papel sigue cayendo, la fanfarria viene a cuento. */
const PARTY_PATIENCE = 5000;
/** La firma es un destello: después, lo que sigue es la confirmación. */
const SIGNED_PATIENCE = 1500;

type Plays = (ctx: AudioContext, late: number) => void;
let waiting: { kind: Kind; plays: Plays; asked: number; patience: number }[] = [];

/**
 * Toca algo cuando el navegador lo deje. Si tarda más que `patience`
 * milisegundos, ya no viene a cuento y se pierde. A quien toca se le dice con
 * cuántos segundos de retraso va.
 */
export function withAudio(plays: Plays, patience = TOUCH_PATIENCE, kind: Kind = "music") {
  const ctx = siteAudio(kind === "party");
  if (ctx && soundAwake()) return plays(ctx, 0);
  // Sin toque todavía, solo la fiesta espera: la persona puede tocar mientras cae el papel.
  if (!ctx && (kind !== "party" || typeof window === "undefined")) return;
  if (kind !== "music") waiting = waiting.filter((w) => w.kind !== kind);
  waiting.push({ kind, plays, asked: performance.now(), patience });
}

/** El audio ya despertó: suena lo que esperaba, si todavía viene a cuento. */
function playWaiting() {
  if (!context || !soundAwake()) return;
  const now = performance.now();
  const ready = waiting;
  waiting = [];
  for (const { plays, asked, patience } of ready) if (now - asked <= patience) plays(context, (now - asked) / 1000);
}

// ---- Que siga despierto ----

/** Dónde iba el reloj del audio la última vez que se miró. */
let lastLook: { ctx: AudioContext; clock: number; at: number } | null = null;

/**
 * ¿Dice que suena pero su reloj no camina? Pasa al volver de otra aplicación:
 * en iPhone es un defecto conocido (WebKit 263627) y desde fuera se ve como una
 * página que se quedó muda hasta recargarla.
 */
function stuck(): boolean {
  if (!context || !soundAwake()) return false;
  const before = lastLook;
  lastLook = { ctx: context, clock: context.currentTime, at: performance.now() };
  return before?.ctx === context && before.clock === lastLook.clock && lastLook.at - before.at >= CLOCK_MS;
}
/** Con este rato basta para ver si el reloj del audio camina. */
const CLOCK_MS = 400;

let nursing: ReturnType<typeof setTimeout> | null = null;

/** Despierta el audio si se durmió, y si se quedó pasmado lo sacude; si ni así, pone uno nuevo. */
function revive() {
  if (!context || !soundEnabled() || oculta() || nursing) return;
  siteAudio();
  stuck();
  nursing = setTimeout(() => {
    nursing = null;
    if (!stuck() || !context) return;
    const ctx = context;
    ctx.suspend().catch(() => undefined);
    ctx.resume().catch(() => undefined);
    nursing = setTimeout(() => {
      nursing = null;
      if (context !== ctx || !stuck()) return;
      context = null;
      ctx.close().catch(() => undefined);
      siteAudio();
    }, CLOCK_MS + 100);
  }, CLOCK_MS + 100);
}

/**
 * Despierta el audio con el primer toque o la primera tecla, estén donde
 * estén, y lo mantiene despierto: al volver de otra aplicación, de otra pestaña
 * o de una llamada lo vuelve a despertar, sin esperar a que haga falta. Los
 * botones que apagan el sonido no cuentan: quien los toca primero no debe oír
 * nada antes de lograrlo.
 */
export function wakeOnTouch(): () => void {
  const wake = (e: Event) => {
    touched = true;
    const mute = e.target instanceof Element && e.target.closest(CALLADO);
    choosing = mute && e.type !== "click" ? performance.now() + CHOICE_MS : 0;
    if (!soundEnabled() || mute) return;
    if (!soundAwake()) siteAudio();
    else if (stuck()) revive();
  };
  const events = ["pointerup", "click", "keydown"] as const;
  const back = () => revive();
  // Quien tocó la página antes de que terminara de cargar ya dio permiso.
  if (soundEnabled() && wasTouched()) siteAudio();
  for (const name of events) window.addEventListener(name, wake, true);
  for (const name of ["pageshow", "focus"]) window.addEventListener(name, back);
  for (const name of ["visibilitychange", "resume"]) document.addEventListener(name, back);
  // Apagarlo o bajarle en otra pestaña también vale para lo que aquí va sonando.
  const leave = onSoundChange(() => {
    if (!soundEnabled()) hush();
    if (mix) mix.out.gain.setTargetAtTime(volume(), mix.ctx.currentTime, 0.03);
  });
  return () => {
    for (const name of events) window.removeEventListener(name, wake, true);
    for (const name of ["pageshow", "focus"]) window.removeEventListener(name, back);
    for (const name of ["visibilitychange", "resume"]) document.removeEventListener(name, back);
    leave();
  };
}

// ---- Un toque, un sonido ----

/** El último toque que la página contestó. `take`: por dónde sale su sonido, para poder cortarlo. */
let touch: { event: Event; at: number; name: Cue; take: GainNode | null } | null = null;
/** Cuándo empezó el último sonido corto o de la fiesta. */
let lastSound = -Infinity;
/** Dos avisos del navegador en menos de esto son el mismo toque: una casilla y su letrero, por ejemplo. */
const SAME_TOUCH_MS = 80;
/** Mover el dedo o el ratón más que esto es arrastrar. */
const DRAG_PX = 12;

const inTheSameTouch = () => touch !== null && (window.event === touch.event || performance.now() - touch.at < SAME_TOUCH_MS);

/** Lo que el toque quiso decir es otra cosa: su sonido se corta y suena la que viene. */
function cutTouch() {
  if (!touch || !inTheSameTouch()) return;
  if (context && touch.take) touch.take.gain.setTargetAtTime(0, context.currentTime, 0.004);
  waiting = waiting.filter((w) => w.kind !== "touch");
  touch.take = null;
}

/**
 * Contesta con un sonido a todo lo que se toca: botones, enlaces, casillas,
 * interruptores y menús. Está en un solo lugar para que ninguno se quede mudo.
 * Si el componente dice algo más (una fanfarria, algo que sube), suena eso y no
 * los dos.
 */
export function answerTouches(): () => void {
  let down = { x: 0, y: 0 };
  const press = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
  const answer = (e: Event) => {
    // Lo que toca la propia página (`boton.click()`) no es un toque de nadie.
    if (!e.isTrusted || !(e.target instanceof Element) || !soundEnabled() || !uiSoundEnabled()) return;
    const name = cueOf(e.target, e.type);
    if (!name) return;
    // `detail` es 0 con el teclado, que no trae lugar.
    if (e.type === "click" && (e as MouseEvent).detail > 0
      && Math.hypot((e as MouseEvent).clientX - down.x, (e as MouseEvent).clientY - down.y) > DRAG_PX) return;
    const at = performance.now();
    if (at - lastSound < SAME_TOUCH_MS) return;
    const mine: typeof touch = { event: e, at, name, take: null };
    touch = null;
    sound(name, () => cueNotes(name), { kind: "touch", patience: TOUCH_PATIENCE, onTake: (take) => { mine.take = take; } });
    touch = mine;
  };
  window.addEventListener("pointerdown", press, true);
  window.addEventListener("click", answer, true);
  window.addEventListener("change", answer, true);
  return () => {
    window.removeEventListener("pointerdown", press, true);
    window.removeEventListener("click", answer, true);
    window.removeEventListener("change", answer, true);
  };
}

// ---- Por dónde sale ----

/**
 * Los toques salen por `taps`, lo demás por `effects` y la música por `music`:
 * así la fiesta puede bajar la música, y apagar lo calla todo. `end`: a dónde
 * llega la fiesta. Al final, todo pasa por `out`, que lleva el volumen.
 */
let mix: { ctx: AudioContext; out: GainNode; taps: GainNode; effects: GainNode; music: GainNode; end: AudioNode } | null = null;
/** El volumen bajo: se oye como a la mitad (-10 dB), y un toque todavía alcanza a oírse. */
const LOW = 0.3;
const volume = () => (lowVolume() ? LOW : 1);
let noise: AudioBuffer | null = null;

/**
 * La fiesta pasa por un compresor suave: muchas notas juntas no saturan. Pero
 * un compresor recién hecho nace apretado y tarda un rato en soltarse: lo primero
 * que sonaba en cada página salía 12 dB más bajo. Por eso los toques no pasan por
 * él, y la fiesta espera a que se suelte (`LOOSE`).
 */
function mixer(ctx: AudioContext) {
  if (mix?.ctx !== ctx) {
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.ratio.value = 4;
    const out = ctx.createGain();
    out.gain.value = volume();
    out.connect(ctx.destination);
    compressor.connect(out);
    const effects = ctx.createGain();
    effects.connect(compressor);
    const taps = ctx.createGain();
    taps.connect(out);
    const music = ctx.createGain();
    music.connect(out);
    mix = { ctx, out, taps, effects, music, end: compressor };
  }
  return mix;
}

/** Segundos del reloj del audio en que un compresor recién hecho ya se soltó. */
const LOOSE = 0.2;

/** Por dónde sale la música del teatro y de las fiestas. Quien la toca trae su propio compresor. */
export const musicOutput = (ctx: AudioContext): AudioNode => mixer(ctx).music;

/** La música baja mientras suena la fiesta, y vuelve: la fanfarria no se encima con ella. */
function duck(ctx: AudioContext, seconds: number) {
  const { gain } = mixer(ctx).music;
  const now = ctx.currentTime;
  gain.cancelScheduledValues(now);
  gain.setTargetAtTime(0.25, now, 0.05);
  gain.setTargetAtTime(1, now + seconds, 0.35);
}

/** Calla lo que ya iba sonando y olvida lo que esperaba. La música se calla sola, en quien la toca. */
function hush() {
  waiting = waiting.filter((w) => w.kind === "music");
  touch = null;
  if (!mix) return;
  const { ctx, out, taps, effects, end } = mix;
  for (const old of [taps, effects]) {
    old.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    setTimeout(() => old.disconnect(), 300);
  }
  mix.taps = ctx.createGain();
  mix.taps.connect(out);
  mix.effects = ctx.createGain();
  mix.effects.connect(end);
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

type How = {
  kind: Kind;
  patience: number;
  /** Recibe por dónde sale este sonido, para cortarlo si hace falta. */
  onTake?: (take: GainNode) => void;
};
const SHORT: How = { kind: "touch", patience: TOUCH_PATIENCE };
/** Lo corto no pasa por el compresor de la fiesta. */
const isShort = (kind: Kind) => kind === "touch" || kind === "say";

const lasts = (notes: Note[]) => Math.max(0, ...notes.map((n) => n.at + n.length));

/** Toca unas notas. Los truenos van con el dibujo: si el audio despertó tarde, se saltan los que ya se vieron. */
function play(notes: Note[], how: How = SHORT) {
  begin(how, lasts(notes), (ctx, out, late) => schedule(ctx, out, how.kind !== "thunder" || !late ? notes
    : notes.filter((n) => n.at >= late).map((n) => ({ ...n, at: n.at - late })), isShort(how.kind) ? 0 : LOOSE));
}

/** Lo que espera a que la página se vuelva a ver: cómo olvidarlo. */
const held: Partial<Record<Kind, () => void>> = {};

/** Todo sonido corto o de la fiesta empieza aquí: corta el del toque que lo pidió y, si es la fiesta, baja la música. */
function begin(how: How, seconds: number, plays: (ctx: AudioContext, out: AudioNode, late: number) => void) {
  const { kind, patience, onTake } = how;
  // Con la persona en otra aplicación, espera a que vuelva: solo lo último de cada clase.
  if (oculta()) {
    held[kind]?.();
    if (kind === "party") held.say?.();
    held[kind] = alVerse(() => { if (soundEnabled()) begin(how, seconds, plays); });
    return;
  }
  if (kind !== "thunder") {
    cutTouch();
    lastSound = performance.now();
  }
  withAudio((ctx, late) => {
    const take = ctx.createGain();
    take.connect(isShort(kind) ? mixer(ctx).taps : mixer(ctx).effects);
    onTake?.(take);
    if (kind === "party" || kind === "say") duck(ctx, seconds);
    plays(ctx, take, late);
  }, patience, kind);
}

/**
 * Segundos de ventaja que se le dan al audio. Para cuando la nota le llega, "ahora"
 * ya pasó: la bocina va por pedazos y el celular puede estar ocupado. Sin ventaja se
 * pierde el golpe de la primera nota, que es casi todo lo que se oye de un toque, y
 * unas veces suena y otras no. Tan poco no se nota al tocar.
 */
const AHEAD = 0.03;

function schedule(ctx: AudioContext, out: AudioNode, notes: Note[], from = 0) {
  noiseBuffer(ctx); // hacerlo toma un rato la primera vez: antes de ver la hora
  const now = Math.max(from, ctx.currentTime + AHEAD);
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

function sound(name: SoundName, notes: () => Note[], how: How = SHORT) {
  const sample = samples.get(name);
  if (!sample) return play(notes(), how);
  begin(how, sample.duration, (ctx, out) => {
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = sample;
    gain.gain.value = 0.7;
    source.connect(gain).connect(out);
    source.start();
  });
}

/** El sonido de la firma (primer tiempo del voto), si el sonido está encendido. */
export function signedSound() {
  party("signed", signedNotes, SIGNED_PATIENCE);
}

/** La fanfarria de un voto confirmado, si el sonido está encendido. */
export function fanfare(power: number) {
  party("confirmed", () => fanfareNotes(power));
}

/** Los truenos de los cohetes, si el sonido está encendido. No avisa: la fanfarria ya lo hizo. */
export function thunder(times: readonly number[]) {
  if (soundEnabled()) play(thunderNotes(times), { kind: "thunder", patience: Infinity });
}

/**
 * Un sonido corto de la interfaz, si los dos ajustes están encendidos. El del
 * toque ya lo puso `answerTouches`: pedirlo otra vez en el mismo toque no lo repite.
 */
export function cue(name: Cue) {
  if (!soundEnabled() || !uiSoundEnabled()) return;
  if (inTheSameTouch() && (name === "tap" || name === touch?.name)) return;
  sound(name, () => cueNotes(name));
}

/** La misma noticia en menos de esto es una sola: el dibujo del voto y su aviso, por ejemplo. */
const SAME_NEWS_MS = 700;
/** Al volver de Xaman el audio tarda en despertar, y lo que pasó allá todavía viene a cuento. */
const SAY_PATIENCE = 2500;
let saidAt = -Infinity;
let said: Familia | null = null;
let saying: GainNode | null = null;

/** ¿Es una noticia nueva? Y la apunta. */
function fresh(family: Familia): boolean {
  const now = performance.now();
  if (family === said && now - saidAt < SAME_NEWS_MS) return false;
  [said, saidAt] = [family, now];
  return true;
}

/**
 * Dice con sonido lo que acaba de pasar (lib/lenguaje.ts), si el sonido está
 * encendido. "Sonido al tocar" no lo apaga: no contesta a un toque, cuenta en qué
 * terminó. Lo nuevo corta lo que se venía diciendo. Con la página oculta espera
 * a que la persona vuelva, y entonces suena solo lo último.
 */
export function say(family: Familia) {
  held.say?.();
  if (oculta()) {
    held.party?.();
    held.say = alVerse(() => say(family));
    return;
  }
  if (!soundEnabled() || !fresh(family)) return;
  if (family === "camino") return party("signed", signedNotes, SIGNED_PATIENCE);
  if (family === "exito") return party("confirmed", () => fanfareNotes(2));
  if (saying && context) saying.gain.setTargetAtTime(0, context.currentTime, 0.015);
  sound(family, () => familyNotes(family), { kind: "say", patience: SAY_PATIENCE, onTake: (take) => { saying = take; } });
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
  if (soundEnabled()) sound("ribbon", () => ribbonDropNotes(place, total));
}

/** Una pieza pasa por encima de un lugar mientras la arrastran: su nota, apenas. */
export function ribbonPass(place: number, total: number) {
  if (soundEnabled()) play([marimba(ribbonFreq(place, total), 0, 0.09, 0.16)]);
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
  play(notes, { kind: "party", patience: PARTY_PATIENCE });
}
