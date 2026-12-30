// El volumen bajo vale para todo lo que suena, en el momento y también lo que
// venga después; y el botón que apaga no deja oír nada antes (docs/SONIDO_Y_ANIMACION.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { ponerAudio } from "./pruebas/audio.ts";

const p = ponerAudio();
const s = await import("./sound.ts");
type Nodo = { va: Nodo | null; gain: { value: number; cambios: { a: number }[] } };

/** El último volumen antes de la bocina. */
function salida(desde: Nodo): Nodo {
  let n = desde;
  while (n.va?.va) n = n.va;
  return n;
}

test("lo primero que se toca es apagar: el audio ni nace", () => {
  s.wakeOnTouch();
  s.answerTouches();
  p.toca(["button", "[data-sin-sonido]"], () => s.setSoundEnabled(false));
  assert.equal(p.contextos.length, 0);
  s.setSoundEnabled(true);
});

test("la música, la fiesta y los toques bajan juntos, y vuelven", () => {
  p.toca(["button"]);
  p.contextos[0].permite();
  s.fanfare(2);
  const ctx = p.contextos[0] as never;
  const fuera = salida(s.musicOutput(ctx) as never);
  assert.equal(fuera.gain.value, 1);
  for (const nota of p.notas) assert.equal(salida(nota.sale as never), fuera, "todo sale por el mismo volumen");
  s.setLowVolume(true);
  assert.equal(fuera.gain.cambios.at(-1)?.a, 0.3);
  s.setLowVolume(false);
  assert.equal(fuera.gain.cambios.at(-1)?.a, 1);
});

test("un audio nuevo nace con el volumen elegido", async () => {
  s.setLowVolume(true);
  await p.contextos[0].close();
  p.toca(["button"]);
  assert.equal(p.contextos.length, 2);
  assert.equal(salida(s.musicOutput(p.contextos[1] as never) as never).gain.value, 0.3);
});
