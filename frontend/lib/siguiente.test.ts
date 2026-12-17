import assert from "node:assert/strict";
import { test } from "node:test";
import { destino, deTendencias, foroDe, siguientes, unir, type Sugerencia } from "./siguiente.ts";

const aqui = { community: "planets", ranking: "general" };
const hermanos = [
  { ranking: "mas-bello", title: "¿Cuál es el planeta más bello?" },
  { ranking: "mas-misterioso", title: "¿Cuál es el planeta más misterioso?" },
  { ranking: "mas-habitable", title: "¿Cuál es el planeta más habitable?" },
];
const tendencia = (community: string, ranking: string, recent_votes = 3) =>
  ({ community, ranking, title: `Ranking ${community}/${ranking}`, recent_votes });

test("primero van las dimensiones hermanas y se deja un lugar a una tendencia", () => {
  const out = siguientes(aqui, hermanos, [tendencia("animales", "general", 9), tendencia("fruits", "general")]);
  assert.deepEqual(out.map((s) => [s.community, s.ranking, s.motivo]), [
    ["planets", "mas-bello", "dimension"],
    ["planets", "mas-misterioso", "dimension"],
    ["animales", "general", "tendencia"],
  ]);
  assert.equal(out[2].recientes, 9);
  assert.equal(out[0].recientes, undefined);
});

test("nunca se propone el ranking que se está viendo, ni dos veces el mismo", () => {
  const out = siguientes(
    aqui,
    [{ ranking: "general", title: "El mismo" }, hermanos[0]],
    [tendencia("planets", "general"), tendencia("planets", "mas-bello"), tendencia("flowers", "general")],
  );
  assert.deepEqual(out.map((s) => `${s.community}/${s.ranking}`), ["planets/mas-bello", "flowers/general"]);
});

test("sin hermanos, las tendencias llenan la lista hasta el límite", () => {
  const tendencias = ["a", "b", "c", "d"].map((c) => tendencia(c, "general"));
  assert.deepEqual(siguientes(aqui, [], tendencias).map((s) => s.community), ["a", "b", "c"]);
  assert.deepEqual(siguientes(aqui, [], tendencias, 1).map((s) => s.community), ["a"]);
  assert.deepEqual(siguientes(aqui, [], []), []);
});

test("en la portada, el ranking del tema votado va antes que las tendencias", () => {
  const tema: Sugerencia = { community: "animales", ranking: "general", title: "¿Cuál es el animal favorito?", motivo: "tema" };
  const out = unir({ community: "sitio", ranking: "temas" }, 3, [tema], deTendencias([
    tendencia("animales", "general"), tendencia("fruits", "general"), tendencia("flowers", "general"), tendencia("memes", "general"),
  ]));
  assert.deepEqual(out.map((s) => [s.community, s.motivo]), [["animales", "tema"], ["fruits", "tendencia"], ["flowers", "tendencia"]]);
});

test("una sugerencia vacía o sin título se salta", () => {
  const sinTitulo: Sugerencia = { community: "x", ranking: "y", title: "", motivo: "tema" };
  assert.deepEqual(unir(null, 3, [null, undefined, sinTitulo], deTendencias([tendencia("fruits", "general")])).map((s) => s.community), ["fruits"]);
});

test("la dirección escapa lo que no cabe en una dirección", () => {
  assert.equal(destino({ community: "wizards", ranking: "más poderoso" }), "/r/wizards/m%C3%A1s%20poderoso");
  assert.equal(foroDe("wizards", "most-powerful"), "/forum?community=wizards&ranking=most-powerful");
});

test("en una familia por región, las otras regiones se proponen con su propio motivo", () => {
  const aqui = { community: "desserts", ranking: "mejor-postre-es" };
  const out = siguientes(
    aqui,
    [
      { ranking: "mejor-postre-en", title: "Mejor postre · English", motivo: "region" },
      { ranking: "mejor-postre-ja", title: "Mejor postre · 日本語", motivo: "region" },
      { ranking: "mas-dulce", title: "El más dulce" },
    ],
    [{ community: "animales", ranking: "general", title: "Animales", recent_votes: 4 }],
  );
  assert.deepEqual(out.map((s) => [s.ranking, s.motivo]), [
    ["mejor-postre-en", "region"], ["mejor-postre-ja", "region"], ["general", "tendencia"],
  ]);
  assert.ok(out.every((s) => s.community === (s.motivo === "tendencia" ? "animales" : "desserts")));
});
