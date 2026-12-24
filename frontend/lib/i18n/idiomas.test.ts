import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import {
  alternativas, CODIGOS, conIdioma, enOtroIdioma, esIdioma, IDIOMA_POR_DEFECTO, idiomaDe, idiomaDeRuta, IDIOMAS,
  rutaConIdioma, sinIdioma,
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

test("una dirección sin idioma va al inglés, o al idioma elegido con el botón", () => {
  assert.equal(rutaConIdioma("/"), "/en");
  assert.equal(rutaConIdioma("/jury-room"), "/en/jury-room");
  assert.equal(rutaConIdioma("/jury-room", "ja"), "/ja/jury-room");
  assert.equal(rutaConIdioma("/", "es"), "/es");
  // Una cookie rara no manda a ningún lado raro.
  assert.equal(rutaConIdioma("/jury-room", "../x"), "/en/jury-room");
  assert.equal(rutaConIdioma("/jury-room", "https://otro.example"), "/en/jury-room");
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
