import { test } from "node:test";
import assert from "node:assert/strict";
import { claveDe, cuerpoDelReporte, dondeMirar, idiomasDe } from "./reporte.ts";
import { rutaDelLector } from "./rutasDelJurado.ts";

test("el reporte dice qué, en qué página y en qué idioma, sin lo que sigue a ?", () => {
  assert.deepEqual(
    cuerpoDelReporte({ kind: "candidate", galaxy: "wizards", topic: "best", candidate: "merlin" }, "/en/topic/best?via=menu#x", "en"),
    { kind: "candidate", galaxy: "wizards", topic: "best", candidate: "merlin", page: "/en/topic/best", lang: "en" });
  assert.deepEqual(cuerpoDelReporte({ kind: "post", id: 7 }, "/ja/jury-room/thread/3", "ja"),
    { kind: "post", id: 7, page: "/ja/jury-room/thread/3", lang: "ja" });
});

test("cada cosa tiene su propia clave", () => {
  const claves = [
    claveDe({ kind: "topic", galaxy: "a", topic: "b" }),
    claveDe({ kind: "candidate", galaxy: "a", topic: "b", candidate: "c" }),
    claveDe({ kind: "post", id: 7 }), claveDe({ kind: "thread", id: 7 }), claveDe({ kind: "image", id: 7 }),
  ];
  assert.equal(new Set(claves).size, claves.length);
});

test("la vista del equipo lleva a lo reportado", () => {
  assert.equal(dondeMirar({ kind: "post", id: 7, thread_id: 3 }), "/jury-room/thread/3#m7");
  assert.equal(dondeMirar({ kind: "thread", id: 3, thread_id: 3 }), "/jury-room/thread/3");
  assert.equal(dondeMirar({ kind: "candidate", id: 9, galaxy: "wizards", topic: "best" }), "/topic/best");
  assert.equal(dondeMirar({ kind: "image", id: 9, thread_id: 3, post_id: 7 }), "/jury-room/thread/3#m7");
  assert.equal(dondeMirar({ kind: "image", id: 9 }), null);
});

test("los idiomas van de más a menos", () => {
  assert.equal(idiomasDe({ ja: 1, en: 5 }, (c) => c.toUpperCase()), "EN 5, JA 1");
});

test("el puente conoce las rutas del reporte", () => {
  assert.equal(rutaDelLector(["quick-reports"]), "quick-reports");
  assert.equal(rutaDelLector(["moderation", "signals", "review"]), "moderation/signals/review");
});
