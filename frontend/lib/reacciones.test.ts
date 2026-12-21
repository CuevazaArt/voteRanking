import { test } from "node:test";
import assert from "node:assert/strict";
import { armarRamas, ordenarRamas } from "./conversacion.ts";
import type { Post } from "./forum.ts";
import { bandos, conReaccion } from "./reacciones.ts";

test("poner y quitar una reacción cuenta personas, no toques", () => {
  const nada = { reactions: { applause: 2 }, reacted: [], support: 2 };
  const una = conReaccion(nada, "applause", true);
  assert.deepEqual(una, { reactions: { applause: 3 }, reacted: ["applause"], support: 3 });
  const dos = conReaccion(una, "fun", true);
  assert.deepEqual(dos, { reactions: { applause: 3, fun: 1 }, reacted: ["applause", "fun"], support: 3 });
  // Ponerla dos veces no suma.
  assert.equal(conReaccion(dos, "fun", true), dos);
  const menos = conReaccion(conReaccion(dos, "fun", false), "applause", false);
  assert.deepEqual(menos, nada);
});

test("cada persona defiende a uno: el último que eligió", () => {
  const p = (id: number, author: string, backs: string | null) => ({ id, author, backs });
  const lista = bandos([p(1, "ana", "saturn"), p(2, "beto", "jupiter"), p(4, "ana", "jupiter"), p(3, "caro", null), p(5, "dani", "saturn")],
    [{ candidate: "jupiter", name: "Jupiter" }]);
  assert.deepEqual(lista, [
    { candidato: { candidate: "jupiter", name: "Jupiter" }, personas: 2 },
    { candidato: { candidate: "saturn" }, personas: 1 },
  ]);
  assert.deepEqual(bandos([p(1, "ana", null)], []), []);
});

test("una respuesta muy apoyada sube a su rama", () => {
  const p = (id: number, support?: number, branch: number | null = null) => ({ id, support, branch, reply_to: branch }) as Post;
  const orden = ordenarRamas(armarRamas([p(1, 2), p(2), p(3, 1), p(4, 5, 3)]), "apoyadas").map((r) => r.raiz.id);
  assert.deepEqual(orden, [3, 1, 2]);
});
