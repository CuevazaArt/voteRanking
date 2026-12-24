import { test } from "node:test";
import assert from "node:assert/strict";
import { mover } from "./cinta.ts";
import { conMiVoto, leerOrden, votosQueFaltan } from "./cintaVotos.ts";
import { withPlaces } from "./places.ts";

const FILAS = [
  { candidate: "coffee", votes: 1583 }, { candidate: "tea", votes: 1579 }, { candidate: "choco", votes: 1448 },
  { candidate: "mate", votes: 850 }, { candidate: "water", votes: 569 },
];
const HOY = FILAS.map((f) => f.candidate);
const solo = (m: Map<string, number>) => Object.fromEntries([...m].filter(([, n]) => n > 0));

test("subir un lugar: los votos de diferencia más uno, porque empatar es compartir el lugar", () => {
  assert.deepEqual(solo(votosQueFaltan(FILAS, mover(HOY, "tea", 0))), { tea: 5 });
  assert.deepEqual(solo(votosQueFaltan(FILAS, HOY)), {});
});

test("bajar a alguien no le quita votos: los demás tienen que rebasarlo", () => {
  // Al tercero: chocolate pasa a café con 136, y té queda arriba de chocolate con 6.
  assert.deepEqual(solo(votosQueFaltan(FILAS, mover(HOY, "coffee", 2))), { tea: 6, choco: 136 });
});

test("con esos votos la tabla queda en ese orden, sin empates nuevos, y con uno menos ya no", () => {
  const semilla = (n: number) => () => (n = (n * 48271) % 2147483647) / 2147483647;
  const azar = semilla(7);
  for (let k = 0; k < 300; k++) {
    const filas = Array.from({ length: 2 + Math.floor(azar() * 7) }, (_, i) => ({ candidate: `c${i}`, votes: Math.floor(azar() * 12) }))
      .sort((a, b) => b.votes - a.votes);
    const orden = filas.map((f) => ({ s: f.candidate, r: azar() })).sort((a, b) => a.r - b.r).map((x) => x.s);
    const faltan = votosQueFaltan(filas, orden);
    const votos = new Map(filas.map((f) => [f.candidate, f.votes + faltan.get(f.candidate)!]));
    const tabla = withPlaces(orden.map((s, i) => ({ s, position: i + 1, votes: votos.get(s)! })), { recompute: true });
    for (let i = 0; i + 1 < orden.length; i++) {
      const [a, b] = [orden[i], orden[i + 1]];
      assert.ok(faltan.get(a)! >= 0);
      const comoVan = filas.findIndex((f) => f.candidate === a) < filas.findIndex((f) => f.candidate === b) && !faltan.get(a) && !faltan.get(b);
      if (comoVan) assert.ok(tabla[i].rank <= tabla[i + 1].rank);
      else assert.ok(tabla[i].votes > tabla[i + 1].votes, `${a} debe quedar arriba de ${b}`);
      // Es lo menos posible: quien recibe votos queda justo uno arriba de la siguiente.
      if (faltan.get(a)) assert.equal(tabla[i].votes, tabla[i + 1].votes + 1);
    }
    assert.equal(faltan.get(orden.at(-1)!), 0, "a la última no le falta nada");
  }
});

test("dos empatadas: intercambiarlas cuesta un voto, dejarlas igual no cuesta", () => {
  const filas = [{ candidate: "a", votes: 10 }, { candidate: "b", votes: 10 }, { candidate: "c", votes: 3 }];
  assert.deepEqual(solo(votosQueFaltan(filas, ["a", "b", "c"])), {});
  assert.deepEqual(solo(votosQueFaltan(filas, ["b", "a", "c"])), { b: 1 });
});

test("leerOrden: hoy, sube, baja y varios cambios", () => {
  assert.deepEqual(leerOrden(FILAS, HOY, null), { tipo: "igual", cerca: { slug: "tea", pasa: "coffee", faltan: 5, lugar: 0 } });
  assert.deepEqual(leerOrden(FILAS, mover(HOY, "tea", 0), "tea"),
    { tipo: "sube", slug: "tea", pasa: "coffee", faltan: 5, total: 5, apoyar: { slug: "tea", faltan: 5 } });
  const baja = leerOrden(FILAS, mover(HOY, "coffee", 2), "coffee");
  assert.deepEqual(baja, {
    tipo: "baja", slug: "coffee", otras: [{ slug: "tea", faltan: 6 }, { slug: "choco", faltan: 136 }], total: 142, apoyar: { slug: "tea", faltan: 6 },
  });
  // Dos movimientos: habla de la última, y el total cuenta todo el orden.
  const dos = mover(mover(HOY, "water", 3), "tea", 0);
  const sube = leerOrden(FILAS, dos, "tea");
  assert.equal(sube.tipo, "sube");
  assert.equal(sube.tipo === "sube" && sube.total, 5 + 282);
  // La última regresó a su lugar de hoy, pero queda otro cambio.
  assert.equal(leerOrden(FILAS, mover(HOY, "tea", 0), "water").tipo, "varios");
});

test("leerOrden: sin votos no hay carrera que contar, y un orden inventado cuesta de abajo hacia arriba", () => {
  const cero = ["a", "b", "c"].map((candidate) => ({ candidate, votes: 0 }));
  assert.deepEqual(leerOrden(cero, ["a", "b", "c"], null), { tipo: "igual", cerca: null });
  assert.deepEqual(solo(votosQueFaltan(cero, ["c", "b", "a"])), { c: 2, b: 1 });
});

test("conMiVoto: darlo resta uno; moverlo desde el rival, dos; si ya está ahí o no se puede mover, nada", () => {
  const orden = mover(HOY, "tea", 0);
  assert.deepEqual(conMiVoto(FILAS, orden, "tea", { con: null, libre: true }), { hace: "da", fans: 4 });
  assert.deepEqual(conMiVoto(FILAS, orden, "tea", { con: "coffee", libre: true }), { hace: "mueve", fans: 3 });
  assert.deepEqual(conMiVoto(FILAS, orden, "tea", { con: "mate", libre: true }), { hace: "mueve", fans: 4 });
  assert.deepEqual(conMiVoto(FILAS, orden, "tea", { con: "tea", libre: false }), { hace: "ya", fans: 5 });
  assert.deepEqual(conMiVoto(FILAS, orden, "tea", { con: "coffee", libre: false }), { hace: "espera", fans: 5 });
  const juntas = [{ candidate: "a", votes: 2 }, { candidate: "b", votes: 2 }];
  assert.deepEqual(conMiVoto(juntas, ["b", "a"], "b", { con: null, libre: true }), { hace: "da", fans: 0 });
});
