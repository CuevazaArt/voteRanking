// El navegador no deja sonar nada hasta el primer toque. Aquí hay uno de
// mentira, para ver que lo que quiso sonar antes no se guarda para después.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cue, fanfare, onSoundAwake, setSoundEnabled, siteAudio, soundAwake, wakeOnTouch, withAudio } from "./sound.ts";

const tocadas: number[] = [];
let creados = 0;
/** Lo que falta para que el navegador deje sonar: se cumple cuando `deja` se llama. */
let deja = () => {};

class Parametro { value = 0; setValueAtTime() {} exponentialRampToValueAtTime() {} }
class Nodo {
  type = ""; buffer: unknown = null;
  frequency = new Parametro(); gain = new Parametro(); Q = new Parametro(); threshold = new Parametro(); ratio = new Parametro();
  connect<T>(otro: T) { return otro; }
  start(t: number) { tocadas.push(t); }
  stop() {}
}
class Contexto {
  state = "suspended"; currentTime = 0; sampleRate = 10; destination = new Nodo();
  onstatechange: (() => void) | null = null;
  private listo = new Promise<void>((cumple) => { deja = () => { this.state = "running"; this.onstatechange?.(); cumple(); }; });
  constructor() { creados++; }
  resume() { return this.listo; }
  createOscillator() { return new Nodo(); }
  createGain() { return new Nodo(); }
  createBufferSource() { return new Nodo(); }
  createBiquadFilter() { return new Nodo(); }
  createDynamicsCompressor() { return new Nodo(); }
  createBuffer() { return { getChannelData: () => new Float32Array(10) }; }
}

const guardado = new Map<string, string>();
class Elemento { boton: boolean; constructor(boton: boolean) { this.boton = boton; } closest(s: string) { return this.boton && s === ".sound-toggle" ? this : null; } }
const ventana = Object.assign(new EventTarget(), { AudioContext: Contexto });
Object.assign(globalThis, {
  window: ventana, Element: Elemento,
  localStorage: { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => guardado.set(k, v) },
});
const toque = (nombre: string, boton = false) => {
  const e = new Event(nombre);
  Object.defineProperty(e, "target", { value: new Elemento(boton) });
  ventana.dispatchEvent(e);
};
const respira = () => new Promise((listo) => setTimeout(listo, 0));

test("del silencio del navegador al primer toque", async (t) => {
  t.mock.timers.enable({ apis: ["Date"] });
  let ahora = 0;
  t.mock.method(performance, "now", () => ahora);
  let avisos = 0;
  onSoundAwake(() => { avisos++; });
  const deja_de_oir = wakeOnTouch();

  // Antes del toque no se pide audio (sería una queja en la consola) ni se guarda nada.
  fanfare(1); cue("rise");
  assert.equal(siteAudio(), null);
  assert.deepEqual([creados, tocadas.length, soundAwake()], [0, 0, false]);

  // Con el sonido apagado, tocar la página no despierta nada. Y el botón de sonido nunca lo hace.
  setSoundEnabled(false);
  toque("pointerup");
  setSoundEnabled(true);
  toque("pointerup", true);
  assert.equal(creados, 0);

  // El primer toque lo despierta. Mientras el navegador contesta, lo que se pide no se pierde…
  toque("click");
  assert.equal(creados, 1);
  cue("tap");
  // …salvo que tarde: lo que ya no viene a cuento no suena de golpe.
  let tarde = 0;
  let paciente = 0;
  withAudio(() => { tarde++; }, 100);
  withAudio(() => { paciente++; }, Infinity);
  assert.equal(tocadas.length, 0);
  ahora = 300;
  deja();
  await respira();
  assert.equal(avisos, 1);
  assert.equal(soundAwake(), true);
  assert.deepEqual([tarde, paciente], [0, 1]);
  const delToque = tocadas.length;
  assert.ok(delToque > 0, "el sonido del toque sí se oye");

  // Desde aquí suena al momento, con el mismo contexto. Apagado, nada.
  fanfare(1);
  assert.ok(tocadas.length > delToque);
  const antes = tocadas.length;
  setSoundEnabled(false);
  fanfare(1); cue("tap");
  assert.deepEqual([tocadas.length, creados], [antes, 1]);
  deja_de_oir();
});
