import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import {
  alternativas, CODIGOS, conIdioma, enOtroIdioma, esIdioma, IDIOMA_POR_DEFECTO, idiomaDe, idiomaDeLlegada, idiomaDelNavegador,
  idiomaDeRuta, IDIOMAS, rutaConIdioma, sinIdioma,
} from "./idiomas.ts";

test("el inglés es el idioma de partida y va primero en el botón", () => {
  assert.equal(IDIOMA_POR_DEFECTO, "en");
  assert.equal(IDIOMAS[0].codigo, "en");
  assert.deepEqual([...CODIGOS], ["en", "es", "ja", "ko", "pt", "de"]);
  assert.equal(new Set(IDIOMAS.map((i) => i.nombre)).size, IDIOMAS.length);
});

test("solo valen los idiomas de la lista", () => {
  assert.ok(esIdioma("ja"));
  for (const no of ["JA", "fr", "", "en-US", null, undefined, 7, "__proto__", "constructor"]) assert.ok(!esIdioma(no), String(no));
  assert.equal(idiomaDe("ko"), "ko");
  assert.equal(idiomaDe("xx"), "en");
  assert.equal(idiomaDe(undefined), "en");
});

test("el idioma se lee del principio de la ruta", () => {
  assert.equal(idiomaDeRuta("/ja/jury-room"), "ja");
  assert.equal(idiomaDeRuta("/de"), "de");
  assert.equal(idiomaDeRuta("/es?vista=historico"), "es");
  assert.equal(idiomaDeRuta("/es#topics"), "es");
  assert.equal(idiomaDeRuta("/jury-room"), null);
  assert.equal(idiomaDeRuta("/espacio"), null);
  assert.equal(idiomaDeRuta("/"), null);
  assert.equal(sinIdioma("/ja/jury-room"), "/jury-room");
  assert.equal(sinIdioma("/ja"), "/");
  assert.equal(sinIdioma("/jury-room"), "/jury-room");
  assert.equal(sinIdioma("/pt?q=x"), "/?q=x");
});

test("los enlaces internos llevan el idioma delante y los de fuera no cambian", () => {
  assert.equal(conIdioma("ja", "/jury-room"), "/ja/jury-room");
  assert.equal(conIdioma("ja", "/"), "/ja");
  assert.equal(conIdioma("ja", "/#topics"), "/ja#topics");
  assert.equal(conIdioma("ja", "/?q=x"), "/ja?q=x");
  assert.equal(conIdioma("de", "/es/jury-room"), "/de/jury-room");
  assert.equal(conIdioma("ja", "https://xrpl.org/"), "https://xrpl.org/");
  assert.equal(conIdioma("ja", "//otro.example/x"), "//otro.example/x");
  assert.equal(conIdioma("ja", "#contenido"), "#contenido");
});

test("el botón lleva a la misma página en otro idioma", () => {
  assert.equal(enOtroIdioma("/es/topic/mejor-fruta", "ko"), "/ko/topic/mejor-fruta");
  assert.equal(enOtroIdioma("/es", "en"), "/en");
  assert.equal(enOtroIdioma("/es/jury-room?x=1", "de"), "/de/jury-room?x=1");
  assert.equal(enOtroIdioma("/perdida", "pt"), "/pt/perdida");
});

test("el idioma del navegador: manda su orden de preferencia y las variantes cuentan", () => {
  const casos: [string, string | null][] = [
    ["es-MX,es;q=0.9,en;q=0.8", "es"],
    ["pt-BR,pt;q=0.9,en-US;q=0.8", "pt"],
    ["pt-PT", "pt"],
    ["en-US,en;q=0.9,es;q=0.8", "en"],
    ["ko-KR", "ko"],
    ["JA", "ja"],
    ["de-CH-1996", "de"],
    // El orden lo da la preferencia, no el lugar; en un empate, el que va antes.
    ["en;q=0.5, de;q=0.9", "de"],
    ["ja;q=0.8, ko;q=0.8", "ja"],
    // El primero que esté en la lista, aunque prefiera otro que no está.
    ["fr-FR,fr;q=0.9,de;q=0.7,en;q=0.5", "de"],
    ["ca,es;q=0.9,en;q=0.8", "es"],
    // Un idioma rechazado (q=0) no se usa.
    ["es;q=0,en;q=0.5", "en"],
    ["es;q=0", null],
    // Ninguno de los nuestros.
    ["fr-FR,fr;q=0.9", null],
    ["zh-CN,zh;q=0.9", null],
    ["*", null],
    ["fr,*;q=0.5", null],
    ["", null],
  ];
  for (const [cabecera, idioma] of casos) assert.equal(idiomaDelNavegador(cabecera), idioma, cabecera);
  assert.equal(idiomaDelNavegador(null), null);
  assert.equal(idiomaDelNavegador(undefined), null);
});

test("una cabecera de idioma rara no manda a ningún lado raro", () => {
  for (const rara of [
    "../x", "https://otro.example", "//otro.example", "es/../../x", "espacio", "e s", "__proto__", "constructor", ";;;,,,", ";q=1", "q=1",
    "es;q=abc", "es;q=9", "es;q=-1", "es;q=1e9", "es;q=NaN", "es_MX", "\u0000es",
  ]) assert.equal(idiomaDeLlegada(undefined, rara), "en", rara);
  // Lo mal escrito se salta y lo demás cuenta.
  assert.equal(idiomaDelNavegador("es;q=abc,,;, ko ; q=0.4"), "ko");
  assert.equal(idiomaDelNavegador(`${"x-y,".repeat(50_000)}de`), "de");
});

test("lo elegido con el botón manda siempre sobre el navegador, y sin ninguno se abre en inglés", () => {
  assert.equal(idiomaDeLlegada("en", "es-MX,es;q=0.9"), "en");
  assert.equal(idiomaDeLlegada("ja", "es-MX,es;q=0.9"), "ja");
  assert.equal(idiomaDeLlegada(undefined, "es-MX,es;q=0.9"), "es");
  assert.equal(idiomaDeLlegada(undefined, "fr-FR"), "en");
  // Los buscadores piden sin decir idioma.
  assert.equal(idiomaDeLlegada(undefined, null), "en");
  // Una cookie rara es como no tenerla.
  assert.equal(idiomaDeLlegada("../x", null), "en");
  assert.equal(idiomaDeLlegada("https://otro.example", "de"), "de");
});

test("una dirección sin idioma va a la misma página en el idioma de llegada", () => {
  assert.equal(rutaConIdioma("/"), "/en");
  assert.equal(rutaConIdioma("/jury-room"), "/en/jury-room");
  assert.equal(rutaConIdioma("/jury-room", "ja"), "/ja/jury-room");
  assert.equal(rutaConIdioma("/", "es"), "/es");
  // Lo que ya trae idioma, y lo que no lo necesita, se queda como está.
  assert.equal(rutaConIdioma("/es/jury-room", "ja"), null);
  assert.equal(rutaConIdioma("/api/forum/threads"), null);
  assert.equal(rutaConIdioma("/_next/static/x.js"), null);
  assert.equal(rutaConIdioma("/candidates/mango.svg"), null);
  assert.equal(rutaConIdioma("/brands/xrpl-evm-simbolo.svg"), null);
  assert.equal(rutaConIdioma("/favicon.ico"), null);
  assert.equal(rutaConIdioma("/icons/apple-touch-icon.png"), null);
});

test("ningún archivo de public/ se manda a una página con idioma", () => {
  // Si una carpeta de public/ falta en la lista, sus archivos no cargan:
  // la dirección sin idioma se redirige a una página que no existe.
  const carpeta = new URL("../../public/", import.meta.url);
  const entradas = readdirSync(carpeta, { withFileTypes: true });
  assert.ok(entradas.length > 0);
  const matcher = readFileSync(new URL("../../middleware.ts", import.meta.url), "utf8").match(/matcher:\s*\["([^"]+)"\]/)?.[1] ?? "";
  for (const entrada of entradas) {
    if (entrada.isDirectory()) {
      const [archivo] = readdirSync(new URL(`${entrada.name}/`, carpeta));
      assert.equal(rutaConIdioma(`/${entrada.name}/${archivo}`), null, entrada.name);
      // El middleware ni siquiera corre para esa carpeta.
      assert.ok(matcher.includes(`|${entrada.name}/|`), `falta ${entrada.name}/ en el matcher de middleware.ts`);
    } else {
      assert.equal(rutaConIdioma(`/${entrada.name}`), null, entrada.name);
      assert.ok(matcher.includes(`|${entrada.name}`), `falta ${entrada.name} en el matcher de middleware.ts`);
    }
  }
});

test("cada página dice a los buscadores dónde está en los demás idiomas", () => {
  assert.deepEqual(alternativas("/es/jury-room"), {
    en: "/en/jury-room", es: "/es/jury-room", ja: "/ja/jury-room", ko: "/ko/jury-room", pt: "/pt/jury-room", de: "/de/jury-room",
    "x-default": "/en/jury-room",
  });
  assert.equal(alternativas("/")["x-default"], "/en");
});
