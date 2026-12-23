import { test } from "node:test";
import assert from "node:assert/strict";
import { caidas } from "./compas.ts";

(globalThis as { Path2D?: unknown }).Path2D ??= class {};
const { default: Marimba } = await import("./marimba.ts");
const f = Marimba.saleLaMarimba({ numero: "4", rotulo: "votes" });
const suena = new Set(f.P.golpes.map((g: { t: number }) => g.t));

test("cada pieza cae con una nota de la melodía, y los dos rivales primero", () => {
  const t = caidas(8, f.P);
  assert.equal(t.length, 8);
  assert.ok(t.every((x) => suena.has(x)), "en una nota que de verdad suena");
  assert.ok(t.every((x, i) => i === 0 || x > t[i - 1]), "una tras otra");
  assert.ok(t[0] >= 1.8, "los rivales tienen tiempo de mirarse antes de volar");
});

test("con cientos de candidatos la entrada dura lo mismo: no espera más que la melodía", () => {
  for (const n of [2, 5, 18, 368, 5000]) {
    const t = caidas(n, f.P);
    assert.equal(t.length, n);
    assert.ok(t.at(-1)! <= f.P.t0 + 8 * f.P.compas + 0.31, `${n}: ${t.at(-1)}`);
    assert.ok(t.every((x, i) => i === 0 || x >= t[i - 1]));
  }
  assert.deepEqual(caidas(0, f.P), []);
});

test("la escena de la cinta se dibuja en computadora y en celular, sin cartel y sin noche al final", () => {
  const llamadas: string[] = [];
  const ctx = new Proxy({} as Record<string, unknown>, {
    get(o, k: string) { return k in o ? o[k] : k === "measureText" ? () => ({ width: 10 }) : () => { llamadas.push(k); }; },
    set(o, k: string, v) { o[k] = v; return true; },
  });
  let capas = 0;
  for (const [w, h] of [[1100, 700], [390, 860], [320, 900]]) {
    for (const t of [0, 1, 3, 6, 9, 11, f.dur]) f.acompana(ctx, t, w, h, () => { capas++; });
  }
  assert.ok(llamadas.includes("fillRect"));
  assert.ok(!llamadas.includes("fillText"), "la diferencia ya la dice la cuenta de la cinta");
  assert.ok(capas > 0);
  for (const w of [320, 390, 760, 1100]) {
    const { ancho, x, u } = f.rincon(w);
    assert.ok(x + ancho / 2 + 20 * u <= w, "cabe en la esquina derecha");
    assert.ok(ancho <= w * 0.48 && ancho <= 300, "es chica");
  }
});
