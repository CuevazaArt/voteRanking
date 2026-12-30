// El navegador no deja sonar nada hasta el primer toque. Aquí hay uno de
// mentira (lib/pruebas/audio.ts), para ver que lo que quiso sonar antes no se
// guarda para después.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ponerAudio, respira } from "./pruebas/audio.ts";

const p = ponerAudio();
const { cue, fanfare, onSoundAwake, setSoundEnabled, siteAudio, soundAwake, wakeOnTouch, withAudio } = await import("./sound.ts");
const { contextos, notas } = p;

test("del silencio del navegador al primer toque", async () => {
  let avisos = 0;
  onSoundAwake(() => { avisos++; });
  const deja_de_oir = wakeOnTouch();

  // Antes del toque no se pide audio: sería una queja en la consola.
  fanfare(1); cue("switch");
  assert.equal(siteAudio(), null);
  assert.deepEqual([contextos.length, notas.length, soundAwake()], [0, 0, false]);
  p.pasan(60_000);

  // Con el sonido apagado, tocar la página no despierta nada. Y el botón de sonido nunca lo hace.
  setSoundEnabled(false);
  p.toca([]);
  setSoundEnabled(true);
  p.toca([".sound-toggle"]);
  assert.equal(contextos.length, 0);

  // Tampoco entre que levanta el dedo y llega el clic, aunque el teatro pida ahí mismo su música.
  p.manda("pointerup", ["[data-sin-sonido]"]);
  assert.equal(siteAudio(), null, "a quien está apagando el sonido no le suena nada");
  p.manda("click", ["[data-sin-sonido]"], {}, () => setSoundEnabled(false));
  assert.equal(contextos.length, 0);
  setSoundEnabled(true);

  // El primer toque en otra parte lo despierta. Mientras el navegador contesta, lo que se pide no se pierde…
  p.manda("click", []);
  assert.equal(contextos.length, 1);
  cue("tap");
  // …salvo que tarde: lo que ya no viene a cuento no suena de golpe, tampoco la fanfarria de hace un minuto.
  let tarde = 0;
  let paciente = 0;
  withAudio(() => { tarde++; }, 100);
  withAudio(() => { paciente++; }, Infinity);
  assert.equal(notas.length, 0);
  p.pasan(300);
  contextos[0].permite();
  await respira();
  assert.equal(avisos, 1);
  assert.equal(soundAwake(), true);
  assert.deepEqual([tarde, paciente], [0, 1]);
  const delToque = notas.length;
  assert.equal(delToque, 3, "solo se oye el toque: una tecla de marimba son tres notas");

  // Desde aquí suena al momento, con el mismo contexto. Apagado, nada.
  fanfare(1);
  assert.ok(notas.length > delToque);
  const antes = notas.length;
  setSoundEnabled(false);
  fanfare(1); cue("tap");
  assert.deepEqual([notas.length, contextos.length], [antes, 1]);
  deja_de_oir();
});
