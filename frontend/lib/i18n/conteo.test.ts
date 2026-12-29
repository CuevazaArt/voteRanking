import assert from "node:assert/strict";
import { test } from "node:test";
import { CODIGOS } from "./idiomas.ts";
import { textos } from "./index.ts";

// Un mismo conteo en todo el sitio (decisión del 28 de diciembre de 2026). "Temas" son
// los temas abiertos sin el Gran Ranking, como en la portada y en la galaxia; "votos",
// los gratis que hoy cuentan en ellos. Antes el histórico decía 43 temas y 8 votos, la
// galaxia 42 temas y la Gran Cinta 36 temas y 6 votos, sin que ninguna dijera por qué.

test("el histórico dice aparte los votos del Gran Ranking", () => {
  const t = textos("en").historico;
  assert.equal(t.enCurso(1, 42, 7, 1), "Season 1 in progress: 42 topics and 7 votes so far. The Grand Ranking is counted apart: 1 vote.");
  assert.equal(t.enCurso(1, 42, 7, 0), "Season 1 in progress: 42 topics and 7 votes so far. The Grand Ranking is counted apart: 0 votes.");
  // Con un lector anterior, que todavía lo contaba dentro, no se inventa la segunda frase.
  assert.equal(t.enCurso(1, 43, 8), "Season 1 in progress: 43 topics and 8 votes so far.");
  assert.equal(t.enCurso(1, 43, 8, null), t.enCurso(1, 43, 8));
  for (const codigo of CODIGOS) {
    const h = textos(codigo).historico;
    assert.ok(h.enCurso(1, 42, 7, 1).startsWith(h.enCurso(1, 42, 7)), codigo);
    assert.notEqual(h.enCurso(1, 42, 7, 1), h.enCurso(1, 42, 7), codigo);
  }
});

test("la Gran Cinta dice por qué cuenta menos temas", () => {
  assert.match(textos("en").todos.unaVez, /dimensions and the Grand Ranking aren't counted here/);
  for (const codigo of CODIGOS) assert.ok(textos(codigo).todos.unaVez.length > 20, codigo);
});
