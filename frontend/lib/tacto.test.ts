import { test } from "node:test";
import assert from "node:assert/strict";
import { duracion, TACTO, type Toque } from "./tacto.ts";

const TOQUES = Object.keys(TACTO) as Toque[];

test("cada vibración de la cinta es corta: acompaña, no molesta", () => {
  for (const toque of TOQUES) {
    const patron = TACTO[toque];
    assert.ok(patron.length % 2 === 1, `${toque}: empieza y termina vibrando`);
    for (const ms of patron) assert.ok(Number.isInteger(ms) && ms > 0 && ms <= 60, `${toque}: ${ms} ms`);
    assert.ok(duracion(toque) <= 200, `${toque} dura ${duracion(toque)} ms`);
  }
});

test("los gestos se distinguen entre sí sin mirar", () => {
  const firmas = TOQUES.map((toque) => TACTO[toque].join("-"));
  assert.equal(new Set(firmas).size, TOQUES.length);
  // El roce al pasar es el más leve; la cima, la más larga.
  for (const toque of TOQUES) {
    if (toque !== "paso") assert.ok(duracion("paso") < duracion(toque), toque);
    if (toque !== "cima") assert.ok(duracion("cima") > duracion(toque), toque);
  }
  // Soltar pesa más que levantar.
  assert.ok(TACTO.soltar[0] > TACTO.levantar[0]);
});
