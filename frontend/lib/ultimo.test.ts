import { test } from "node:test";
import assert from "node:assert/strict";
import { conToque, DIAS_DEL_ULTIMO, leerUltimo, temaCorto, temaParaElCandidato, type Ultimo } from "./ultimo.ts";
import { DICCIONARIOS } from "./i18n/index.ts";

const AHORA = Date.parse("2026-12-24T22:00:00Z");
const tema = { galaxy: "space", topic: "most-fascinating-planet", title: "What is the most fascinating planet?", lang: "en" };
const saturno: Ultimo = { ...tema, candidate: "saturn", name: "Saturn", at: AHORA };

test("lo guardado se lee tal como se escribió", () => {
  assert.deepEqual(leerUltimo(JSON.stringify(saturno), AHORA + 1000), saturno);
  const { candidate: _c, name: _n, ...solo } = saturno;
  assert.deepEqual(leerUltimo(JSON.stringify(solo), AHORA), solo);
});

test("lo que no se entiende, y lo de hace más de noventa días, cuenta como nada", () => {
  for (const malo of [null, "", "{", "[]", "null", "7", JSON.stringify({ ...saturno, topic: 5 }), JSON.stringify({ ...saturno, title: "" }),
    JSON.stringify({ ...saturno, title: "x".repeat(301) }), JSON.stringify({ ...saturno, at: "ayer" })]) {
    assert.equal(leerUltimo(malo, AHORA), null, String(malo));
  }
  const limite = DIAS_DEL_ULTIMO * 86_400_000;
  assert.ok(leerUltimo(JSON.stringify(saturno), AHORA + limite));
  assert.equal(leerUltimo(JSON.stringify(saturno), AHORA + limite + 1), null);
});

test("un nombre sin candidato no se cree, y nada de más entra", () => {
  const raro = JSON.stringify({ ...saturno, candidate: "", script: "x" });
  assert.deepEqual(leerUltimo(raro, AHORA), { ...tema, at: AHORA });
});

test("gana lo más reciente: otro tema suelta al candidato de antes", () => {
  const nuevo = conToque(saturno, { galaxy: "food", topic: "best-fruit", title: "Best fruit", lang: "en" }, AHORA + 5);
  assert.deepEqual(nuevo, { galaxy: "food", topic: "best-fruit", title: "Best fruit", lang: "en", at: AHORA + 5 });
});

test("volver a abrir el mismo tema no suelta al candidato, y tocar a otro lo cambia", () => {
  assert.deepEqual(conToque(saturno, tema, AHORA + 5), { ...saturno, at: AHORA + 5 });
  assert.equal(conToque(saturno, { ...tema, candidate: "mars", name: "Mars" }, AHORA).name, "Mars");
});

test("el nombre se dice en el idioma de la página, o no se dice", () => {
  const es = { ...tema, title: "¿Cuál es el planeta más fascinante?", lang: "es" };
  assert.equal(conToque(saturno, es, AHORA, { saturn: "Saturno" }).name, "Saturno");
  // Sin saber cómo se llama en ese idioma, no se arrastra el nombre en inglés.
  assert.equal("name" in conToque(saturno, es, AHORA), false);
});

test("un candidato que compite en varios temas queda en el que ya estaba cargado, y si no, en el más movido", () => {
  const temas = [{ topic: "best-sky-object" }, { topic: "most-fascinating-planet" }];
  assert.equal(temaParaElCandidato(saturno, temas), temas[1]);
  assert.equal(temaParaElCandidato(null, temas), temas[0]);
  assert.equal(temaParaElCandidato(saturno, []), null);
});

test("el tema en corto dice lo que lo distingue, en los seis idiomas", () => {
  assert.equal(temaCorto("What is the most fascinating planet?"), "Most fascinating planet");
  assert.equal(temaCorto("¿Cuál es el planeta más fascinante?"), "Planeta más fascinante");
  assert.equal(temaCorto("Qual é o planeta mais fascinante?"), "Planeta mais fascinante");
  assert.equal(temaCorto("Which wizard is the most powerful?"), "Most powerful wizard");
  assert.equal(temaCorto("Which wizard has the most charisma?"), "Which wizard has the most charisma");
  assert.equal(temaCorto("Was ist der faszinierendste Planet?"), "Der faszinierendste Planet");
  assert.equal(temaCorto("Welcher Planet ist der faszinierendste?"), "Planet: der faszinierendste");
  assert.equal(temaCorto("最も魅力的な惑星は？"), "最も魅力的な惑星");
  assert.equal(temaCorto("가장 매력적인 행성은?"), "가장 매력적인 행성");
  // Un título que no es pregunta se queda como está, y uno raro no se vacía.
  assert.equal(temaCorto("Best fruit"), "Best fruit");
  assert.equal(temaCorto("What is the?"), "The");
  assert.equal(temaCorto("?"), "?");
  assert.equal(Object.keys(DICCIONARIOS).length, 6);
});
