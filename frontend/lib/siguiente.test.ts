import assert from "node:assert/strict";
import { test } from "node:test";
import { destino, deTendencias, foroDe, siguientes, unir, type Sugerencia } from "./siguiente.ts";

const aqui = { galaxy: "planets", topic: "general" };
const hermanos = [
  { topic: "mas-bello", title: "¿Cuál es el planeta más bello?" },
  { topic: "mas-misterioso", title: "¿Cuál es el planeta más misterioso?" },
  { topic: "mas-habitable", title: "¿Cuál es el planeta más habitable?" },
];
const tendencia = (galaxy: string, topic: string, recent_votes = 3) =>
  ({ galaxy, topic, title: `Ranking ${galaxy}/${topic}`, recent_votes });

test("primero van las dimensiones hermanas y se deja un lugar a una tendencia", () => {
  const out = siguientes(aqui, hermanos, [tendencia("animales", "general", 9), tendencia("fruits", "general")]);
  assert.deepEqual(out.map((s) => [s.galaxy, s.topic, s.motivo]), [
    ["planets", "mas-bello", "dimension"],
    ["planets", "mas-misterioso", "dimension"],
    ["animales", "general", "tendencia"],
  ]);
  assert.equal(out[2].recientes, 9);
  assert.equal(out[0].recientes, undefined);
});

test("nunca se propone el tema que se está viendo, ni dos veces el mismo", () => {
  const out = siguientes(
    aqui,
    [{ topic: "general", title: "El mismo" }, hermanos[0]],
    [tendencia("planets", "general"), tendencia("planets", "mas-bello"), tendencia("flowers", "general")],
  );
  assert.deepEqual(out.map((s) => `${s.galaxy}/${s.topic}`), ["planets/mas-bello", "flowers/general"]);
});

test("sin hermanos, las tendencias llenan la lista hasta el límite", () => {
  const tendencias = ["a", "b", "c", "d"].map((c) => tendencia(c, "general"));
  assert.deepEqual(siguientes(aqui, [], tendencias).map((s) => s.galaxy), ["a", "b", "c"]);
  assert.deepEqual(siguientes(aqui, [], tendencias, 1).map((s) => s.galaxy), ["a"]);
  assert.deepEqual(siguientes(aqui, [], []), []);
});

test("en la portada, el tema del tema votado va antes que las tendencias", () => {
  const tema: Sugerencia = { galaxy: "animales", topic: "general", title: "¿Cuál es el animal favorito?", motivo: "tema" };
  const out = unir({ galaxy: "sitio", topic: "temas" }, 3, [tema], deTendencias([
    tendencia("animales", "general"), tendencia("fruits", "general"), tendencia("flowers", "general"), tendencia("memes", "general"),
  ]));
  assert.deepEqual(out.map((s) => [s.galaxy, s.motivo]), [["animales", "tema"], ["fruits", "tendencia"], ["flowers", "tendencia"]]);
});

test("una sugerencia vacía o sin título se salta", () => {
  const sinTitulo: Sugerencia = { galaxy: "x", topic: "y", title: "", motivo: "tema" };
  assert.deepEqual(unir(null, 3, [null, undefined, sinTitulo], deTendencias([tendencia("fruits", "general")])).map((s) => s.galaxy), ["fruits"]);
});

test("la dirección escapa lo que no cabe en una dirección", () => {
  assert.equal(destino({ galaxy: "wizards", topic: "más poderoso" }), "/r/wizards/m%C3%A1s%20poderoso");
  assert.equal(foroDe("wizards", "most-powerful"), "/forum?galaxy=wizards&topic=most-powerful");
});

test("en una familia por región, las otras regiones se proponen con su propio motivo", () => {
  const aqui = { galaxy: "desserts", topic: "mejor-postre-es" };
  const out = siguientes(
    aqui,
    [
      { topic: "mejor-postre-en", title: "Mejor postre · English", motivo: "region" },
      { topic: "mejor-postre-ja", title: "Mejor postre · 日本語", motivo: "region" },
      { topic: "mas-dulce", title: "El más dulce" },
    ],
    [{ galaxy: "animales", topic: "general", title: "Animales", recent_votes: 4 }],
  );
  assert.deepEqual(out.map((s) => [s.topic, s.motivo]), [
    ["mejor-postre-en", "region"], ["mejor-postre-ja", "region"], ["general", "tendencia"],
  ]);
  assert.ok(out.every((s) => s.galaxy === (s.motivo === "tendencia" ? "animales" : "desserts")));
});
