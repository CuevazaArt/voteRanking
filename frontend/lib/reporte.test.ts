import { test } from "node:test";
import assert from "node:assert/strict";
import { claveDe, cuerpoDelReporte, dondeMirar, idiomasDe } from "./reporte.ts";
import { rutaDelLector } from "./rutasDelForo.ts";

test("el reporte dice qué, en qué página y en qué idioma, sin lo que sigue a ?", () => {
  assert.deepEqual(
    cuerpoDelReporte({ kind: "candidate", community: "wizards", ranking: "best", candidate: "merlin" }, "/en/r/wizards/best?via=menu#x", "en"),
    { kind: "candidate", community: "wizards", ranking: "best", candidate: "merlin", page: "/en/r/wizards/best", lang: "en" });
  assert.deepEqual(cuerpoDelReporte({ kind: "post", id: 7 }, "/ja/forum/thread/3", "ja"),
    { kind: "post", id: 7, page: "/ja/forum/thread/3", lang: "ja" });
});

test("cada cosa tiene su propia clave", () => {
  const claves = [
    claveDe({ kind: "ranking", community: "a", ranking: "b" }),
    claveDe({ kind: "candidate", community: "a", ranking: "b", candidate: "c" }),
    claveDe({ kind: "post", id: 7 }), claveDe({ kind: "thread", id: 7 }), claveDe({ kind: "image", id: 7 }),
  ];
  assert.equal(new Set(claves).size, claves.length);
});

test("la vista del equipo lleva a lo reportado", () => {
  assert.equal(dondeMirar({ kind: "post", id: 7, thread_id: 3 }), "/forum/thread/3#m7");
  assert.equal(dondeMirar({ kind: "thread", id: 3, thread_id: 3 }), "/forum/thread/3");
  assert.equal(dondeMirar({ kind: "candidate", id: 9, community: "wizards", ranking: "best" }), "/r/wizards/best");
  assert.equal(dondeMirar({ kind: "image", id: 9, thread_id: 3, post_id: 7 }), "/forum/thread/3#m7");
  assert.equal(dondeMirar({ kind: "image", id: 9 }), null);
});

test("los idiomas van de más a menos", () => {
  assert.equal(idiomasDe({ ja: 1, en: 5 }, (c) => c.toUpperCase()), "EN 5, JA 1");
});

test("el puente conoce las rutas del reporte", () => {
  assert.equal(rutaDelLector(["quick-reports"]), "senales");
  assert.equal(rutaDelLector(["moderation", "signals", "review"]), "moderacion/senales/revisar");
});
