import { test } from "node:test";
import assert from "node:assert/strict";
import {
  acomodar, alAzar, caminoA, GALAXIAS_POR_PAGINA, direccion, dondeSeVota, leerDireccion, prepararRed, renglones, unidosA,
  VECINOS_POR_PAGINA, verRed, type Tipo,
} from "./mapa.ts";
import { MARCAS } from "./marcas.ts";
import type { Network } from "./types";

/** Una red de prueba: `c` galaxias, cada una con `r` temas de `k` candidatos y una categoría. */
function redDe(c: number, r: number, k: number): Network {
  const red: Network = { nodes: [], topics: [], edges: [] };
  let n = 0;
  let q = 0;
  const nodo = (kind: string, name: string) => { const id = `node:${++n}`; red.nodes.push({ id, kind, slug: `s${n}`, name }); return id; };
  for (let i = 0; i < c; i++) {
    const com = nodo("galaxy", `Comunidad ${i}`);
    const slug = red.nodes.at(-1)!.slug;
    const cat = nodo("category", `Categoría ${i}`);
    red.edges.push({ type: "belongs-to", source: cat, target: com });
    for (let j = 0; j < r; j++) {
      const rk = `topic:${++q}`;
      red.topics.push({ id: rk, galaxy: slug, slug: `r${q}`, title: `Ranking ${q}`, status: "voting" });
      // La mitad cuelga de la categoría y no directo de su galaxia.
      red.edges.push({ type: "topic-of", source: rk, target: j % 2 ? cat : com });
      for (let m = 0; m < k; m++) red.edges.push({ type: "competes-in", source: nodo("candidate", `Candidato ${n}`), target: rk });
    }
  }
  return red;
}

test("de entrada, las galaxias con sus temas, aunque cuelguen de una categoría", () => {
  const v = verRed(prepararRed(redDe(3, 4, 5)));
  assert.equal(v.centro, null);
  assert.equal(v.nodos.filter((n) => n.anillo === 0).length, 3);
  assert.equal(v.nodos.filter((n) => n.kind === "topic").length, 12);
  assert.equal(v.nodos.filter((n) => n.kind === "candidate").length, 0);
  assert.deepEqual(v.tipos.map((t) => [t.tipo, t.cuantos, t.visible]), [["topic", 12, true], ["category", 3, false]]);
});

test("con centro, lo que está unido a él, y un nivel más si cabe", () => {
  const red = prepararRed(redDe(3, 4, 5));
  const v = verRed(red, { centro: "topic:1" });
  assert.equal(v.nodos[0].id, "topic:1");
  assert.equal(v.nodos.filter((n) => n.padre === "topic:1").length, 6); // cinco candidatos y su comunidad
  assert.ok(v.nodos.some((n) => n.anillo === 2));
  assert.equal(new Set(v.nodos.map((n) => n.id)).size, v.nodos.length, "nada sale dos veces");
  const ids = new Set(v.nodos.map((n) => n.id));
  assert.ok(v.lineas.every((e) => ids.has(e.source) && ids.has(e.target)));
  // Un centro que no existe es la vista de entrada, no un error.
  assert.equal(verRed(red, { centro: "node:9999" }).centro, null);
});

test("los filtros quitan y ponen tipos, y no esconden que existen", () => {
  const red = prepararRed(redDe(2, 2, 4));
  const v = verRed(red, { centro: "topic:1", tipos: ["galaxy"] });
  assert.deepEqual(v.nodos.filter((n) => n.anillo === 1).map((n) => n.kind), ["galaxy"]);
  assert.deepEqual(v.tipos.map((t) => [t.tipo, t.visible]), [["galaxy", true], ["candidate", false]]);
  assert.equal(verRed(red, { centro: "topic:1", tipos: [] }).total, 0);
});

test("solo lo que tuvo votos esta semana, y lo más movido primero", () => {
  const red = prepararRed(redDe(3, 3, 3));
  const actividad = new Map([["topic:5", 9], ["topic:4", 2]]);
  const candidato = unidosA(red, "topic:5").find((id) => red.fichas.get(id)?.kind === "candidate")!;
  const v = verRed(red, { soloActivos: true, actividad });
  assert.deepEqual(v.nodos.map((n) => n.id).filter((id) => id.startsWith("topic")), ["topic:5", "topic:4"]);
  assert.equal(v.nodos.filter((n) => n.anillo === 0).length, 1);
  const c = verRed(red, { centro: "topic:5", soloActivos: true, actividad, brillo: new Map([[candidato, 4]]) });
  const estrellas = c.nodos.filter((n) => n.kind === "candidate" && n.padre === "topic:5");
  assert.deepEqual(estrellas.map((n) => [n.id, n.brillo]), [[candidato, 1]]);
});

test("por grande que sea la red, la vista es chica y las páginas la recorren entera", () => {
  const red = prepararRed(redDe(200, 50, 10));
  assert.ok(red.fichas.size > 100_000);
  const inicio = performance.now();
  const v = verRed(red);
  assert.ok(performance.now() - inicio < 3000);
  assert.ok(v.nodos.length <= GALAXIAS_POR_PAGINA * 13);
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

test("nada se encima: las galaxias y lo que rodea al centro guardan distancia", () => {
  const red = prepararRed(redDe(24, 12, 4));
  for (const aspecto of [0.55, 1, 1.8]) {
    for (const v of [verRed(red), verRed(red, { centro: "topic:1" }), verRed(red, { centro: "node:1" })]) {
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
  assert.equal(acomodar(verRed(prepararRed({ nodes: [], topics: [], edges: [] })), 1).puntos.size, 0);
});

test("el camino sube hasta la comunidad", () => {
  const red = prepararRed(redDe(1, 2, 1));
  assert.deepEqual(caminoA(red, "topic:1").map((c) => c.nombre), ["Comunidad 0", "Ranking 1"]);
  assert.deepEqual(caminoA(red, "node:1").map((c) => c.id), ["node:1"]);
});

test("la dirección se lee y se escribe igual, y lo raro se ignora", () => {
  const casos: { centro: string | null; tipos: Tipo[] | null; soloActivos: boolean; pagina: number }[] = [
    { centro: null, tipos: null, soloActivos: false, pagina: 1 },
    { centro: "node:12", tipos: ["topic", "candidate"], soloActivos: true, pagina: 3 },
    { centro: "topic:3", tipos: [], soloActivos: false, pagina: 1 },
  ];
  for (const c of casos) {
    const p = Object.fromEntries(new URL(direccion(c), "http://x").searchParams);
    assert.deepEqual(leerDireccion(p), { ...c, sorpresa: false });
  }
  assert.equal(direccion({}), "/galaxy");
  assert.deepEqual(leerDireccion({ at: "node:1;drop", page: "-2", show: "<b>", active: "si" }),
    { centro: null, sorpresa: false, tipos: [], soloActivos: false, pagina: 1 });
  assert.equal(leerDireccion({ at: "random" }).sorpresa, true);
  // Un enlace de antes de las palabras del glosario abre lo mismo.
  const viejo = leerDireccion({ at: "ranking:3", show: "ranking,community" });
  assert.deepEqual([viejo.centro, viejo.tipos], ["topic:3", ["topic", "galaxy"]]);
});

test("sorpréndeme siempre cae en algo que existe", () => {
  const red = prepararRed(redDe(2, 2, 2));
  for (const x of [0, 0.4, 0.7, 0.999]) assert.ok(red.fichas.has(alAzar(red, () => x)!));
  assert.equal(alAzar(prepararRed({ nodes: [], topics: [], edges: [] })), null);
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

test("de un candidato se llega a votar en cada tema donde compite, con cualquier filtro", () => {
  const datos = redDe(1, 3, 2);
  const [uno, dos, tres] = datos.topics;
  const compite = datos.edges.find((e) => e.type === "competes-in" && e.target === uno.id)!.source;
  datos.edges.push({ type: "competes-in", source: compite, target: dos.id }, { type: "competes-in", source: compite, target: tres.id });
  tres.status = "proposal"; // todavía no recibe votos
  const red = prepararRed(datos);
  assert.deepEqual(dondeSeVota(red, compite).map((t) => t.id), [uno.id, dos.id]);
  assert.deepEqual(dondeSeVota(red, compite, new Map([[dos.id, 3]])).map((t) => t.id), [dos.id, uno.id], "primero, donde hay movimiento");
  assert.deepEqual(dondeSeVota(red, uno.id).map((t) => t.id), [uno.id]);
  assert.deepEqual(dondeSeVota(red, tres.id), []);
  assert.deepEqual(dondeSeVota(red, datos.nodes[0].id), [], "una galaxia no recibe votos");
  // Con el filtro en categorías el tema no se dibuja, pero votar sigue a la mano.
  assert.equal(verRed(red, { centro: compite, tipos: ["category"] }).nodos.some((n) => n.kind === "topic"), false);
});
