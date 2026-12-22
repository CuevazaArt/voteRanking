import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { LARGO_DE_DESCRIPCION, MOTIVOS_DE_IMAGEN, ofrece, revisarArchivo, type OfertaDeImagenes } from "./fotos.ts";
import { MAX_IMAGEN } from "./puente.ts";

const oferta: OfertaDeImagenes = {
  kinds: ["fan_art"], types: ["image/jpeg", "image/png", "image/webp"], max_bytes: 4 * 1024 * 1024, per_day: 3,
  min_age_days: 7, min_side: 128, all_reviewed: true, reviewer: "admin", blocked: null,
};
const servidor = readFileSync(join(import.meta.dirname, "../../indexer/voteranking_indexer/images.py"), "utf8");

test("un archivo se revisa antes de mandarlo", () => {
  assert.equal(revisarArchivo(null, oferta), "image_missing");
  assert.equal(revisarArchivo({ size: 10, type: "image/png" }, oferta), "");
  assert.equal(revisarArchivo({ size: oferta.max_bytes + 1, type: "image/png" }, oferta), "image_too_big");
  for (const type of ["image/gif", "image/svg+xml", "image/heic", "video/mp4", ""]) {
    assert.equal(revisarArchivo({ size: 10, type }, oferta), "image_bad", type);
  }
});

test("solo se ofrece lo que el servidor dice, y sin oferta nada", () => {
  assert.equal(ofrece(oferta, "fan_art"), true);
  assert.equal(ofrece(oferta, "avatar"), false);
  assert.equal(ofrece(null, "avatar"), false);
  assert.equal(ofrece(undefined, "fan_art"), false);
});

test("los motivos, el tope y la descripción son los mismos que en el servidor", () => {
  const motivos = /^REASONS = \(([^)]+)\)/m.exec(servidor)![1].match(/\w+/g);
  assert.deepEqual(motivos, [...MOTIVOS_DE_IMAGEN]);
  assert.ok(servidor.includes("max_bytes: int = 4 * 1024 * 1024"));
  assert.equal(MAX_IMAGEN, 4 * 1024 * 1024);
  assert.ok(servidor.includes(`alt: tuple[int, int] = (${LARGO_DE_DESCRIPCION.join(", ")})`));
});
