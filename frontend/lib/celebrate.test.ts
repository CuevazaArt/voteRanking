// La fiesta espera a que la persona vuelva (docs/SONIDO_Y_ANIMACION.md). El voto
// se confirma mientras está en Xaman: el papel y la fanfarria empezaban con la
// página oculta y, al regresar, ya habían terminado.
import "./pruebas/enlazar.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { ponerAudio, respira } from "./pruebas/audio.ts";

const p = ponerAudio();
const vibra: (readonly number[])[] = [];
let pausa = true;
Object.defineProperty(navigator, "vibrate", { value: (patron: number[]) => vibra.push(patron), configurable: true });
Object.assign(p.ventana, { matchMedia: () => ({ matches: pausa, addEventListener() {}, removeEventListener() {} }) });
Object.assign(globalThis, { matchMedia: p.ventana.matchMedia });
Object.assign(document, { documentElement: { dataset: {} } });
const { celebrateConfirmed, celebrateSigned } = await import("./celebrate.ts");
const { wakeOnTouch } = await import("./sound.ts");
wakeOnTouch();
p.toca([]);
p.contextos[0].permite();

test("con la página a la vista, la fanfarria suena en el momento", () => {
  const antes = p.notas.length;
  void celebrateConfirmed(1);
  assert.ok(p.notas.length > antes, "sin esperar nada");
});

test("en Xaman espera: al volver sale solo la última, una vez", async () => {
  p.esconde();
  const antes = p.notas.length;
  const firma = celebrateSigned(1);
  const voto = celebrateConfirmed(1);
  assert.equal(await firma, "quieta", "la firma cede su lugar");
  assert.equal(p.notas.length, antes);
  p.regresa();
  await respira();
  const una = p.notas.length - antes;
  assert.ok(una > 0);
  await voto;
  p.esconde(); p.regresa();
  await respira();
  assert.equal(p.notas.length - antes, una);
});

test("la vibración no cambia: la fiesta vibra si se ve; si esperó, vibra el estado del voto y ella no", async () => {
  pausa = false;
  vibra.length = 0;
  void celebrateConfirmed(1);
  assert.deepEqual(vibra, [[30, 50, 60]]);
  p.esconde();
  void celebrateConfirmed(1);
  p.regresa();
  await respira();
  assert.equal(vibra.length, 1);
});
