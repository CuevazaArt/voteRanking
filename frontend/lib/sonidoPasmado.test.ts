// Al volver de otra aplicación, el audio puede decir que suena sin que su reloj
// camine (WebKit 263627): la página se queda muda hasta recargarla. Aquí se le
// sacude y, si no revive, se cambia por otro (lib/sound.ts, `revive`).
import { test } from "node:test";
import assert from "node:assert/strict";
import { ponerAudio } from "./pruebas/audio.ts";

const p = ponerAudio();
const s = await import("./sound.ts");
const { contextos, notas } = p;
const BOTON = ["button"];
const TECLA = 3; // la nota de marimba, su armónico y el golpe
const pide = (haz: () => void) => { const antes = notas.length; haz(); return notas.length - antes; };

test("un audio pasmado (dice que suena y su reloj no camina) se sacude, y si no revive se cambia", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const pasa = async (ms: number) => { p.pasan(ms); t.mock.timers.tick(ms); await Promise.resolve(); await Promise.resolve(); };
  s.wakeOnTouch();
  s.answerTouches();
  p.toca(BOTON);
  contextos[0].permite();
  await pasa(2000);
  // Sano: volver a la página no lo toca.
  p.esconde(); p.regresa();
  await pasa(1200);
  assert.deepEqual([contextos.length, contextos[0].sacudidas], [1, 0]);
  // Pasmado, y al sacudirlo revive.
  contextos[0].parado = true;
  p.esconde(); p.regresa();
  const suspende = contextos[0].suspend.bind(contextos[0]);
  contextos[0].suspend = () => { contextos[0].parado = false; return suspende(); };
  await pasa(600);
  assert.equal(contextos[0].sacudidas, 1);
  await pasa(600);
  assert.equal(contextos.length, 1);
  // Pasmado del todo: nace otro, y los toques siguen sonando.
  contextos[0].suspend = suspende;
  contextos[0].parado = true;
  await pasa(1000);
  p.esconde(); p.regresa();
  await pasa(600);
  await pasa(600);
  assert.equal(contextos.length, 2);
  assert.equal(contextos[0].state, "closed");
  contextos[1].permite();
  await pasa(1000);
  assert.equal(pide(() => p.toca(BOTON)), TECLA);
});
