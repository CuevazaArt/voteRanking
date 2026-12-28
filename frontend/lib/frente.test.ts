import assert from "node:assert/strict";
import { test } from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { candidatosDe, cimaDe, frentePrimero, TEMAS_AL_FRENTE, temaQueAbre } from "./frente.ts";
import type { TodosLosCandidatos, TopicSummary } from "./types.ts";

const tema = (topic: string, votes: number, extra: Partial<TopicSummary> = {}): TopicSummary =>
  ({ galaxy: "g", topic, title: topic, status: "active", votes, season: 1, ...extra }) as TopicSummary;

test("los ocho temas del frente, sin repetir, y todos existen en el catálogo", () => {
  assert.equal(TEMAS_AL_FRENTE.length, 8);
  assert.equal(new Set(TEMAS_AL_FRENTE).size, 8);
  const carpeta = new URL("../../indexer/voteranking_indexer/fundacion/", import.meta.url);
  const catalogo = readdirSync(carpeta).filter((n) => n.endsWith(".json")).map((n) => readFileSync(new URL(n, carpeta), "utf8")).join();
  for (const slug of TEMAS_AL_FRENTE) assert.ok(catalogo.includes(`"${slug}"`), slug);
});

test("el frente es para gente técnica de XRPL: va primero el consenso, y las frases cripto ya no van", () => {
  // Decidido el 28 de diciembre de 2026: el tema de frases cripto sigue en el catálogo, fuera del frente.
  assert.equal(TEMAS_AL_FRENTE[0], "best-consensus", "con los mismos votos abre el primero de la lista");
  assert.ok(!TEMAS_AL_FRENTE.includes("most-iconic-crypto-phrase"));
  // La criptografía queda a la vista: es el tema con el que un invitado técnico prueba su primer voto.
  assert.ok(TEMAS_AL_FRENTE.includes("most-elegant-crypto-idea"));
});

test("frentePrimero: los de la lista van en su orden y no se pierde ninguno", () => {
  const temas = ["z", "b", "a", "y"];
  assert.deepEqual(frentePrimero(temas, (t) => t, ["a", "no-existe", "b"]), { frente: ["a", "b"], resto: ["z", "y"] });
  assert.deepEqual(frentePrimero(temas, (t) => t, []), { frente: [], resto: temas });
});

test("temaQueAbre: el del frente con más votos; si empatan, el primero de la lista", () => {
  const lista = ["uno", "dos", "tres"];
  assert.equal(temaQueAbre([tema("tres", 0), tema("dos", 0), tema("uno", 0)], lista)?.topic, "uno", "sin votos abre el primero");
  assert.equal(temaQueAbre([tema("uno", 1), tema("tres", 4), tema("dos", 4)], lista)?.topic, "dos");
  assert.equal(temaQueAbre([tema("fuera", 900), tema("tres", 0)], lista)?.topic, "tres", "los demás no le ganan a los del frente");
});

test("temaQueAbre: no abre con un tema que no se puede votar, y sin ninguno del frente usa los demás", () => {
  const lista = ["uno", "dos"];
  assert.equal(temaQueAbre([tema("uno", 9, { status: "archived" }), tema("dos", 0)], lista)?.topic, "dos");
  assert.equal(temaQueAbre([tema("uno", 9, { is_group: true }), tema("dos", 5, { season: null }), tema("otro", 1), tema("mas", 3)], lista)?.topic, "mas");
  assert.equal(temaQueAbre([], lista), null);
});

test("cimaDe: nadie sin votos, uno solo o todos los empatados", () => {
  const f = (candidate: string, votes: number, name?: string) => ({ candidate, votes, name });
  assert.deepEqual(cimaDe([f("a", 0), f("b", 0)]), { votos: 0, quienes: [] });
  assert.deepEqual(cimaDe([]), { votos: 0, quienes: [] });
  assert.deepEqual(cimaDe([f("a", 1, "A"), f("b", 0)]), { votos: 1, quienes: [{ id: "a", nombre: "A" }] });
  assert.deepEqual(cimaDe([f("a", 2), f("b", 1), f("c", 2)]).quienes.map((q) => q.id), ["a", "c"]);
});

test("candidatosDe: sin respuesta del lector no se inventa nada", () => {
  assert.equal(candidatosDe(null, "a"), null);
  assert.equal(candidatosDe({ topics: [] } as unknown as TodosLosCandidatos, "a"), null);
});
