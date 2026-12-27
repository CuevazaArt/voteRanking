import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { alVolver, Cancelada, conTope } from "./espera.ts";

const nunca = () => new Promise<never>(() => {});
const vencio = () => new Error("venció");

test("una espera termina con lo que llegue, con el tope o con la persona", async () => {
  assert.equal(await conTope(Promise.resolve(7), 50, vencio), 7);
  await assert.rejects(conTope(Promise.reject(new Error("falló")), 50, vencio), /falló/);
  await assert.rejects(conTope(nunca(), 10, vencio), /venció/);
  const corte = new AbortController();
  const espera = conTope(nunca(), 5_000, vencio, corte.signal);
  corte.abort();
  await assert.rejects(espera, Cancelada);
  // Cancelada antes de empezar, también termina.
  await assert.rejects(conTope(nunca(), 5_000, vencio, corte.signal), Cancelada);
});

test("al volver a la página se mira otra vez; escondida, no", async () => {
  const { window } = new JSDOM("", { pretendToBeVisual: true });
  let vista: "visible" | "hidden" = "visible";
  Object.defineProperty(window.document, "visibilityState", { get: () => vista });
  Object.assign(globalThis, { window, document: window.document });
  let veces = 0;
  const motivos = new Set<boolean>();
  const dejar = alVolver((volvio) => { veces += 1; motivos.add(volvio); }, 20);
  vista = "hidden";
  window.document.dispatchEvent(new window.Event("visibilitychange"));
  await new Promise((r) => setTimeout(r, 70));
  assert.equal(veces, 0, "dormida no pregunta");
  vista = "visible";
  window.document.dispatchEvent(new window.Event("visibilitychange"));
  assert.equal(veces, 1);
  window.dispatchEvent(new window.Event("focus"));
  assert.equal(veces, 2);
  assert.deepEqual([...motivos], [true], "dice que la persona volvió");
  await new Promise((r) => setTimeout(r, 70));
  assert.ok(veces > 2, "y despierta pregunta cada tanto");
  assert.deepEqual([...motivos], [true, false]);
  dejar();
  const quedo = veces;
  window.dispatchEvent(new window.Event("focus"));
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(veces, quedo);
});
