import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { botones, esLoMismo, MOTIVOS, motivoConocido, siguePorElCaminoDeSiempre, type Luz, type Respuesta } from "./asistente.ts";
import { ES } from "./i18n/es.ts";
import { EN } from "./i18n/en.ts";
import { JA } from "./i18n/ja.ts";
import { KO } from "./i18n/ko.ts";
import { PT } from "./i18n/pt.ts";
import { DE } from "./i18n/de.ts";

const REGLAS = readFileSync(new URL("../../indexer/voteranking_indexer/proposal_rules.py", import.meta.url), "utf8");
const DEL_LECTOR = new Map([...REGLAS.matchAll(/^    "(\w+)": Reason\((GREEN|YELLOW|RED),/gm)].map((m) => [m[1], m[2].toLowerCase()]));

const respuesta = (light: Luz, con: Partial<Respuesta> = {}): Respuesta =>
  ({ id: 1, light, reason: "unsure", suggestion: null, review: null, ...con });
const VERSION = { title: "Una version", text: "Con otras palabras" };

test("los motivos son los mismos que en el lector", () => {
  const conExplicacion = [...DEL_LECTOR].filter(([, luz]) => luz !== "green").map(([motivo]) => motivo);
  assert.ok(conExplicacion.length > 15);
  assert.deepEqual([...MOTIVOS].sort(), conExplicacion.sort());
});

test("cada motivo se explica en los seis idiomas, con qué pasa y cómo sí se puede", () => {
  for (const [idioma, d] of Object.entries({ ES, EN, JA, KO, PT, DE })) {
    assert.deepEqual(Object.keys(d.asistente.motivos).sort(), [...MOTIVOS].sort(), idioma);
    for (const [motivo, { que, como }] of Object.entries(d.asistente.motivos)) {
      assert.ok(que.length > 5 && como.length > 5, `${idioma} ${motivo}`);
      // Una línea de teléfono o dos: quien propone no viene a leer reglas.
      assert.ok(que.length <= 130, `${idioma} ${motivo}: ${que.length}`);
    }
  }
});

test("lo rojo siempre deja pedir una persona, y lo amarillo siempre se puede publicar", () => {
  assert.deepEqual(botones(respuesta("green")), []);
  assert.deepEqual(botones(respuesta("yellow")), ["publicar", "cambiar"]);
  assert.deepEqual(botones(respuesta("yellow", { suggestion: VERSION })), ["usar", "comoEsta", "cambiar"]);
  assert.deepEqual(botones(respuesta("red")), ["persona", "cambiar"]);
  assert.deepEqual(botones(respuesta("red", { suggestion: VERSION })), ["usar", "persona", "cambiar"]);
});

test("lo rojo nunca ofrece publicar lo escrito, ni pedir dos veces", () => {
  for (const review of [null, "waiting", "approved", "declined"] as const) {
    const b = botones(respuesta("red", { review, suggestion: VERSION }));
    assert.ok(!b.includes("comoEsta") && !b.includes("publicar"));
    assert.equal(b.includes("persona"), review === null);
  }
});

test("un motivo nuevo del lector no rompe la pantalla", () => {
  assert.equal(motivoConocido("investment"), "investment");
  assert.equal(motivoConocido("algo_nuevo"), "unsure");
  assert.equal(motivoConocido("constructor"), "unsure");
});

test("si el asistente falla, la propuesta sigue; si falla la propuesta, no", () => {
  for (const c of ["assistant_off", "assistant_busy", "no_server"]) assert.ok(siguePorElCaminoDeSiempre(c), c);
  for (const c of ["muted", "sign_in", "needs_person", "too_short", undefined]) assert.ok(!siguePorElCaminoDeSiempre(c), String(c));
});

test("la respuesta deja de valer cuando cambia el texto", () => {
  assert.ok(esLoMismo(VERSION, { title: " Una version ", text: "Con otras palabras\n" }));
  assert.ok(!esLoMismo(VERSION, { ...VERSION, text: "Con más palabras" }));
});
