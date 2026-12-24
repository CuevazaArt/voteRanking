import assert from "node:assert/strict";
import { test } from "node:test";
import { PALETTE, colorEn, colorFor, coloresDeTema } from "./palette.ts";

const candidatos = (n: number) => Array.from({ length: n }, (_, i) => `candidato-${i + 1}`);

test("en un tema, diez lugares seguidos nunca repiten color", () => {
  for (const n of [5, 10, 18, 25, 60]) {
    const orden = candidatos(n);
    const colores = coloresDeTema(orden);
    for (let i = 0; i + PALETTE.length <= n; i += 1) {
      const tramo = orden.slice(i, i + PALETTE.length).map((c) => colores[c]);
      assert.equal(new Set(tramo).size, PALETTE.length, `tramo desde el lugar ${i + 1} con ${n} candidatos`);
    }
    const hasta = orden.slice(0, Math.min(n, PALETTE.length)).map((c) => colores[c]);
    assert.equal(new Set(hasta).size, hasta.length, `los primeros con ${n} candidatos`);
  }
});

test("quien no choca conserva su color de siempre", () => {
  const colores = coloresDeTema(["axolotl"]);
  assert.equal(colores.axolotl, colorFor("axolotl"));
  // El 1º siempre conserva el suyo.
  const orden = candidatos(30);
  assert.equal(coloresDeTema(orden)[orden[0]], colorFor(orden[0]));
});

test("los colores salen de la paleta y repetir un nombre no cambia nada", () => {
  const colores = coloresDeTema(["a", "b", "a", "c"]);
  assert.deepEqual(Object.keys(colores), ["a", "b", "c"]);
  for (const color of Object.values(colores)) assert.ok(PALETTE.includes(color));
});

test("colorEn usa el color del tema y, si no lo tiene, el de siempre", () => {
  const colores = coloresDeTema(candidatos(12));
  assert.equal(colorEn(colores, "candidato-3"), colores["candidato-3"]);
  assert.equal(colorEn(colores, "otro"), colorFor("otro"));
  assert.equal(colorEn(undefined, "otro"), colorFor("otro"));
});
