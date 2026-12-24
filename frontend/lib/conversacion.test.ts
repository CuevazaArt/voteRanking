// Pruebas de las ramas de un hilo, su orden y lo nuevo desde la última visita.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  admiteRespuestas, aLaVista, anotarVisita, armarRamas, contestable, direccionDelHilo, leerVisitas, nuevosDesde, nuevosEnHilo,
  ordenarHilos, ordenarRamas, sumarHilos, temasDe, type Visitas,
} from "./conversacion.ts";
import type { Post, ThreadSummary } from "./forum.ts";

const post = (id: number, mas: Partial<Post> = {}): Post => ({
  id, author: "rAna", author_role: "fan", created_at: "2027-01-04T12:00:00Z", edited_at: null,
  hidden: false, deleted: false, body: `m${id}`, mine: false, reply_to: null, branch: null, ...mas,
});
const respuesta = (id: number, a: number, rama: number, mas: Partial<Post> = {}) => post(id, { reply_to: a, branch: rama, ...mas });
const hilo = (id: number, mas: Partial<ThreadSummary> = {}): ThreadSummary => ({
  id, kind: "discussion", title: `Hilo ${id}`, author: "rAna", author_role: "fan", created_at: "2027-01-01T00:00:00Z",
  last_post_at: "2027-01-01T00:00:00Z", post_count: 1, hidden: false, locked: false, ranking: null, nomination: null, ...mas,
});
const forma = (ramas: ReturnType<typeof armarRamas>) => ramas.map((r) => [r.raiz.id, r.respuestas.map((p) => p.id)]);

test("una rama junta las respuestas y las respuestas a esas respuestas", () => {
  const posts = [post(1), respuesta(4, 3, 1), post(2), respuesta(3, 1, 1), respuesta(5, 2, 2)];
  assert.deepEqual(forma(armarRamas(posts)), [[1, [3, 4]], [2, [5]]]);
});

test("una respuesta cuya rama no llegó no se pierde", () => {
  assert.deepEqual(forma(armarRamas([respuesta(9, 8, 7), respuesta(10, 9, 7)])), [[9, []], [10, []]]);
});

test("con un lector anterior cada mensaje va suelto y no se ofrece responder", () => {
  const viejos = [post(1), post(2)].map(({ reply_to: _r, branch: _b, ...p }) => p as Post);
  assert.deepEqual(forma(armarRamas(viejos)), [[1, []], [2, []]]);
  assert.equal(admiteRespuestas(viejos), false);
  assert.equal(admiteRespuestas([post(1)]), true);
});

test("las ramas se ordenan por llegada, por lo último que se dijo o por respuestas", () => {
  const ramas = armarRamas([post(1), post(2), post(3), respuesta(4, 1, 1), respuesta(5, 2, 2), respuesta(6, 2, 2)]);
  const ids = (orden: Parameters<typeof ordenarRamas>[1]) => ordenarRamas(ramas, orden).map((r) => r.raiz.id);
  assert.deepEqual(ids("viejas"), [1, 2, 3]);
  assert.deepEqual(ids("nuevas"), [2, 1, 3]); // la 2 recibió el mensaje más reciente
  assert.deepEqual(ids("respondidas"), [2, 1, 3]);
});

test("una rama larga enseña las primeras, salvo que se busque una de las otras", () => {
  const cinco = [2, 3, 4, 5, 6].map((id) => respuesta(id, 1, 1));
  const ids = (n: number, todas = false, forzadas: number[] = []) => aLaVista(cinco.slice(0, n), todas, new Set(forzadas)).map((p) => p.id);
  assert.deepEqual(ids(5), [2, 3, 4]);
  assert.deepEqual(ids(4), [2, 3, 4, 5]); // esconder una sola no vale un botón
  assert.deepEqual(ids(5, true), [2, 3, 4, 5, 6]);
  assert.deepEqual(ids(5, false, [6]), [2, 3, 4, 5, 6]);
  assert.deepEqual(ids(5, false, [2]), [2, 3, 4]);
});

test("solo se contesta lo que todos pueden leer", () => {
  assert.equal(contestable(post(1)), true);
  for (const mal of [{ hidden: true }, { deleted: true }, { pending: true }, { removed: true }]) {
    assert.equal(contestable(post(1, mal)), false);
  }
});

test("lo nuevo desde la última visita, sin lo propio ni lo que no se lee", () => {
  const posts = [post(1), post(2), post(3, { mine: true }), post(4, { deleted: true }), post(5)];
  assert.deepEqual(nuevosDesde(posts, null), []); // primera visita
  assert.deepEqual(nuevosDesde(posts, 1), [2, 5]);
  assert.deepEqual(nuevosDesde(posts, 5), []);
});

test("la visita se anota, se recuerda y no crece sin fin", () => {
  let visitas: Visitas = anotarVisita({}, 7, [post(1), post(9)], 2, 100);
  assert.deepEqual(visitas, { 7: { hasta: 9, cuenta: 2, at: 100 } });
  assert.deepEqual(leerVisitas(JSON.stringify(visitas)), visitas);
  assert.equal(nuevosEnHilo(hilo(7, { post_count: 5 }), visitas), 3);
  assert.equal(nuevosEnHilo(hilo(7, { post_count: 1 }), visitas), 0);
  assert.equal(nuevosEnHilo(hilo(8, { post_count: 5 }), visitas), 0); // nunca visitado
  for (let i = 0; i < 250; i++) visitas = anotarVisita(visitas, 1000 + i, [post(1)], 1, 200 + i);
  assert.equal(Object.keys(visitas).length, 200);
  assert.equal(visitas[7], undefined);
  for (const raro of [null, "", "x", "[]", "null", '{"7":null}', '{"7":{"hasta":"1"}}', '{"a":{"hasta":1,"cuenta":1,"at":1}}']) {
    assert.deepEqual(leerVisitas(raro), {}, String(raro));
  }
});

test("la lista se ordena igual que en el lector y no repite hilos entre páginas", () => {
  const hilos = [
    hilo(1, { last_post_at: "2027-01-09T00:00:00Z", post_count: 2 }),
    hilo(2, { created_at: "2027-01-05T00:00:00Z", last_post_at: "2027-01-05T00:00:00Z", post_count: 9 }),
    hilo(3, { created_at: "2027-01-08T00:00:00Z", last_post_at: "2027-01-08T00:00:00Z" }),
  ];
  const ids = (orden: Parameters<typeof ordenarHilos>[1]) => ordenarHilos(hilos, orden).map((h) => h.id);
  assert.deepEqual(ids("active"), [1, 3, 2]);
  assert.deepEqual(ids("new"), [3, 2, 1]);
  assert.deepEqual(ids("replies"), [2, 1, 3]);
  assert.deepEqual(sumarHilos(hilos, [hilo(3, { title: "Nuevo" }), hilo(4)]).map((h) => h.title), ["Hilo 1", "Hilo 2", "Nuevo", "Hilo 4"]);
});

test("los temas del filtro salen de los hilos y no se pierden al filtrar", () => {
  const r = (community: string, community_name?: string) => ({ community, community_name, slug: "x", title: "X" });
  const todos = temasDe([hilo(1, { ranking: r("science", "Science") }), hilo(2, { ranking: r("flavors") }), hilo(3)], [],
    (s) => s.toUpperCase(), "en-US");
  assert.deepEqual(todos, [{ slug: "flavors", nombre: "FLAVORS" }, { slug: "science", nombre: "Science" }]);
  assert.deepEqual(temasDe([hilo(1, { ranking: r("science", "Science") })], todos, String, "en-US"), todos);
});

test("la tarjeta de los comentarios de un ranking lleva a su página, al comentario que enseña", () => {
  const ranking = { community: "flavors", slug: "best-fruit", title: "What is the best fruit?" };
  assert.equal(direccionDelHilo({ id: 7, kind: "discussion", ranking }), "/forum/thread/7");
  assert.equal(direccionDelHilo({ id: 7, kind: "comments", ranking, comment: 12 }), "/r/flavors/best-fruit#comment-12");
  assert.equal(direccionDelHilo({ id: 7, kind: "comments", ranking }), "/r/flavors/best-fruit#comments");
});
