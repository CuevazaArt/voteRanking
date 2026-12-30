import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { anotarQuePidio, CLAVE_DE_LO_PEDIDO, llegaDeOtroNavegador, VALE } from "./otroNavegador.ts";

const AHORA = Date.parse("2026-12-30T01:00:00Z");
let puesta = "";
const poner = (href: string, guardado: Record<string, string> | null = {}) => {
  puesta = "";
  const almacen = guardado && {
    getItem: (k: string) => guardado[k] ?? null,
    setItem: (k: string, v: string) => { guardado[k] = v; },
  };
  Object.defineProperty(globalThis, "localStorage", { configurable: true, get: () => { if (!almacen) throw new Error("sin almacenamiento"); return almacen; } });
  Object.assign(globalThis, { window: { location: { href }, history: { state: { a: 1 }, replaceState: (_: unknown, __: string, u: string) => { puesta = u; } } } });
};
afterEach(() => { for (const k of ["window", "localStorage"]) delete (globalThis as Record<string, unknown>)[k]; });

test("Xaman regresó donde se pidió la firma: no hay nada que decir, y la marca se quita", () => {
  poner("https://voteranking.example/es/topic/best-fruit?vote=mango&back=xaman#tabla");
  anotarQuePidio(AHORA - 60_000);
  assert.equal(llegaDeOtroNavegador(AHORA), false);
  assert.equal(puesta, "/es/topic/best-fruit?vote=mango#tabla");
});

test("Xaman regresó en otro navegador: se nota porque aquí no se pidió nada, o fue hace mucho", () => {
  poner("https://voteranking.example/en?back=xaman");
  assert.equal(llegaDeOtroNavegador(AHORA), true);
  assert.equal(puesta, "/en");
  poner("https://voteranking.example/en?back=xaman", { [CLAVE_DE_LO_PEDIDO]: String(AHORA - VALE - 1) });
  assert.equal(llegaDeOtroNavegador(AHORA), true);
  poner("https://voteranking.example/en?back=xaman", null);
  assert.equal(llegaDeOtroNavegador(AHORA), true, "sin almacenamiento tampoco está la sesión");
});

test("una visita cualquiera no dice nada ni toca la dirección", () => {
  for (const href of ["https://voteranking.example/en", "https://voteranking.example/en?back=otro"]) {
    poner(href);
    assert.equal(llegaDeOtroNavegador(AHORA), false);
    assert.equal(puesta, "");
  }
});
