// Pruebas de la lógica del explorador. Corren con `npm test` (node --test),
// sin dependencias: Node quita los tipos de TypeScript al leer el archivo.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  describeTopic,
  displayName,
  duration,
  fold,
  movement,
  nombresDeLosVotos,
  radarEnIdioma,
  rangoOficial,
  parseQuery,
  parseSeason,
  parseView,
  positionSeries,
  replayHistory,
  searchCatalog,
  seasonRange,
  shares,
  standings,
  type CatalogForSearch,
} from "./explorer.ts";
import { EN } from "./i18n/en.ts";
import { ES } from "./i18n/es.ts";

const members = [
  { slug: "merlin", name: "Merlín" },
  { slug: "faust", name: "Faust" },
  { slug: "circe" },
];

test("fold ignora mayúsculas, acentos y guiones como el lector", () => {
  assert.equal(fold("  MERLÍN  el-Mago "), "merlin el mago");
  assert.equal(fold("Teatro_clásico"), "teatro clasico");
  assert.equal(fold("Ñandú"), "nandu");
});

test("nombres visibles", () => {
  assert.equal(displayName({ candidate: "most-powerful" }), "Most powerful");
  assert.equal(displayName({ candidate: "merlin", name: "Merlín" }), "Merlín");
});

test("el pulso de la portada recibe solo los títulos y los nombres de los votos que pinta", () => {
  const votos = [
    { topic: "best-fruit", candidate: "mango" }, { topic: "best-fruit", candidate: "avocado" },
    { topic: "grand-ranking", candidate: "best-fruit" }, { topic: "sin-ficha", candidate: "suelto" },
  ];
  const temas = [
    { topic: "best-fruit", title: "¿Cuál es la mejor fruta?" }, { topic: "best-dessert", title: "El mejor postre" },
    { topic: "grand-ranking", title: "Gran Ranking" }, { topic: null, title: "Sin tema" }, { topic: "sin-ficha" },
  ];
  const candidatos = [
    { candidate: "mango", name: "Mango" }, { candidate: "avocado", name: "Aguacate" }, { candidate: "flan", name: "Flan" },
    { candidate: "best-fruit", name: "La mejor fruta" }, { candidate: "mango", name: "Otro mango" }, { candidate: "suelto", name: null },
  ];
  assert.deepEqual(nombresDeLosVotos(votos, temas, candidatos), {
    titulos: { "best-fruit": "¿Cuál es la mejor fruta?", "grand-ranking": "Gran Ranking" },
    nombres: { mango: "Mango", avocado: "Aguacate", "best-fruit": "La mejor fruta" },
  });
  assert.deepEqual(nombresDeLosVotos([], temas, candidatos), { titulos: {}, nombres: {} });
});

test("parámetros de la dirección", () => {
  assert.equal(parseView("alltime"), "alltime");
  assert.equal(parseView("historico"), "alltime"); // los enlaces viejos siguen sirviendo
  assert.equal(parseView(undefined), "today");
  assert.equal(parseView(["historico", "x"]), "alltime");
  assert.equal(parseView("cualquier-cosa"), "today");
  assert.equal(parseSeason("2"), 2);
  assert.equal(parseSeason("0"), undefined);
  assert.equal(parseSeason("2; DROP"), undefined);
  assert.equal(parseQuery(`  ${"a".repeat(150)} `).length, 100);
});

test("temporadas: la fecha oficial lleva la etiqueta UTC y al lado la hora de quien visita", () => {
  const ini = "2026-12-01T00:00:00Z";
  const fin = "2027-03-01T00:00:00Z";
  // En el servidor, solo UTC: igual que antes, con su etiqueta.
  assert.equal(rangoOficial(ini, fin, ES), "del 1 dic 2026 al 28 feb 2027 (UTC)");
  assert.equal(rangoOficial(ini, fin, EN), "Dec 1, 2026 – Feb 28, 2027 (UTC)");
  // Donde UTC y la zona local van igual, no se repite nada.
  assert.equal(rangoOficial(ini, fin, ES, "Europe/London"), "del 1 dic 2026 al 28 feb 2027 (UTC)");
  // En la hora del centro de Estados Unidos la temporada empieza la víspera, a las 6 de la tarde,
  // y la 2 empieza (la 1 termina) el 28 de febrero a la misma hora.
  assert.match(
    rangoOficial(ini, fin, ES, "America/Chicago"),
    /^del 1 dic 2026 al 28 feb 2027 \(UTC; en tu hora: del 30 nov 2026\D+6:00\s?p\.\s?m\. al 28 feb 2027\D+6:00\s?p\.\s?m\.\)$/,
  );
  assert.match(rangoOficial(ini, null, ES, "Asia/Tokyo"), /^desde el 1 dic 2026, sin fecha de fin \(UTC; en tu hora: desde el 1 dic 2026\D+9:00/);
});

test("temporadas: el fin no se incluye y se muestra en UTC", () => {
  assert.equal(
    seasonRange("2026-12-01T00:00:00Z", "2027-03-01T00:00:00Z", ES),
    "del 1 dic 2026 al 28 feb 2027",
  );
  assert.match(seasonRange("2026-12-01T00:00:00Z", null, ES), /sin fecha de fin/);
  // En cada idioma, con sus fechas y sus palabras.
  assert.equal(seasonRange("2026-12-01T00:00:00Z", "2027-03-01T00:00:00Z", EN), "Dec 1, 2026 – Feb 28, 2027");
});

test("duraciones en palabras", () => {
  assert.equal(duration(7 * 86400, ES.tiempo), "7 días");
  assert.equal(duration(86400, ES.tiempo), "1 día");
  assert.equal(duration(3600, ES.tiempo), "1 hora");
  assert.equal(duration(600, ES.tiempo), "10 minutos");
  assert.equal(duration(86400, EN.tiempo), "1 day");
  assert.equal(duration(600, EN.tiempo), "10 minutes");
});

test("posiciones: más votos primero; empate, quien entró antes", () => {
  const rows = standings(members, [
    { candidate: "circe", wallet: "a", at: 10 },
    { candidate: "faust", wallet: "b", at: 20 },
    { candidate: "faust", wallet: "b", at: 30 },
  ]);
  assert.deepEqual(
    rows.map((r) => [r.position, r.candidate, r.votes, r.fans]),
    [[1, "faust", 2, 1], [2, "circe", 1, 1], [3, "merlin", 0, 0]],
  );
  // Sin votos, el orden es el de entrada.
  assert.deepEqual(standings(members, []).map((r) => r.candidate), ["merlin", "faust", "circe"]);
});

test("historia: solo anota a quien cambia, y la gráfica llega hasta hoy", () => {
  const changes = replayHistory(members, [
    { candidate: "circe", wallet: "a", at: 100 },
    { candidate: "circe", wallet: "b", at: 200 },
  ], 0);
  assert.deepEqual(changes.map((c) => [c.at, c.candidate, c.position]), [
    [0, "merlin", 1], [0, "faust", 2], [0, "circe", 3],
    [100, "circe", 1], [100, "merlin", 2], [100, "faust", 3],
    [200, "circe", 1], // cambió de votos, no de lugar
  ]);
  const series = positionSeries({ season: 1, changes }, 500);
  assert.deepEqual(series.get("circe"), [[0, 3], [100, 1], [200, 1], [500, 1]]);
  assert.deepEqual(series.get("faust"), [[0, 2], [100, 3], [500, 3]]);
  assert.deepEqual(Object.fromEntries(movement({ season: 1, changes })), {
    merlin: -1, faust: -1, circe: 2,
  });
});

test("porcentajes de votos", () => {
  assert.deepEqual(shares([{ votes: 1 }, { votes: 2 }]), [33.3, 66.7]);
  assert.deepEqual(shares([{ votes: 0 }, { votes: 0 }]), [0, 0]);
});

test("búsqueda sin la API, con las mismas reglas que /search", () => {
  const rows = standings(members, [{ candidate: "merlin", wallet: "a", at: 1 }]);
  const catalog: CatalogForSearch = {
    nodes: [
      { kind: "galaxy", slug: "wizards", name: "Magos" },
      { kind: "dimension", slug: "charisma", name: "Carisma" },
      { kind: "category", slug: "fantasy", name: "Fantasía" },
      ...members.map((m) => ({ kind: "candidate", slug: m.slug, name: m.name ?? m.slug })),
    ],
    topics: [
      { galaxy: "wizards", galaxy_name: "Magos", topic: "most-charismatic", title: "¿Más carisma?",
        dimension: "charisma", dimension_name: "Carisma", main: "most-powerful",
        candidates: ["merlin", "faust"], rows },
      { galaxy: "wizards", galaxy_name: "Magos", topic: "most-powerful", title: "¿Qué mago es el más poderoso?",
        candidates: ["merlin", "faust", "circe"], rows },
    ],
    edges: [["belongs-to", "fantasy", "wizards"], ["belongs-to", "circe", "fantasy"]],
  };
  const merlin = searchCatalog(catalog, "MERLIN");
  assert.deepEqual(merlin.candidates.map((c) => c.slug), ["merlin"]);
  assert.deepEqual(merlin.candidates[0].topics.map((r) => [r.topic, r.position]), [
    ["most-powerful", 1], ["most-charismatic", 1],
  ]);
  // El principal antes que sus dimensiones.
  assert.deepEqual(searchCatalog(catalog, "wizards").topics.map((r) => r.topic), [
    "most-powerful", "most-charismatic",
  ]);
  const carisma = searchCatalog(catalog, "charisma");
  assert.deepEqual(carisma.nodes.map((n) => [n.slug, n.topics]), [["charisma", 1]]);
  // Una categoría cuenta los temas donde compite lo que hay dentro (defecto M2).
  assert.deepEqual(searchCatalog(catalog, "fantasy").nodes.map((n) => [n.slug, n.topics]), [["fantasy", 1]]);
  assert.deepEqual(searchCatalog(catalog, "  ").topics, []);
  assert.deepEqual(searchCatalog(catalog, "zzz").candidates, []);
});

test("resumen para lectores de pantalla", () => {
  const rows = standings(members, [{ candidate: "faust", wallet: "a", at: 1 }]);
  assert.equal(
    describeTopic(rows, "today", ES.topic.resumen),
    "1 voto en la temporada. 1.º Faust con 1 voto.",
    "quien va en cero no lleva lugar, como en la lista",
  );
  const empate = standings(members, [{ candidate: "faust", wallet: "a", at: 1 }, { candidate: "merlin", wallet: "b", at: 2 }]);
  assert.match(describeTopic(empate, "today", ES.topic.resumen), /^2 votos en la temporada\. 1\.º .+ con 1 voto; 1\.º .+ con 1 voto\.$/,
    "dos con los mismos votos comparten lugar; el tercero, en cero, no sale");
  assert.match(describeTopic(standings(members, []), "alltime", ES.topic.resumen), /Nadie ha votado en el histórico/);
});

test("el eje principal del radar se nombra en el idioma de la página", () => {
  const radar = {
    view: "today" as const,
    axes: [
      { topic: "greatest-of-all-time", title: "¿Quién es el mejor?", dimension: null, label: "General", total: 2 },
      { topic: "fastest", title: "¿Quién es el más veloz?", dimension: "speed", label: "Velocidad", total: 0 },
    ],
    candidates: [{ candidate: "phaethon", values: [100, 0], positions: [1, null] }],
  };
  const enIngles = radarEnIdioma(radar, EN.topic.main);
  // Solo cambia el nombre del eje principal; las dimensiones son contenido de la base.
  assert.deepEqual(enIngles.axes.map((eje) => eje.label), ["Main", "Velocidad"]);
  assert.deepEqual(enIngles.candidates, radar.candidates);
  assert.deepEqual(radarEnIdioma(radar, ES.topic.main).axes.map((eje) => eje.label), ["Principal", "Velocidad"]);
  // No toca el radar que recibió.
  assert.equal(radar.axes[0].label, "General");
});
