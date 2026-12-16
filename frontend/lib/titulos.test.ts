import assert from "node:assert/strict";
import { test } from "node:test";
import { DICCIONARIOS } from "./i18n/index.ts";
import { tituloDePagina } from "./titulos.ts";

test("el título de una página sigue la plantilla del sitio", () => {
  assert.equal(tituloDePagina("No encontramos esa página", "voteRanking"), "No encontramos esa página · voteRanking");
});

for (const [codigo, t] of Object.entries(DICCIONARIOS)) {
  test(`${codigo}: la página de "no existe" tiene su propio título, distinto del de la portada`, () => {
    const titulo = tituloDePagina(t.noEncontrado.titulo, t.sitio.nombre);
    assert.notEqual(titulo, t.sitio.titulo);
    assert.ok(titulo.startsWith(t.noEncontrado.titulo));
  });

  test(`${codigo}: el ejemplo corto del buscador cabe en un teléfono angosto`, () => {
    const { ejemplo, ejemploCorto } = t.buscar.caja;
    assert.ok(ejemploCorto.length < ejemplo.length, ejemploCorto);
    // Unos 24 caracteres caben en el campo a 360 px de ancho, con el botón al lado.
    assert.ok(ejemploCorto.length <= 24, ejemploCorto);
  });
}
