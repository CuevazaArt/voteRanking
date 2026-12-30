// Xaman regresa a voteRanking abierto desde su ícono: una página que nadie ha
// tocado, pero que el navegador sí deja sonar (docs/EN_EL_CELULAR.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { ponerAudio } from "./pruebas/audio.ts";

const p = ponerAudio();
const s = await import("./sound.ts");

test("la fiesta suena sin toque desde el ícono; en una pestaña nueva espera el toque unos segundos", () => {
  s.wakeOnTouch();
  s.answerTouches();
  // En una pestaña: ni se pide. Si la persona toca mientras cae el papel, suena la fanfarria y no un montón.
  s.fanfare(1);
  assert.equal(p.contextos.length, 0);
  p.pasan(2000);
  p.toca([]);
  p.contextos[0].permite();
  const una = p.notas.length;
  assert.ok(una > 0);
  p.contextos[0].state = "closed";
  p.desdeSuIcono(true);
  Object.defineProperty(navigator, "userActivation", { value: { hasBeenActive: false }, configurable: true });
  // Desde el ícono, un toque de la interfaz o la música todavía esperan; la fiesta no.
  s.cue("switch");
  assert.equal(p.contextos.length, 1);
  s.fanfare(1);
  assert.equal(p.contextos.length, 2);
  p.contextos[1].permite();
  assert.ok(p.notas.length > una);
  // Con el audio recién nacido, la fanfarria espera a que el compresor se suelte; un toque no pasa por él y sale ya.
  assert.ok(p.notas[una].cuando >= 0.2, `la fanfarria, a los ${p.notas[una].cuando} s`);
  p.pasan(100);
  const antes = p.notas.length;
  p.toca(["button"]);
  assert.ok(p.notas[antes].cuando < 0.15, `el toque, a los ${p.notas[antes].cuando} s`);
});
