import { test } from "node:test";
import assert from "node:assert/strict";
import {
  consultaDelLector, enlaceDelHistorico, ganadores, hayPasado, leerConsulta, paginaDelResultado, parteDelPrimero,
} from "./pasadas.ts";

test("la dirección se lee sin confiar en ella", () => {
  assert.deepEqual(leerConsulta({}), { page: 1 });
  assert.deepEqual(leerConsulta({ season: "2026-12-01", galaxy: "science", page: "3" }),
    { season: "2026-12-01", galaxy: "science", page: 3 });
  assert.deepEqual(leerConsulta({ season: "ayer", galaxy: "../x", topic: "best", page: "-2" }), { page: 1 });
  assert.deepEqual(leerConsulta({ galaxy: ["science", "otra"], topic: "best" }), { galaxy: "science", topic: "best", page: 1 });
});

test("los enlaces llevan solo lo necesario y vuelven a leerse igual", () => {
  assert.equal(enlaceDelHistorico(), "/archive");
  assert.equal(enlaceDelHistorico({ season: "2026-12-01", galaxy: "science", page: 2 }),
    "/archive?season=2026-12-01&galaxy=science&page=2");
  // La vida de un tema trae todas sus temporadas.
  assert.equal(enlaceDelHistorico({ season: "2026-12-01", galaxy: "science", topic: "best" }),
    "/archive?galaxy=science&topic=best");
  const consulta = { season: "2026-12-01", galaxy: "science", page: 2 };
  const url = new URL(enlaceDelHistorico(consulta), "http://x");
  assert.deepEqual(leerConsulta(Object.fromEntries(url.searchParams)), consulta);
  // Un enlace de antes de las palabras del glosario abre lo mismo.
  assert.deepEqual(leerConsulta({ community: "science", ranking: "best" }), { galaxy: "science", topic: "best", page: 1 });
});

test("el lector recibe la página como un salto", () => {
  assert.equal(consultaDelLector({ page: 1 }), "?limit=24");
  assert.equal(consultaDelLector({ season: "2026-12-01", page: 3 }), "?period=2026-12-01&limit=24&offset=48");
});

test("el primer lugar puede ser de varios o de nadie", () => {
  const fila = (candidate: string, position: number, votes: number, rank = position) => ({ candidate, position, votes, rank });
  assert.deepEqual(ganadores([fila("a", 1, 3), fila("b", 2, 1)]).map((r) => r.candidate), ["a"]);
  assert.deepEqual(ganadores([fila("a", 1, 3, 1), fila("b", 2, 3, 1)]).map((r) => r.candidate), ["a", "b"]);
  assert.deepEqual(ganadores([fila("a", 1, 0, 1), fila("b", 2, 0, 1)]), []);
  assert.equal(hayPasado({ periods: [] }), false);
});

test("un resultado guardado de una red reiniciada no lleva a una gráfica vacía", () => {
  const r = { galaxy: "science", topic: "best", season: 2 };
  assert.equal(paginaDelResultado(r), "/r/science/best?season=2");
  assert.equal(paginaDelResultado({ ...r, saved: true }), "/r/science/best");
});

test("las barras se miden contra el primero", () => {
  const rows = [{ votes: 4 }, { votes: 1 }, { votes: 0 }];
  assert.deepEqual(rows.map((r) => parteDelPrimero(r.votes, rows)), [100, 25, 0]);
  assert.equal(parteDelPrimero(0, [{ votes: 0 }]), 0);
});
