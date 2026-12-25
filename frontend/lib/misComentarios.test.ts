import assert from "node:assert/strict";
import { test } from "node:test";
import type { PaginaDeComentarios } from "./comentarios.ts";
import type { Post, Thread, ThreadSummary } from "./forum.ts";
import { rutaDelLector } from "./rutasDelJurado.ts";
import {
  buscarMios, BUSQUEDA_NUEVA, COMENTARIOS_POR_PAGINA, HILOS_POR_PAGINA, leerTanda, quedan, TANDA, TANDAS_SOLAS, type Busqueda,
} from "./misComentarios.ts";

const YO = "rYo";
const mensaje = (id: number, con: Partial<Post> = {}): Post => ({
  id, author: "rOtra", author_role: "fan", created_at: "2026-12-24T20:00:00Z", edited_at: null, hidden: false, deleted: false,
  body: `mensaje ${id}`, mine: false, lang: "es", reply_to: null, branch: null, backs: null, support: 0, ...con,
});
const hilo = (id: number, con: Partial<ThreadSummary> = {}): ThreadSummary => ({
  id, kind: "comments", title: `Comments: ${id}`, author: "rOtra", author_role: "fan", created_at: "", last_post_at: "", post_count: 1, hidden: false,
  locked: false, topic: { galaxy: "g", slug: `tema-${id}`, title: `Tema ${id}` }, proposal: null, ...con,
});
const pagina = (id: number, comments: Post[], con: Partial<PaginaDeComentarios> = {}): PaginaDeComentarios => ({
  topic: { galaxy: "g", slug: `tema-${id}`, title: `Tema ${id}` }, thread_id: id, hidden: false, locked: false, open: true, count: comments.length,
  comments, more: false, max_length: 1000, candidates: [{ candidate: "baklava", name: "Baklava" }], ...con,
});

/** Un lector de mentira: contesta lo que se le pone y apunta lo que le piden. */
function lector(rutas: Record<string, unknown>) {
  const pedidos: string[] = [];
  const pedir = async <T,>(ruta: string): Promise<T> => {
    pedidos.push(ruta);
    assert.ok(rutaDelLector(ruta.split("?")[0].split("/")), `el puente no atiende ${ruta}`);
    const que = Object.entries(rutas).find(([r]) => ruta.startsWith(r))?.[1];
    const dato = typeof que === "function" ? (que as (r: string) => unknown)(ruta) : que;
    if (dato === undefined) throw new Error(`404 ${ruta}`);
    return dato as T;
  };
  return { pedidos, con: { yo: YO, idioma: "es", pedir } };
}

test("junta lo suyo de los temas y de los hilos, de lo más nuevo a lo más viejo", async () => {
  const { con } = lector({
    "threads?": [hilo(1), hilo(2, { kind: "discussion", title: "¿Y Plutón?", topic: null, lang: "es" })],
    "topics/tema-1/comments": pagina(1, [
      mensaje(9, { mine: true, backs: "baklava", support: 3 }), mensaje(8), mensaje(5, { mine: true, branch: 4, reply_to: 4 }), mensaje(4), mensaje(3, { mine: true, deleted: true, body: "" }),
    ]),
    "threads/2": { ...hilo(2, { kind: "discussion", title: "¿Y Plutón?", topic: null, lang: "es" }), posts: [mensaje(6), mensaje(7, { mine: true })] } as Thread,
  });
  const b = await buscarMios(con);
  assert.deepEqual(b.mios.map((m) => m.id), [9, 7, 5], "lo que retiró no sale");
  assert.equal(quedan(b), false);
  const [primero, segundo] = b.mios;
  assert.deepEqual([primero.titulo, primero.tituloLang, primero.defiende, primero.support, primero.topic], ["Tema 1", undefined, "Baklava", 3, { slug: "tema-1" }]);
  assert.deepEqual([segundo.titulo, segundo.tituloLang, segundo.kind, segundo.thread_id, segundo.topic], ["¿Y Plutón?", "es", "discussion", 2, null]);
});

test("abrir la pestaña pide la lista y una tanda; lo que empezó va primero", async () => {
  const hilos = Array.from({ length: 20 }, (_, i) => hilo(i + 1));
  hilos[15].author = YO;
  const { con, pedidos } = lector({ "threads?": hilos, "topics/tema-16/": pagina(16, [mensaje(40, { mine: true })]), "topics/": pagina(0, []) });
  const b = await buscarMios(con);
  assert.equal(pedidos.length, 1 + TANDA);
  assert.match(pedidos[1], /^topics\/tema-16\/comments/);
  assert.deepEqual(b.mios.map((m) => m.id), [40]);
  assert.equal(quedan(b), true, "quedan otras por leer si las pide");
});

test("si no aparece nada suyo lee otra tanda sola, y luego pregunta", async () => {
  const { con, pedidos } = lector({ "threads?": Array.from({ length: 30 }, (_, i) => hilo(i + 1)), "topics/": pagina(0, [mensaje(1)]) });
  const b = await buscarMios(con);
  assert.equal(pedidos.length, 1 + TANDA * TANDAS_SOLAS);
  assert.deepEqual([b.mios.length, quedan(b), b.porLeer.length], [0, true, 30 - TANDA * TANDAS_SOLAS]);
});

test("un tema con más comentarios sigue donde se quedó, y las listas largas llegan por páginas", async () => {
  const viejos = Array.from({ length: COMENTARIOS_POR_PAGINA }, (_, i) => mensaje(200 - i));
  const { con, pedidos } = lector({
    "threads?": (r: string) => (r.includes("offset=0&") ? Array.from({ length: HILOS_POR_PAGINA }, (_, i) => hilo(i + 1)) : [hilo(500)]),
    "topics/tema-1/": (r: string) => (r.includes("before=151") ? pagina(1, [mensaje(150, { mine: true })]) : pagina(1, [...viejos, mensaje(90, { branch: 160 })], { more: true })),
    "topics/": pagina(0, []),
  });
  let b: Busqueda = BUSQUEDA_NUEVA;
  let vueltas = 0;
  while (quedan(b)) { b = await leerTanda(b, con); vueltas++; }
  assert.deepEqual(b.mios.map((m) => m.id), [150]);
  assert.ok(pedidos.some((r) => r.startsWith("threads?") && r.includes(`offset=${HILOS_POR_PAGINA}&`)));
  assert.ok(pedidos.some((r) => r.startsWith("topics/tema-500/")));
  assert.equal(vueltas, Math.ceil(102 / TANDA));
});

test("una conversación que falla se intenta otra vez al final; si fallan todas, se dice", async () => {
  let intentos = 0;
  const { con } = lector({
    "threads?": [hilo(1), hilo(2)],
    "topics/tema-1/": () => (intentos++ ? pagina(1, [mensaje(9, { mine: true })]) : undefined),
    "topics/tema-2/": pagina(2, [mensaje(5, { mine: true })]),
  });
  const primera = await buscarMios(con);
  assert.deepEqual([primera.mios.map((m) => m.id), quedan(primera)], [[5], true]);
  const segunda = await leerTanda(primera, con);
  assert.deepEqual([segunda.mios.map((m) => m.id), quedan(segunda)], [[9, 5], false]);

  await assert.rejects(buscarMios(lector({ "threads?": [hilo(1)] }).con), /404/);
  await assert.rejects(buscarMios(lector({}).con), /404/);
});

test("sin conversaciones, no hay nada y no queda nada", async () => {
  const { con, pedidos } = lector({ "threads?": [] });
  const b = await buscarMios(con);
  assert.deepEqual([b.mios, quedan(b), pedidos.length], [[], false, 1]);
});
