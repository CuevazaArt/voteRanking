import { test } from "node:test";
import assert from "node:assert/strict";
import { avatarSvg, criatura, distancia, DISTANCIA_MINIMA, TINTA, trazos } from "./avatar.ts";
import { contraste } from "./verbena.ts";

const ABC = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
/** Direcciones inventadas, siempre las mismas. */
const WALLETS = Array.from({ length: 3000 }, (_, n) => {
  let x = n * 7919 + 13;
  return "r" + Array.from({ length: 33 }, () => { x = (x * 48271) % 2147483647; return ABC[x % ABC.length]; }).join("");
});

test("la misma wallet lleva siempre el mismo avatar", () => {
  for (const w of WALLETS.slice(0, 50)) assert.deepEqual(trazos(w), trazos(w));
  // Si este cambia, cambian los avatares de todos: que sea a propósito.
  assert.deepEqual(criatura("rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh"), {
    fondo: "#2fd6c3", piel: "#b794ff", cabeza: "redonda", orejas: "antenas", ojos: "grandes", boca: "dientes", detalle: "pecas",
  });
});

test("wallets distintas llevan avatares distintos casi siempre", () => {
  const vistos = new Set(WALLETS.map(avatarSvg.bind(null)).map((s) => s.replace(/width="\d+" height="\d+"/, "")));
  assert.ok(vistos.size > WALLETS.length * 0.97, `${vistos.size} de ${WALLETS.length}`);
});

test("todas las piezas salen, y ninguna domina", () => {
  for (const pieza of ["cabeza", "orejas", "ojos", "boca", "detalle", "fondo"] as const) {
    const cuenta = new Map<string, number>();
    for (const w of WALLETS) cuenta.set(criatura(w)[pieza], (cuenta.get(criatura(w)[pieza]) ?? 0) + 1);
    const parejo = WALLETS.length / cuenta.size;
    for (const [valor, n] of cuenta) assert.ok(n > parejo * 0.7 && n < parejo * 1.3, `${pieza} ${valor}: ${n}`);
  }
});

test("la criatura se distingue de su fondo y la cara se lee sobre la piel", () => {
  for (const w of WALLETS) {
    const c = criatura(w);
    assert.ok(distancia(c.piel, c.fondo) > DISTANCIA_MINIMA);
    assert.ok(contraste(TINTA, c.piel) >= 4.5, c.piel);
  }
});

test("el dibujo no lleva la dirección, ni entera ni en pedazos", () => {
  for (const w of WALLETS.slice(0, 200)) {
    const svg = avatarSvg(w);
    assert.doesNotMatch(svg, /NaN|undefined/);
    for (let i = 0; i + 6 <= w.length; i++) assert.ok(!svg.includes(w.slice(i, i + 6)));
  }
});

test("sin cuenta no hay criatura: todos llevan la misma silueta", () => {
  assert.deepEqual(trazos(null), trazos(null));
  assert.equal(trazos(null).length, 2);
  assert.match(avatarSvg(null, 24), /^<svg .*width="24"/);
});
