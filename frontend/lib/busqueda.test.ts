import { test } from "node:test";
import assert from "node:assert/strict";
import { buscar, distancia, indexar, iniciales, plegar, type Entrada } from "./busqueda.ts";
import { abrir, apretar, destinoDe, entradasDeRedes, gruposDe, loDeDentro } from "./nombres.ts";

// en, es, ja, ko, pt, de
const ENTRADAS: Entrada[] = [
  { id: "ranking:1", kind: "ranking", slug: "best-dessert", comunidad: "flavors", contexto: ["node:1"],
    nombres: ["What is the best dessert?", "¿Cuál es el mejor postre?", "いちばんおいしいデザートは？", "최고의 디저트는?", "Qual é a melhor sobremesa?", "Was ist das beste Dessert?"] },
  { id: "node:1", kind: "comunidad", slug: "flavors", rankings: ["ranking:1"], nombres: ["Flavors", "Sabores", "味", "맛", "Sabores", "Genuss"] },
  { id: "node:2", kind: "candidato", slug: "cat", rankings: ["ranking:1"], nombres: ["Cat", "Gato", "ネコ", "고양이", "Gato", "Katze"] },
  { id: "node:3", kind: "candidato", slug: "cheese", rankings: ["ranking:1"], nombres: ["Cheese", "Queso", "チーズ", "치즈", "Queijo", "Käse"] },
  { id: "node:4", kind: "candidato", slug: "harry-potter", rankings: [], nombres: ["Harry Potter", "", "ハリー・ポッター", "해리 포터", "", ""] },
  { id: "node:5", kind: "candidato", slug: "strawberry", rankings: ["ranking:1"], nombres: ["Strawberry", "Fresa", "いちご", "딸기", "Morango", "Erdbeere"] },
  { id: "node:6", kind: "candidato", slug: "c-plus-plus", rankings: [], nombres: ["C++", "", "", "", "", ""] },
  { id: "node:7", kind: "candidato", slug: "greatness", rankings: [], nombres: ["Greatness", "", "", "", "", "Größe"] },
  { id: "node:8", kind: "candidato", slug: "dawn", rankings: [], nombres: ["Birds at dawn", "", "", "", "Pássaros ao amanhecer", ""] },
  { id: "node:9", kind: "candidato", slug: "rose", rankings: [], nombres: ["Rose", "Rosa", "バラ", "장미", "Rosa", "Rose"] },
];
const indice = indexar(ENTRADAS);
const slugs = (q: string, idioma = "en") => buscar(indice, q, idioma).hallazgos.map((h) => h.entrada.slug);
const primero = (q: string, idioma = "en") => slugs(q, idioma)[0];

test("encuentra lo mismo en los seis idiomas, desde cualquier página", () => {
  for (const q of ["cat", "gato", "ネコ", "고양이", "Katze", "KATZE"]) {
    for (const idioma of ["en", "es", "ja", "ko", "pt", "de"]) assert.equal(primero(q, idioma), "cat", `${q} en ${idioma}`);
  }
});

test("dice con qué nombre coincidió solo cuando no es el que se ve", () => {
  assert.equal(buscar(indice, "gato", "en").hallazgos[0].tambien, "Gato");
  assert.equal(buscar(indice, "gato", "es").hallazgos[0].tambien, undefined);
  assert.equal(buscar(indice, "cat", "en").hallazgos[0].tambien, undefined);
});

test("japonés: hiragana y katakana, letras anchas y angostas, y a medio escribir", () => {
  for (const q of ["ねこ", "ネコ", "ﾈｺ", "ね"]) assert.equal(primero(q, "ja"), "cat", q);
  assert.equal(primero("はりー ぽったー"), "harry-potter");
  assert.equal(primero("ハリーポッター"), "harry-potter");
  assert.equal(primero("デザート", "ja"), "best-dessert"); // en medio de la frase, sin espacios
  assert.equal(primero("ＣＡＴ"), "cat");
  // La marca que cambia la letra no se pierde: "ば" no es "は".
  assert.notEqual(plegar("バラ"), plegar("ハラ"));
});

test("coreano: por letras, a media sílaba, sin espacios y por iniciales", () => {
  for (const q of ["고양이", "고양", "고야", "공"]) assert.equal(primero(q, "ko"), "cat", q);
  assert.equal(primero("해리포터"), "harry-potter");
  assert.equal(primero("ㅎㄹㅍㅌ"), "harry-potter");
  assert.equal(iniciales("해리 포터"), "ㅎㄹㅍㅌ");
  assert.equal(plegar("과"), plegar("고") + "ㅏ"); // la vocal compuesta empieza como se teclea
});

test("alemán: con diéresis, sin ella o con dos letras", () => {
  for (const q of ["Käse", "kase", "Kaese", "KAESE"]) assert.equal(primero(q, "de"), "cheese", q);
  for (const q of ["Größe", "grosse", "groesse"]) assert.equal(primero(q, "de"), "greatness", q);
});

test("acentos y signos no estorban, y C++ no es C", () => {
  assert.equal(primero("cual es el mejor postre", "es"), "best-dessert");
  assert.equal(primero("PÁSSAROS", "pt"), "dawn");
  assert.equal(primero("c++"), "c-plus-plus");
  assert.equal(plegar("C#"), "c#");
});

test("varias palabras en cualquier orden, y un ranking también por su comunidad", () => {
  assert.equal(primero("postre mejor", "es"), "best-dessert");
  assert.equal(primero("potter harry"), "harry-potter");
  assert.deepEqual(slugs("flavors"), ["flavors", "best-dessert"]);
  assert.equal(primero("sabores postre", "es"), "best-dessert");
});

test("en medio de una palabra sí, a caballo entre dos no", () => {
  assert.equal(primero("berry"), "strawberry");
  // "Pássaros ao" pegado dice "rosa", pero nadie busca eso.
  assert.deepEqual(slugs("rosa", "es"), ["rose"]);
});

test("perdona errores de dedo solo si no hay nada tal cual, y lo avisa", () => {
  const casos: [string, string][] = [
    ["strawbery", "strawberry"], ["starwberry", "strawberry"], ["harry poter", "harry-potter"], ["hary", "harry-potter"],
    ["desert", "best-dessert"], ["katxe", "cat"], ["ハリーポタ", "harry-potter"],
  ];
  for (const [q, slug] of casos) {
    const r = buscar(indice, q, "en");
    assert.equal(r.hallazgos[0]?.entrada.slug, slug, q);
    assert.equal(r.aproximado, true, q);
  }
  assert.equal(buscar(indice, "cat", "en").aproximado, false);
});

test("lo que no se parece a nada no trae nada", () => {
  for (const q of ["", "   ", "¿?", "xyzzy", "zz", "the zzzzzzz", "%"]) assert.deepEqual(slugs(q), [], JSON.stringify(q));
});

test("la distancia cuenta letras de más, de menos, cambiadas y volteadas", () => {
  assert.equal(distancia("gato", "gato", 2), 0);
  assert.equal(distancia("gtao", "gato", 2), 1);
  assert.equal(distancia("gat", "gatos", 2), 0); // es su principio
  assert.equal(distancia("gat", "gatos", 2, true), 2);
  assert.equal(distancia("abcdef", "uvwxyz", 2), 3); // se rinde en cuanto pasa del tope
});

test("aguanta 10,000 cosas en seis idiomas sin sentirse", () => {
  const silabas = ["ka", "ro", "mi", "tes", "lun", "dor", "vek", "sa", "pri", "zo"];
  const nombre = (n: number) => [0, 1, 2, 3].map((i) => silabas[Math.floor(n / 10 ** i) % 10]).join("");
  const muchos: Entrada[] = Array.from({ length: 10_000 }, (_, i) => ({
    id: `node:${i}`, kind: "candidato", slug: nombre(i), rankings: [], nombres: Array.from({ length: 6 }, (_, k) => nombre((i * 7 + k * 1111) % 10_000)),
  }));
  const grande = indexar(muchos);
  const inicio = performance.now();
  for (const q of ["karomi", "teslxn", "zoprisa", "dor"]) buscar(grande, q, "en");
  // Muy holgado: en una computadora normal son unas decenas de milisegundos por búsqueda.
  assert.ok((performance.now() - inicio) / 4 < 1000);
});

test("la lista de nombres sale de la red en cada idioma y viaja sin perder nada", () => {
  const base = {
    nodes: [{ id: "node:1", kind: "comunidad", slug: "flavors", name: "Flavors" }, { id: "node:2", kind: "candidato", slug: "flan", name: "Flan" }],
    rankings: [{ id: "ranking:1", community: "flavors", slug: "best-dessert", title: "Best dessert?", status: "voting" }],
    edges: [{ type: "compite-en", source: "node:2", target: "ranking:1" }, { type: "se-ancla-en", source: "ranking:1", target: "node:1" }],
  };
  const es = { ...base, nodes: [{ ...base.nodes[0], name: "Sabores" }, base.nodes[1]], rankings: [{ ...base.rankings[0], title: "¿El mejor postre?" }] };
  const entradas = entradasDeRedes([base, es]);
  assert.deepEqual(abrir(JSON.parse(JSON.stringify(apretar(entradas)))), entradas);
  const porId = new Map(entradas.map((e) => [e.id, e]));
  // Lo que no cambia de un idioma a otro no se manda dos veces.
  assert.deepEqual(porId.get("node:2")?.nombres, ["Flan", ""]);
  assert.deepEqual(porId.get("ranking:1")?.contexto, ["node:1"]);
  // Un candidato de un solo ranking lleva ahí; una comunidad, a su lugar en la galaxia.
  assert.equal(destinoDe(porId.get("node:2")!, porId), "/r/flavors/best-dessert");
  assert.equal(destinoDe(porId.get("ranking:1")!, porId), "/r/flavors/best-dessert");
  assert.equal(destinoDe(porId.get("node:1")!, porId), "/galaxy?at=node:1");
  assert.deepEqual(abrir({ v: 2 } as never), []);
});

test("una categoría cuenta los rankings donde compite lo que hay dentro", () => {
  // Defecto M2: Flora > Flores > rosa decía "0 rankings" en Flores.
  const nodo = (id: string, kind: string) => ({ id: `node:${id}`, kind, slug: id, name: id });
  const ranking = (id: string) => ({ id: `ranking:${id}`, community: "nature", slug: id, title: id });
  const red = {
    nodes: [
      nodo("nature", "comunidad"), nodo("flora", "categoria"), nodo("flowers", "clase"), nodo("empty", "categoria"),
      nodo("rose", "candidato"), nodo("tulip", "candidato"),
    ],
    rankings: [ranking("flower"), ranking("color")],
    edges: [
      ["pertenece-a", "node:flora", "node:nature"], ["pertenece-a", "node:flowers", "node:flora"],
      ["pertenece-a", "node:empty", "node:nature"],
      ["pertenece-a", "node:rose", "node:flowers"], ["pertenece-a", "node:tulip", "node:flowers"],
      ["compite-en", "node:rose", "ranking:flower"], ["compite-en", "node:tulip", "ranking:flower"],
      ["compite-en", "node:rose", "ranking:color"],
      // Un ranking archivado no viene en la lista, pero sus relaciones sí.
      ["compite-en", "node:rose", "ranking:archivado"], ["se-ancla-en", "ranking:archivado", "node:flora"],
      ["se-ancla-en", "ranking:flower", "node:flora"],
    ].map(([type, source, target]) => ({ type, source, target })),
  };
  const cuantos = Object.fromEntries(entradasDeRedes([red]).filter((e) => e.kind !== "ranking").map((e) => [e.slug, e.rankings?.length]));
  // Flora: el que cuelga de ella y los de sus flores, sin repetir. La comunidad sigue con los suyos.
  assert.deepEqual(cuantos, { nature: 2, flora: 2, flowers: 2, empty: 0, rose: 2, tulip: 1 });
});

test("una vuelta en la red no deja al buscador dando vueltas", () => {
  const lazos = [["pertenece-a", "a", "b"], ["pertenece-a", "b", "a"], ["pertenece-a", "x", "b"], ["relacionado-con", "y", "b"]] as const;
  assert.deepEqual(loDeDentro(lazos)("a"), ["b", "x"]);
  assert.deepEqual(loDeDentro(lazos)("nadie"), []);
});

test("el formulario del equipo ofrece las categorías y las galaxias en el idioma de la página", () => {
  const entradas: Entrada[] = [
    ...ENTRADAS,
    { id: "node:20", kind: "categoria", slug: "fruits", nombres: ["Fruits", "Frutas", "", "", "", ""] },
    { id: "node:21", kind: "categoria", slug: "astronomy", nombres: ["Astronomy", "Astronomía", "天文学", "", "", ""] },
  ];
  assert.deepEqual(gruposDe(entradas, "es").categorias, [
    { slug: "astronomy", nombre: "Astronomía" }, { slug: "fruits", nombre: "Frutas" }]);
  // Sin traducción, el nombre en inglés.
  assert.deepEqual(gruposDe(entradas, "de").categorias.map((c) => c.nombre), ["Astronomy", "Fruits"]);
  assert.deepEqual(gruposDe(entradas, "es").galaxias, [{ slug: "flavors", nombre: "Sabores" }]);
});
