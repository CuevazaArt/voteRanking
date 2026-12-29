import assert from "node:assert/strict";
import { test } from "node:test";
import { crearPracticas, VALE_MS, type Practicas, type VotoDePractica } from "./practica.ts";
import { rutaDelLector } from "./rutasDelJurado.ts";

const voto = (topic: string, candidate: string): VotoDePractica => ({
  galaxy: "wizards", galaxy_name: "Wizards", topic, title: topic, season: 1, season_ends_at: null, candidate, name: candidate,
});

/** Un servidor de mentira: cada pedido queda en la lista y se contesta cuando la prueba quiere. */
function banco() {
  let hora = 1_000_000;
  const pedidos: { camino: string; method: string; body: unknown; dar(v: VotoDePractica[]): Promise<void>; fallar(): Promise<void> }[] = [];
  const luego = () => new Promise<void>((listo) => setImmediate(listo));
  const p = crearPracticas((camino, o) => new Promise<Practicas>((dar, fallar) => {
    pedidos.push({
      camino, method: o?.method ?? "GET", body: o?.body,
      dar: (votes) => { dar({ votes }); return luego(); }, fallar: () => { fallar(new Error("sin red")); return luego(); },
    });
  }), () => hora);
  return { p, pedidos, pasa: (ms: number) => { hora += ms; } };
}

test("sin sesión no se pide nada, y al entrar se pide una vez para toda la página", async () => {
  const { p, pedidos, pasa } = banco();
  p.leer("", "en");
  assert.equal(pedidos.length, 0);
  p.leer("rAna/en", "en"); p.leer("rAna/en", "en");
  assert.deepEqual(pedidos.map((x) => x.camino), ["account/practice?lang=en"]);
  await pedidos[0].dar([voto("best-tea", "matcha")]);
  assert.deepEqual(p.ahora().votos?.map((v) => v.candidate), ["matcha"]);
  // Pasado un rato se vuelve a pedir, sin borrar lo que se ve: pudo practicar en otro aparato.
  pasa(VALE_MS);
  p.leer("rAna/en", "en");
  assert.equal(pedidos.length, 2);
  assert.equal(p.ahora().votos?.length, 1);
});

test("guardar y quitar dejan la lista como la contesta el servidor", async () => {
  const { p, pedidos } = banco();
  let avisos = 0;
  const callar = p.oir(() => { avisos += 1; });
  p.leer("rAna/es", "es");
  await pedidos[0].dar([]);
  const guardado = p.guardar("best-tea", "matcha", "es");
  assert.deepEqual([pedidos[1].method, pedidos[1].camino, pedidos[1].body], ["POST", "account/practice?lang=es", { topic: "best-tea", candidate: "matcha" }]);
  await pedidos[1].dar([voto("best-tea", "matcha")]);
  await guardado;
  assert.equal(p.ahora().votos?.length, 1);
  const quitado = p.quitar("best-tea", "es");
  assert.deepEqual([pedidos[2].method, pedidos[2].camino], ["DELETE", "account/practice/best-tea?lang=es"]);
  await pedidos[2].dar([]);
  await quitado;
  assert.deepEqual(p.ahora().votos, []);
  callar();
  assert.equal(avisos, 4);
});

test("lo de una wallet nunca se le enseña a otra, aunque llegue tarde", async () => {
  const { p, pedidos } = banco();
  p.leer("rAna/en", "en");
  p.leer("rLeo/en", "en");
  assert.deepEqual(p.ahora(), { de: "rLeo/en", votos: null });
  await pedidos[0].dar([voto("best-tea", "matcha")]);
  assert.equal(p.ahora().votos, null);
  await pedidos[1].dar([]);
  assert.deepEqual(p.ahora(), { de: "rLeo/en", votos: [] });
  p.leer("", "en"); // salió
  assert.deepEqual(p.ahora(), { de: "", votos: null });
});

test("una lectura vieja no pisa lo recién guardado", async () => {
  const { p, pedidos } = banco();
  p.leer("rAna/en", "en");
  const guardado = p.guardar("best-tea", "matcha", "en");
  await pedidos[1].dar([voto("best-tea", "matcha")]);
  await guardado;
  await pedidos[0].dar([]);
  assert.equal(p.ahora().votos?.length, 1);
});

test("si no se pudo leer, se puede guardar igual y la siguiente vez se pide otra vez; si no se guarda, se dice", async () => {
  const { p, pedidos } = banco();
  p.leer("rAna/en", "en");
  await pedidos[0].fallar();
  assert.equal(p.ahora().votos, null);
  const guardado = p.guardar("best-tea", "matcha", "en");
  await pedidos[1].dar([voto("best-tea", "matcha")]);
  await guardado;
  assert.equal(p.ahora().votos?.length, 1);
  const otro = p.guardar("best-tea", "sencha", "en");
  await Promise.all([assert.rejects(otro), pedidos[2].fallar()]);
  assert.deepEqual(p.ahora().votos?.map((v) => v.candidate), ["matcha"]);
  p.leer("rAna/en", "en");
  assert.equal(pedidos.length, 4);
});

test("el puente deja pasar las tres rutas de la práctica", () => {
  assert.equal(rutaDelLector(["account", "practice"]), "account/practice");
  assert.equal(rutaDelLector(["account", "practice", "best-tea"]), "account/practice/best-tea");
  assert.equal(rutaDelLector(["account", "practice", "best-tea", "x"]), null);
});
