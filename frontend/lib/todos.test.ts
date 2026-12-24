import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { imagenDe } from "./imagenes.ts";
import { tramos } from "./mapaDeCinta.ts";
import { enFila, hayVotos, MINIMO, MUESTRA, muestraGrande, pruebaDe, vestir } from "./todos.ts";

const r = (ranking: string, votos: Record<string, number>, community = "c") =>
  ({ community, ranking, candidates: Object.entries(votos).map(([candidate, votes]) => ({ candidate, votes })) });
const orden = (p: { candidate: string; lugar: number | null }[]) => p.map((x) => `${x.candidate}:${x.lugar}`);

test("ordena por la parte de los votos de su propio ranking, no por el número de votos", () => {
  // En el grande, 60 de 200 es 30 %; en el chico, 6 de 10 es 60 %.
  const fila = enFila([r("grande", { a: 60, b: 140 }), r("chico", { c: 6, d: 4 })]);
  assert.deepEqual(orden(fila), ["b:1", "c:2", "d:3", "a:4"]);
  assert.equal(fila[1].total, 10);
});

test("la misma parte comparte lugar, aunque una división no lo diría igual; antes va quien juntó más votos", () => {
  const fila = enFila([r("x", { a: 4, b: 8 }), r("y", { c: 8, d: 16 }), r("z", { e: 1, f: 9 })]);
  assert.deepEqual(orden(fila), ["f:1", "d:2", "b:2", "c:4", "a:4", "e:6"]);
});

test("sin votos van al final, sin lugar; un ranking vacío no divide entre cero", () => {
  const fila = enFila([r("x", { a: 0, b: 0 }), r("y", { c: 0, d: 10 })]);
  assert.deepEqual(orden(fila), ["d:1", "a:null", "b:null", "c:null"]);
  assert.deepEqual(enFila([]), []);
  assert.equal(hayVotos([r("x", { a: 0 })]), false);
  assert.equal(hayVotos([r("x", { a: 1 })]), true);
});

test("un ranking con menos de 10 votos no da lugar: el único voto no llega al podio", () => {
  assert.equal(MINIMO, 10);
  const fila = enFila([r("uno", { solo: 1, nadie: 0 }), r("nueve", { a: 9 }), r("diez", { b: 6, c: 4 }), r("grande", { d: 30, e: 70 })]);
  // Primero los que tienen lugar, luego los que esperan, al final los que no tienen votos.
  assert.deepEqual(orden(fila), ["e:1", "b:2", "c:3", "d:4", "a:null", "solo:null", "nadie:null"]);
  assert.deepEqual(fila.filter((p) => p.espera).map((p) => p.candidate), ["a", "solo"]);
  // El que junta los 10 deja de esperar.
  assert.deepEqual(orden(enFila([r("nueve", { a: 9, z: 1 })])), ["a:1", "z:2"]);
});

test("con los pocos votos de un sitio que empieza, nadie toma lugar y no hay podio", () => {
  const fila = enFila([r("x", { a: 1, b: 0 }), r("y", { c: 1, d: 0, e: 0 })]);
  assert.deepEqual(tramos(fila).map((t) => [t.tipo, t.cuantas, t.montones.length]), [["espera", 2, 2], ["sinVotos", 3, 1]]);
});

test("quien compite en dos rankings sale una vez por cada uno, y no toca lo que recibe", () => {
  const datos = [r("x", { mango: 3, uva: 1 }), r("y", { mango: 1, sol: 1 })];
  const copia = structuredClone(datos);
  const fila = enFila(datos);
  assert.deepEqual(fila.filter((p) => p.candidate === "mango").map((p) => p.id), ["c/x/mango", "c/y/mango"]);
  assert.equal(new Set(fila.map((p) => p.id)).size, fila.length);
  assert.deepEqual(datos, copia);
});

test("la muestra sale de los catálogos fundadores, con su dibujo propio, y conserva sus votos al traducirse", () => {
  const dir = join(import.meta.dirname, "../../indexer/voteranking_indexer/fundacion");
  const catalogos = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")));
  const nombres = new Map(catalogos.flatMap((c) => c.nodes.map((n: { slug: string; name: string }) => [n.slug, n.name])));
  for (const m of MUESTRA) {
    const real = catalogos.flatMap((c) => c.rankings).find((x) => x.community === m.community && x.slug === m.ranking);
    assert.ok(real, `${m.community}/${m.ranking} no está en un catálogo`);
    assert.equal(m.title, real.title);
    const compiten = new Set(real.candidates.map((x: string | { slug: string }) => (typeof x === "string" ? x : x.slug)));
    for (const c of m.candidates) {
      assert.ok(compiten.has(c.candidate), c.candidate);
      assert.equal(c.name, nombres.get(c.candidate));
      assert.ok(imagenDe(c.candidate), `${c.candidate} sin dibujo`);
    }
  }
  const es = vestir(MUESTRA, [{ community: "flavors", ranking: "best-fruit", title: "¿Cuál es la mejor fruta?", nombres: { strawberry: "Fresa" } }]);
  const fruta = es.find((x) => x.ranking === "best-fruit")!;
  assert.equal(fruta.title, "¿Cuál es la mejor fruta?");
  assert.deepEqual(fruta.candidates.slice(0, 2).map((c) => [c.name, c.votes]), [["Mango", 34], ["Fresa", 21]]);
  assert.equal(enFila(es)[0].id, enFila(MUESTRA)[0].id);
});

test("la prueba con muchos: los que se piden, siempre iguales, con empates y sin votos", () => {
  const hacer = (n: number) => enFila(muestraGrande(n, (i) => `C${i}`, (i) => `R${i}`));
  for (const n of [1, 7, 368, 1000]) {
    const fila = hacer(n);
    assert.equal(fila.length, n);
    assert.equal(new Set(fila.map((p) => p.id)).size, n, "nadie repetido");
    assert.deepEqual(fila, hacer(n));
  }
  const fila = hacer(1000);
  assert.ok(fila.some((p) => p.lugar === null));
  assert.ok(new Set(fila.map((p) => p.lugar)).size < fila.filter((p) => p.lugar).length, "hay empates");
  assert.ok(tramos(fila).length <= 5, "de lejos cabe");
  assert.equal(pruebaDe("368"), 368);
  for (const malo of [undefined, "", "0", "-3", "2.5", "5001", "mil"]) assert.equal(pruebaDe(malo), null);
});
