import { test } from "node:test";
import assert from "node:assert/strict";
import { buscar, indexar, type Entrada } from "./busqueda.ts";
import { juntar, parseSeccion } from "./resultados.ts";
import type { SearchResult } from "./types";

const ENTRADAS: Entrada[] = [
  { id: "topic:1", kind: "topic", slug: "best", galaxia: "pets", contexto: ["node:1"], nombres: ["Best pet?", "¿La mejor mascota?", "", "", "", ""] },
  { id: "node:1", kind: "galaxy", slug: "pets", topics: ["topic:1"], nombres: ["Pets", "Mascotas", "", "", "", ""] },
  { id: "node:2", kind: "candidate", slug: "cat", topics: ["topic:1"], nombres: ["Cat", "Gato", "ネコ", "", "", ""] },
];
const indice = indexar(ENTRADAS);
const vacio = (query: string): SearchResult => ({ query, topics: [], candidates: [], nodes: [] });
const con = (q: string, lector: SearchResult, idioma = "es") => juntar(indice, buscar(indice, q, idioma, 50), lector, idioma);

test("con la ficha del lector, sale el lugar y los votos", () => {
  const lector = { ...vacio("ねこ"), candidates: [{ kind: "candidate", slug: "cat", name: "Gato",
    topics: [{ galaxy: "pets", topic: "best", title: "¿La mejor mascota?", position: 1, votes: 7 }] }] };
  const r = con("ねこ", lector);
  assert.deepEqual([r.candidates.length, r.candidates[0].id, r.candidates[0].topics[0].votes], [1, "node:2", 7]);
});

test("un lector que todavía no conoce ids no deja la página sin resultados", () => {
  const r = con("ねこ", vacio("ねこ"));
  assert.equal(r.candidates[0].name, "Gato");
  assert.deepEqual(r.candidates[0].topics, [{ galaxy: "pets", topic: "best", title: "¿La mejor mascota?", position: null, votes: null }]);
});

test("lo que solo vio el lector también sale, y nada se repite", () => {
  const topic = { galaxy: "pets", topic: "best", title: "¿La mejor mascota?" };
  const otro = { galaxy: "pets", topic: "fluffiest", title: "¿La más peluda?" };
  const r = con("mascota", { ...vacio("mascota"), topics: [otro, topic] });
  assert.deepEqual(r.topics.map((x) => x.topic), ["best", "fluffiest"]);
  assert.equal(r.topics.length, 2);
  // Si la web solo halló parecidos y el lector sí tiene algo tal cual, gana el lector.
  const exacto = con("gatto", { ...vacio("gatto"), topics: [otro] });
  assert.deepEqual([exacto.aproximado, exacto.candidates.length, exacto.topics.length], [false, 0, 1]);
  assert.equal(con("gatto", vacio("gatto")).aproximado, true);
});

test("la sección de la dirección solo acepta las que hay", () => {
  assert.equal(parseSeccion("candidates"), "candidates");
  assert.equal(parseSeccion(["topics", "x"]), "topics");
  assert.equal(parseSeccion("otra"), null);
});
