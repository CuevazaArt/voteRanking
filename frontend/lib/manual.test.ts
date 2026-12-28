import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { DICCIONARIOS, IDIOMAS, rutaConIdioma } from "./i18n/index.ts";
import { marcas } from "./i18n/rico.ts";
import { ARCHIVO_DEL_MANUAL, ENLACES_DEL_MANUAL, manualEnTexto, peticion, RECORRIDO, VERSION_DE_LAS_REGLAS, versionDeLasReglas } from "./manual.ts";

// El manual del asistente invitado (docs/AGENTES.md, sección 8) y la línea de cambios (sección 9).

const EN = DICCIONARIOS.en;
const SITIO = "https://example.test/";
const SERVIDOR = "https://red.example.test:51234/";
const texto = manualEnTexto(EN, "en", SITIO, SERVIDOR);

test("el archivo de texto dice la regla de la casa, el manual y la línea de cambios, con su fecha", () => {
  const m = EN.manual;
  assert.ok(texto.startsWith(`# voteRanking: ${m.titulo}\n`));
  for (const frase of [
    EN.agentes.regla.texto, ...EN.agentes.asistente.lista, ...EN.agentes.asistente.antes.lista, EN.agentes.asistente.antes.nota,
    m.entrada, m.invitar.entrada, ...Object.values(m.invitar.que), m.invitar.nota, m.cuidado.entrada,
    m.cambios.texto, m.cambios.antes, "Version of December 28, 2026.",
  ]) {
    assert.ok(texto.includes(frase), frase);
  }
  // Ninguna marca del diccionario queda a la vista, y nada se rompe.
  assert.doesNotMatch(texto, /\{[a-zA-Z0-9_]+(:[^{}]*)?\}|<\/?[a-z]|undefined|\n{3}/);
  assert.ok(texto.endsWith("\n") && !texto.endsWith("\n\n"));
});

test("cada enlace del archivo lleva la dirección entera del sitio, en inglés", () => {
  const enlaces = [...texto.matchAll(/\]\(([^)]+)\)/g)].map((x) => x[1]);
  assert.equal(enlaces.length, RECORRIDO.length + Object.keys(ENLACES_DEL_MANUAL).length);
  for (const enlace of enlaces) assert.match(enlace, /^https:\/\/example\.test\/en(\/[a-z/-]+)?$/, enlace);
  assert.ok(enlaces.includes("https://example.test/en"), "falta la portada");
  assert.ok(texto.includes("    https://example.test/en/topic/TOPIC?vote=CANDIDATE\n"));
  // Cómo leer un voto: la petición sale después del segundo paso, tal como se manda.
  assert.ok(texto.includes(`\n2. ${EN.agentes.leer.pasos[1]}\n\n${peticion(SERVIDOR, "TRANSACTION_ID").replace(/^(?=.)/gm, "    ")}\n\n3. `));
  assert.ok(texto.includes("`ledger_index`"));
});

test("sin servidor público no se enseña a leer un voto, y lo demás queda igual", () => {
  const sin = manualEnTexto(EN, "en", SITIO, null);
  assert.ok(!sin.includes(EN.agentes.leer.titulo));
  assert.ok(sin.includes(EN.manual.cuidado.titulo));
});

test("las paradas del recorrido existen, no se repiten y cada idioma las nombra y las explica", () => {
  assert.equal(new Set(RECORRIDO.map((x) => x.clave)).size, RECORRIDO.length);
  assert.equal(new Set(RECORRIDO.map((x) => x.ruta)).size, RECORRIDO.length);
  for (const { ruta } of [...RECORRIDO, ...Object.values(ENLACES_DEL_MANUAL).map((r) => ({ ruta: r }))]) {
    assert.ok(existsSync(new URL(`../app/[lang]${ruta === "/" ? "" : ruta}/page.tsx`, import.meta.url)), ruta);
  }
  for (const { codigo } of IDIOMAS) {
    const t = DICCIONARIOS[codigo];
    assert.deepEqual(Object.keys(t.manual.invitar.que).sort(), RECORRIDO.map((x) => x.clave).sort(), codigo);
    const nombres = RECORRIDO.map((x) => x.nombre(t));
    assert.ok(nombres.every((n) => n.trim().length > 0), codigo);
    assert.equal(new Set(nombres).size, nombres.length, codigo);
  }
});

test("las marcas del manual son solo las que la página sabe enlazar", () => {
  for (const { codigo } of IDIOMAS) {
    const m = DICCIONARIOS[codigo].manual;
    assert.deepEqual(marcas(m.archivo), ["archivo"], codigo);
    assert.deepEqual(marcas(m.pagina), ["pagina"], codigo);
    assert.deepEqual(marcas(m.cadena.entrada), ["ayuda", "guia"], codigo);
    for (const frase of [...m.cadena.lista, ...m.cuidado.lista]) {
      for (const marca of marcas(frase)) assert.ok(["guia", "ayuda", "contacto"].includes(marca), `${codigo}: ${frase}`);
    }
    for (const frase of [m.titulo, m.entrada, m.invitar.titulo, m.invitar.entrada, ...Object.values(m.invitar.que), m.invitar.nota, m.cuidado.entrada, m.cambios.texto, m.cambios.antes]) {
      assert.deepEqual(marcas(frase), [], `${codigo}: ${frase}`);
    }
  }
});

test("la línea de cambios lleva la fecha escrita en cada idioma", () => {
  const dia = VERSION_DE_LAS_REGLAS.agentes;
  assert.match(dia, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(VERSION_DE_LAS_REGLAS.liga, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(versionDeLasReglas(DICCIONARIOS.en, "2026-12-28"), "Version of December 28, 2026.");
  assert.equal(versionDeLasReglas(DICCIONARIOS.es, "2026-12-28"), "Versión del 28 de diciembre de 2026.");
  assert.equal(versionDeLasReglas(DICCIONARIOS.ja, "2026-12-28"), "2026年12月28日版。");
  for (const { codigo } of IDIOMAS) assert.match(versionDeLasReglas(DICCIONARIOS[codigo], dia), /2026/, codigo);
  assert.equal(DICCIONARIOS.en.manual.cambios.texto, "These rules can change at any time. The version on this page is the one in force.");
});

test("el manual no nombra nada que hoy esté apagado ni promete lo que no se puede cumplir", () => {
  const m = EN.manual;
  const propio = [m.titulo, m.entrada, m.invitar.titulo, m.invitar.entrada, ...Object.values(m.invitar.que), m.invitar.nota,
    m.cadena.titulo, m.cadena.entrada, ...m.cadena.lista, m.cuidado.titulo, m.cuidado.entrada, ...m.cuidado.lista].join("\n");
  // Apagados en el servidor: Clean Count, la liga, el sorteo, el panel de IA, los retos y el reporte de un toque.
  assert.doesNotMatch(propio, /Clean Count|Unmasked|Keen Eye|League|Lucky Draw|Treasure|AI panel|Challenge/i);
  // No hay detección automática: lo del origen de las wallets lo lee el equipo, a mano (sanciones.py).
  assert.doesNotMatch(propio, /\bdetect|\bautomatic|\bmonitor|\balgorithm|looks for patterns/i);
  assert.match(m.cuidado.lista[1], /^The team can read on the ledger/);
  assert.match(m.cuidado.lista[3], /^No program warns or bans a wallet/);
  // Lo que el fundador dejó fuera del mensaje el 28 de diciembre de 2026: país de origen y que cualquiera puede comprobar el conteo.
  assert.doesNotMatch(propio, /Mexic|anyone can (check|verify)|can't cheat|cannot cheat/i);
  // Ninguna página del recorrido es una de las que se apagan.
  assert.ok(RECORRIDO.every((x) => !/clean-count|agents-league|lucky-draw|challenge|\/fan\//.test(x.ruta)));
});

test("el archivo de texto no lleva idioma delante: ni la página ni el middleware lo mandan a otro lado", () => {
  assert.equal(ARCHIVO_DEL_MANUAL, "/llms.txt");
  assert.equal(rutaConIdioma(ARCHIVO_DEL_MANUAL), null);
  const matcher = readFileSync(new URL("../middleware.ts", import.meta.url), "utf8").match(/matcher:\s*\["([^"]+)"\]/)?.[1] ?? "";
  assert.ok(matcher.includes(`|${ARCHIVO_DEL_MANUAL.slice(1)}|`), "falta llms.txt en el matcher de middleware.ts");
  assert.ok(existsSync(new URL(`../app${ARCHIVO_DEL_MANUAL}/route.ts`, import.meta.url)));
});
