import assert from "node:assert/strict";
import { test } from "node:test";
import { CODIGOS } from "./i18n/idiomas.ts";
import {
  cercania, cuantosDeTuRegion, esRegion, idiomaDeRegion, primeroTuRegion, regionDeIdioma,
  REGIONES, slugDeRegion,
} from "./regiones.ts";

type R = { ranking: string; region: string | null };
const lista: R[] = [
  { ranking: "mejor-fruta-en", region: "region-en" },
  { ranking: "clasico", region: null },
  { ranking: "mejor-fruta-ja", region: "region-ja" },
  { ranking: "mejor-fruta-es", region: "region-es" },
  { ranking: "otro-ja", region: "region-ja" },
  { ranking: "otro-clasico", region: null },
];
const deRegion = (r: R) => r.region;

test("hay una región por cada idioma del sitio y su nombre no cambia", () => {
  assert.equal(REGIONES.length, CODIGOS.length);
  assert.deepEqual(REGIONES, ["region-en", "region-es", "region-ja", "region-ko", "region-pt", "region-de"]);
  for (const r of REGIONES) assert.match(r, /^[a-z0-9][a-z0-9-]{0,63}$/, "cabe en un slug de la base");
  assert.equal(slugDeRegion("ko"), "region-ko");
});

test("el idioma de la dirección decide la región; un idioma raro cae en el de partida", () => {
  assert.equal(regionDeIdioma("ja"), "region-ja");
  assert.equal(regionDeIdioma("pt"), "region-pt");
  assert.equal(regionDeIdioma("fr"), "region-en");
  assert.equal(regionDeIdioma(undefined), "region-en");
});

test("de la región se recupera el idioma, y lo desconocido no es región", () => {
  assert.equal(idiomaDeRegion("region-de"), "de");
  assert.equal(idiomaDeRegion("region-fr"), null);
  assert.equal(idiomaDeRegion(null), null);
  assert.equal(esRegion("region-es"), true);
  assert.equal(esRegion("es"), false);
  assert.equal(esRegion(7), false);
});

test("cercanía: tu región, luego para todos, luego las demás", () => {
  assert.equal(cercania("region-ja", "region-ja"), 0);
  assert.equal(cercania(null, "region-ja"), 1);
  assert.equal(cercania(undefined, "region-ja"), 1);
  assert.equal(cercania("region-es", "region-ja"), 2);
});

test("primero lo de tu región, después lo de todos y al final la cola larga, sin perder nada", () => {
  const out = primeroTuRegion(lista, "region-ja", deRegion).map((r) => r.ranking);
  assert.deepEqual(out, ["mejor-fruta-ja", "otro-ja", "clasico", "otro-clasico", "mejor-fruta-en", "mejor-fruta-es"]);
  assert.equal(out.length, lista.length);
});

test("dentro de cada grupo se respeta el orden que traía la lista", () => {
  const out = primeroTuRegion(lista, "region-es", deRegion).map((r) => r.ranking);
  assert.deepEqual(out, ["mejor-fruta-es", "clasico", "otro-clasico", "mejor-fruta-en", "mejor-fruta-ja", "otro-ja"]);
});

test("no cambia la lista original y cuenta cuántos son de tu región", () => {
  const copia = lista.map((r) => r.ranking);
  primeroTuRegion(lista, "region-en", deRegion);
  assert.deepEqual(lista.map((r) => r.ranking), copia);
  assert.equal(cuantosDeTuRegion(lista, "region-ja", deRegion), 2);
  assert.equal(cuantosDeTuRegion(lista, "region-ko", deRegion), 0);
  assert.deepEqual(primeroTuRegion([], "region-ko", deRegion), []);
});
