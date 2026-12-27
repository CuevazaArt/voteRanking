import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { esperarVeredicto, NO_ENTRO, resultadoDe, RITMO, type Respuesta } from "./veredicto.ts";
import type { VoteVerdict } from "./vote.ts";

Object.assign(RITMO, { pronto: 1, minuto: 30, luego: 1, tope: 150 });
const contado = { accepted: true, candidate: "mango" } as VoteVerdict;
const lector = (...dice: Respuesta[]) => {
  let i = 0;
  return { preguntar: async () => dice[Math.min(i++, dice.length - 1)], veces: () => i };
};

test("solo se da por perdido cuando el lector leyó hasta el último ledger y no estaba", () => {
  assert.equal(resultadoDe({ veredicto: null, leido: 99 }, 100), null);
  assert.equal(resultadoDe({ veredicto: null, leido: 100 }, 100), NO_ENTRO);
  assert.equal(resultadoDe({ veredicto: contado, leido: 200 }, 100), contado, "si está, cuenta");
  assert.equal(resultadoDe({ veredicto: null }, 100), null, "un lector anterior no lo dice");
  assert.equal(resultadoDe({ veredicto: null, leido: 100 }, null), null, "sin saber el límite tampoco");
});

test("la primera pregunta sale de inmediato: si el lector ya lo contó, no se espera nada", async () => {
  Object.assign(RITMO, { pronto: 60_000 });
  const l = lector({ veredicto: contado });
  const inicio = Date.now();
  assert.equal(await esperarVeredicto(l.preguntar, { limite: 100 }), contado);
  assert.equal(l.veces(), 1);
  assert.ok(Date.now() - inicio < 1_000);
  Object.assign(RITMO, { pronto: 1 });
});

test("pregunta seguido solo al principio, para no gastar el cupo de lecturas", async () => {
  const antes = { ...RITMO };
  Object.assign(RITMO, { pronto: 5, seguido: 40, medio: 400, minuto: 500 });
  const l = lector({ veredicto: null, leido: 1 });
  const espera = esperarVeredicto(l.preguntar);
  await new Promise((r) => setTimeout(r, 150));
  const veces = l.veces();
  assert.ok(veces >= 2 && veces <= 9, `en 40 ms, cada 5: ${veces}`);
  await new Promise((r) => setTimeout(r, 100));
  assert.equal(l.veces(), veces, "después afloja");
  assert.equal(await espera, null);
  Object.assign(RITMO, antes);
});

test("sin límite se deja de preguntar al minuto, como antes", async () => {
  const l = lector({ veredicto: null, leido: 500 });
  let tarda = 0;
  assert.equal(await esperarVeredicto(l.preguntar, { alTardar: () => { tarda++; } }), null);
  assert.equal(tarda, 0);
  assert.ok(l.veces() > 1);
});

test("con límite se avisa una vez que tarda y se sigue hasta saberlo", async () => {
  let tarda = 0;
  const alTardar = () => { tarda++; };
  const inicio = Date.now();
  const cuandoPase = (ms: number, final: Respuesta) => async () => (Date.now() - inicio < ms ? { veredicto: null, leido: 1 } : final);
  assert.equal(await esperarVeredicto(cuandoPase(80, { veredicto: null, leido: 100 }), { limite: 100, alTardar }), NO_ENTRO);
  assert.equal(tarda, 1);
  assert.equal(await esperarVeredicto(cuandoPase(120, { veredicto: contado }), { limite: 100 }), contado);
  assert.equal(await esperarVeredicto(async () => ({ veredicto: null }), { limite: 100 }), null, "también tiene tope");
});

test("el celular se durmió: al volver se pregunta enseguida, aunque ya haya pasado el tope", async () => {
  const { window } = new JSDOM("", { pretendToBeVisual: true });
  Object.assign(globalThis, { window, document: window.document });
  await new Promise((r) => setTimeout(r, 50)); // que la página termine de cargar
  Object.assign(RITMO, { pronto: 60_000 });
  const l = lector({ veredicto: null, leido: 99 }, { veredicto: null, leido: 100 });
  const espera = esperarVeredicto(l.preguntar, { limite: 100 });
  await new Promise((r) => setTimeout(r, 200)); // más que el tope, sin que corra el reloj
  assert.equal(l.veces(), 1, "solo la primera, antes de dormirse");
  window.dispatchEvent(new window.Event("focus"));
  assert.equal(await espera, NO_ENTRO);
  Object.assign(RITMO, { pronto: 1 });
});

test("un voto que espera la cuenta de quien lo firmó no se da por perdido enseguida", async () => {
  const antes = { ...RITMO };
  Object.assign(RITMO, { pronto: 1, cuenta: 60 });
  const espera = { accepted: false, reason: "no_account", waiting: true } as unknown as Respuesta["veredicto"];
  const cuenta = { accepted: true, reason: null, waiting: false } as unknown as Respuesta["veredicto"];
  // El lector leyó el pago antes de que se abriera la cuenta: un momento después ya cuenta.
  let vueltas = 0;
  assert.equal(await esperarVeredicto(async () => ({ veredicto: ++vueltas < 4 ? espera : cuenta }), { limite: 5 }), cuenta);
  // Si nadie la abre, se dice por qué no cuenta.
  assert.equal(await esperarVeredicto(async () => ({ veredicto: espera }), { limite: 5 }), espera);
  // Con la temporada terminada ya no hay nada que esperar.
  const tarde = { accepted: false, reason: "no_account", waiting: false } as unknown as Respuesta["veredicto"];
  vueltas = 0;
  assert.equal(await esperarVeredicto(async () => { vueltas += 1; return { veredicto: tarde }; }, { limite: 5 }), tarde);
  assert.equal(vueltas, 1);
  Object.assign(RITMO, antes);
});
