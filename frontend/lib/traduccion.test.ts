// Pruebas de las ayudas de traducción. Corren con `npm test` (node --test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { conIdioma, esAutomatica, hayAutomaticas, idiomaOriginal, otroIdioma } from "./traduccion.ts";

test("conIdioma añade lang a la ruta del lector", () => {
  assert.equal(conIdioma("/home", "en"), "/home?lang=en");
  assert.equal(conIdioma("/trends?days=7", "ja"), "/trends?days=7&lang=ja");
  assert.equal(conIdioma("/home"), "/home");
  assert.equal(conIdioma("/home", "english"), "/home");
  assert.equal(conIdioma("/home", "e&x"), "/home");
});

test("esAutomatica distingue el borrador de máquina de lo revisado", () => {
  assert.equal(esAutomatica({ i18n: { title: "auto" } }), true);
  assert.equal(esAutomatica({ i18n: { title: "revisada" } }), false);
  assert.equal(esAutomatica({ i18n: { title: "revisada", description: "auto" } }, "title"), false);
  assert.equal(esAutomatica({}), false);
  assert.equal(esAutomatica(null), false);
});

test("hayAutomaticas busca en listas y objetos anidados", () => {
  assert.equal(hayAutomaticas([{ ranking: { i18n: { title: "auto" } } }]), true);
  assert.equal(hayAutomaticas({ rankings: [{ i18n: { title: "revisada" } }], total: 3 }), false);
  assert.equal(hayAutomaticas("texto"), false);
});

test("otroIdioma toma el inglés (el idioma base) cuando el mensaje no trae idioma", () => {
  assert.equal(otroIdioma(undefined, "en"), false);
  assert.equal(otroIdioma(undefined, "es"), true);
  assert.equal(otroIdioma("ja", "ja"), false);
});

test("idiomaOriginal dice en qué idioma quedó un texto sin traducir", () => {
  assert.equal(idiomaOriginal({ lang_of: { title: "en" } }, "title"), "en");
  assert.equal(idiomaOriginal({ lang_of: { title: "en" } }, "description"), undefined);
  assert.equal(idiomaOriginal({}, "title"), undefined);
  assert.equal(idiomaOriginal(null, "title"), undefined);
});
