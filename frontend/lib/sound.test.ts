import { test } from "node:test";
import assert from "node:assert/strict";
import { cueNotes, fanfareNotes } from "./sound.ts";

test("la fanfarria crece con el peso del voto", () => {
  const free = fanfareNotes(1);
  const strong = fanfareNotes(5);
  assert.equal(free.length, 3);
  assert.ok(strong.length > free.length);
  // Un voto fuerte cierra con un acorde que suena junto.
  const last = strong.at(-1)!;
  assert.equal(strong.filter((n) => n.at === last.at).length, 3);
});

test("las notas son audibles y no saturan", () => {
  const all = [
    ...fanfareNotes(1), ...fanfareNotes(10),
    ...(["tap", "switch", "rise", "fall"] as const).flatMap((c) => cueNotes(c)),
  ];
  for (const n of all) {
    assert.ok(n.freq >= 200 && n.freq <= 2000, `frecuencia ${n.freq}`);
    assert.ok(n.gain > 0 && n.gain <= 0.25, `volumen ${n.gain}`);
    assert.ok(n.length > 0 && n.at >= 0);
  }
});

test("los sonidos de la interfaz son más suaves que la fanfarria", () => {
  const loudest = Math.max(...(["tap", "switch", "rise", "fall"] as const).flatMap((c) => cueNotes(c).map((n) => n.gain)));
  assert.ok(loudest < Math.max(...fanfareNotes(1).map((n) => n.gain)));
});
