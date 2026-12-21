import { test } from "node:test";
import assert from "node:assert/strict";
import {
  acomodar, alAzar, caminoA, COMUNIDADES_POR_PAGINA, direccion, leerDireccion, prepararRed, renglones, unidosA,
  VECINOS_POR_PAGINA, verRed, type Tipo,
} from "./mapa.ts";
import { MARCAS } from "./marcas.ts";
import type { Network } from "./types";

/** Una red de prueba: `c` comunidades, cada una con `r` rankings de `k` candidatos y una categoría. */
function redDe(c: number, r: number, k: number): Network {
  const red: Network = { nodes: [], rankings: [], edges: [] };
  let n = 0;
  let q = 0;
  const nodo = (kind: string, name: string) => { const id = `node:${++n}`; red.nodes.push({ id, kind, slug: `s${n}`, name }); return id; };
  for (let i = 0; i < c; i++) {
    const com = nodo("comunidad", `Comunidad ${i}`);
    const slug = red.nodes.at(-1)!.slug;
    const cat = nodo("categoria", `Categoría ${i}`);
    red.edges.push({ type: "pertenece-a", source: cat, target: com });
    for (let j = 0; j < r; j++) {
      const rk = `ranking:${++q}`;
      red.rankings.push({ id: rk, community: slug, slug: `r${q}`, title: `Ranking ${q}`, status: "voting" });
      // La mitad cuelga de la categoría y no directo de su comunidad.
      red.edges.push({ type: "se-ancla-en", source: rk, target: j % 2 ? cat : com });
      for (let m = 0; m < k; m++) red.edges.push({ type: "compite-en", source: nodo("candidato", `Candidato ${n}`), target: rk });
    }
  }
  return red;
}

test("de entrada, las comunidades con sus rankings, aunque cuelguen de una categoría", () => {
  const v = verRed(prepararRed(redDe(3, 4, 5)));
  assert.equal(v.centro, null);
  assert.equal(v.nodos.filter((n) => n.anillo === 0).length, 3);
  assert.equal(v.nodos.filter((n) => n.kind === "ranking").length, 12);
  assert.equal(v.nodos.filter((n) => n.kind === "candidato").length, 0);
  assert.deepEqual(v.tipos.map((t) => [t.tipo, t.cuantos, t.visible]), [["ranking", 12, true], ["categoria", 3, false]]);
});

test("con centro, lo que está unido a él, y un nivel más si cabe", () => {
  const red = prepararRed(redDe(3, 4, 5));
  const v = verRed(red, { centro: "ranking:1" });
  assert.equal(v.nodos[0].id, "ranking:1");
  assert.equal(v.nodos.filter((n) => n.padre === "ranking:1").length, 6); // cinco candidatos y su comunidad
  assert.ok(v.nodos.some((n) => n.anillo === 2));
  assert.equal(new Set(v.nodos.map((n) => n.id)).size, v.nodos.length, "nada sale dos veces");
  const ids = new Set(v.nodos.map((n) => n.id));
  assert.ok(v.lineas.every((e) => ids.has(e.source) && ids.has(e.target)));
  // Un centro que no existe es la vista de entrada, no un error.
  assert.equal(verRed(red, { centro: "node:9999" }).centro, null);
});

test("los filtros quitan y ponen tipos, y no esconden que existen", () => {
  const red = prepararRed(redDe(2, 2, 4));
  const v = verRed(red, { centro: "ranking:1", tipos: ["comunidad"] });
  assert.deepEqual(v.nodos.filter((n) => n.anillo === 1).map((n) => n.kind), ["comunidad"]);
  assert.deepEqual(v.tipos.map((t) => [t.tipo, t.visible]), [["comunidad", true], ["candidato", false]]);
  assert.equal(verRed(red, { centro: "ranking:1", tipos: [] }).total, 0);
});

test("solo lo que tuvo votos esta semana, y lo más movido primero", () => {
  const red = prepararRed(redDe(3, 3, 3));
  const actividad = new Map([["ranking:5", 9], ["ranking:4", 2]]);
  const candidato = unidosA(red, "ranking:5").find((id) => red.fichas.get(id)?.kind === "candidato")!;
  const v = verRed(red, { soloActivos: true, actividad });
  assert.deepEqual(v.nodos.map((n) => n.id).filter((id) => id.startsWith("ranking")), ["ranking:5", "ranking:4"]);
  assert.equal(v.nodos.filter((n) => n.anillo === 0).length, 1);
  const c = verRed(red, { centro: "ranking:5", soloActivos: true, actividad, brillo: new Map([[candidato, 4]]) });
  const estrellas = c.nodos.filter((n) => n.kind === "candidato" && n.padre === "ranking:5");
  assert.deepEqual(estrellas.map((n) => [n.id, n.brillo]), [[candidato, 1]]);
});

test("por grande que sea la red, la vista es chica y las páginas la recorren entera", () => {
  const red = prepararRed(redDe(200, 50, 10));
  assert.ok(red.fichas.size > 100_000);
  const inicio = performance.now();
  const v = verRed(red);
  assert.ok(performance.now() - inicio < 3000);
  assert.ok(v.nodos.length <= COMUNIDADES_POR_PAGINA * 13);
  const vistas = new Set<string>();
  for (let pagina = 1; pagina <= v.paginas; pagina++) {
    for (const n of verRed(red, { pagina }).nodos) if (n.anillo === 0) vistas.add(n.id);
  }
  assert.equal(vistas.size, 200);
  const c = verRed(red, { centro: "node:1" });
  assert.equal(c.total, 51);
  assert.equal(c.hasta - c.desde + 1, VECINOS_POR_PAGINA);
  assert.equal(verRed(red, { centro: "node:1", pagina: 99 }).pagina, 2, "una página de más es la última");
});

test("nada se encima: las comunidades y lo que rodea al centro guardan distancia", () => {
  const red = prepararRed(redDe(24, 12, 4));
  for (const aspecto of [0.55, 1, 1.8]) {
    for (const v of [verRed(red), verRed(red, { centro: "ranking:1" }), verRed(red, { centro: "node:1" })]) {
      const { puntos, ancho, alto } = acomodar(v, aspecto);
      assert.equal(puntos.size, v.nodos.length);
      const lista = [...puntos.values()];
      for (const [i, a] of lista.entries()) {
        assert.ok(Number.isFinite(a.x) && Math.abs(a.x) <= ancho / 2 + 1e-6 && Math.abs(a.y) <= alto / 2 + 1e-6);
        for (const b of lista.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 20, `${aspecto}: dos cosas en el mismo lugar`);
      }
    }
  }
  // La misma vista siempre queda igual.
  assert.deepEqual(acomodar(verRed(red), 1.5), acomodar(verRed(red), 1.5));
  assert.equal(acomodar(verRed(prepararRed({ nodes: [], rankings: [], edges: [] })), 1).puntos.size, 0);
});

test("el camino sube hasta la comunidad", () => {
  const red = prepararRed(redDe(1, 2, 1));
  assert.deepEqual(caminoA(red, "ranking:1").map((c) => c.nombre), ["Comunidad 0", "Ranking 1"]);
  assert.deepEqual(caminoA(red, "node:1").map((c) => c.id), ["node:1"]);
});

test("la dirección se lee y se escribe igual, y lo raro se ignora", () => {
  const casos: { centro: string | null; tipos: Tipo[] | null; soloActivos: boolean; pagina: number }[] = [
    { centro: null, tipos: null, soloActivos: false, pagina: 1 },
    { centro: "node:12", tipos: ["ranking", "candidato"], soloActivos: true, pagina: 3 },
    { centro: "ranking:3", tipos: [], soloActivos: false, pagina: 1 },
  ];
  for (const c of casos) {
    const p = Object.fromEntries(new URL(direccion(c), "http://x").searchParams);
    assert.deepEqual(leerDireccion(p), { ...c, sorpresa: false });
  }
  assert.equal(direccion({}), "/galaxy");
  assert.deepEqual(leerDireccion({ at: "node:1;drop", page: "-2", show: "<b>", active: "si" }),
    { centro: null, sorpresa: false, tipos: [], soloActivos: false, pagina: 1 });
  assert.equal(leerDireccion({ at: "random" }).sorpresa, true);
});

test("sorpréndeme siempre cae en algo que existe", () => {
  const red = prepararRed(redDe(2, 2, 2));
  for (const x of [0, 0.4, 0.7, 0.999]) assert.ok(red.fichas.has(alAzar(red, () => x)!));
  assert.equal(alAzar(prepararRed({ nodes: [], rankings: [], edges: [] })), null);
});

test("los nombres largos se parten en renglones, también sin espacios", () => {
  assert.equal(renglones("What is the best dessert?"), "What is the best\ndessert?");
  assert.equal(renglones("いちばん魅力的な惑星は？", 18), "いちばん魅力的な惑星\nは？");
  assert.ok(renglones("uno dos tres cuatro cinco seis siete ocho nueve diez once doce", 10).endsWith("…"));
  assert.equal(renglones("Programmiersprachen", 18), "Programmiersprachen"); // una letra de más no la parte
  assert.equal(renglones(""), "");
});

test("cada tipo tiene su forma: ninguna se distingue solo por el color", () => {
  const trazos = Object.values(MARCAS).map((m) => m.trazo);
  assert.equal(new Set(trazos).size, trazos.length);
});
