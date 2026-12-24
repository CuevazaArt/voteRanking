import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { HOJA } from "./emblema.ts";
import { IMAGENES, imagenDe } from "./imagenes.ts";

const carpeta = new URL("../public/candidates/", import.meta.url);
const catalogos = new URL("../../indexer/voteranking_indexer/fundacion/", import.meta.url);

interface Nodo { kind: string; slug: string; name: string; attrs?: { postulado?: { avisos?: string[]; imagen?: { fuente?: string } } } }
const postulados = new Map<string, Nodo>();
for (const archivo of readdirSync(catalogos).filter((nombre) => nombre.endsWith(".json"))) {
  const catalogo = JSON.parse(readFileSync(new URL(archivo, catalogos), "utf8")) as { nodes: Nodo[] };
  for (const nodo of catalogo.nodes) if (nodo.kind === "candidato") postulados.set(nodo.slug, nodo);
}

test("cada imagen propia tiene su archivo y su texto alternativo", () => {
  assert.ok(Object.keys(IMAGENES).length >= 20);
  for (const [slug, imagen] of Object.entries(IMAGENES)) {
    assert.equal(imagen.archivo, `/candidates/${slug}.svg`);
    assert.ok(existsSync(new URL(`${slug}.svg`, carpeta)), `falta el archivo de ${slug}`);
    // Sin texto alternativo, una imagen no se muestra (docs/POSTULADO_TIPO.md).
    assert.ok(imagen.alt.length >= 20 && imagen.alt.length <= 140, `texto alternativo de ${slug}`);
    assert.match(imagen.alt, /\.$/);
    assert.doesNotMatch(imagen.alt, /^(imagen|foto|dibujo) de/i);
  }
  assert.equal(new Set(Object.values(IMAGENES).map((i) => i.alt)).size, Object.keys(IMAGENES).length);
});

test("no hay archivos sueltos: cada dibujo de la carpeta está registrado", () => {
  for (const archivo of readdirSync(carpeta)) {
    assert.match(archivo, /^[a-z0-9-]+\.svg$/);
    assert.ok(imagenDe(archivo.replace(/\.svg$/, "")), `${archivo} no está en lib/imagenes.ts`);
  }
});

test("cada dibujo es un SVG propio, cerrado y sin nada de fuera", () => {
  for (const slug of Object.keys(IMAGENES)) {
    const svg = readFileSync(new URL(`${slug}.svg`, carpeta), "utf8");
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 240 240"/);
    assert.match(svg, /<\/svg>\s*$/);
    // La misma hoja de papel picado que los emblemas.
    assert.ok(svg.includes(HOJA), `${slug} no usa la hoja de papel`);
    // Nada que cargue o ejecute algo: ni guiones, ni enlaces, ni imágenes incrustadas.
    assert.doesNotMatch(svg, /<script|<image|<foreignObject|<use|href=|url\(\s*["']?(?!#)|on[a-z]+=|<!ENTITY|<style/i);
    assert.ok(svg.length < 40_000, `${slug} pesa ${svg.length} bytes`);
  }
});

test("solo se dibujan postulados del catálogo que no tienen avisos por revisar", () => {
  for (const [slug, imagen] of Object.entries(IMAGENES)) {
    const nodo = postulados.get(slug);
    assert.ok(nodo, `${slug} no está en los catálogos`);
    assert.equal(imagen.nombre, nodo.name);
    const postulado = nodo.attrs?.postulado;
    // Cultura viva, marcas e imágenes por revisar esperan su revisión: no se dibujan todavía.
    assert.deepEqual(postulado?.avisos ?? [], [], `${slug} tiene avisos`);
    assert.equal(postulado?.imagen?.fuente, "propia");
  }
});

test("un postulado sin dibujo no tiene imagen propia (lleva su emblema)", () => {
  assert.equal(imagenDe("no-existe"), null);
  assert.equal(imagenDe("constructor"), null);
  assert.equal(imagenDe("toString"), null);
  assert.equal(imagenDe("axolotl")?.nombre, "Axolotl");
});
