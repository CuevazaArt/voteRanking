import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { HOJA } from "./emblema.ts";
import { CATEGORIAS, IMAGENES, imagenDe } from "./imagenes.ts";
import { NODOS } from "./pruebas/catalogos.ts";

const carpeta = new URL("../public/candidates/", import.meta.url);
const postulados = new Map([...NODOS].filter(([, nodo]) => nodo.kind === "candidate"));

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

test("cada categoría del Gran Ranking tiene su dibujo, y no se confunde con un postulado", () => {
  const categorias = [...NODOS].filter(([, nodo]) => nodo.kind === "category");
  const carpetaDeCategorias = new URL("../public/categories/", import.meta.url);
  assert.deepEqual(readdirSync(carpetaDeCategorias).sort(), Object.keys(CATEGORIAS).map((slug) => `${slug}.svg`).sort());
  for (const [slug, nodo] of categorias) assert.equal(CATEGORIAS[slug]?.nombre, nodo.name, slug);
  for (const [slug, imagen] of Object.entries(CATEGORIAS)) {
    assert.ok(!Object.hasOwn(IMAGENES, slug), slug);
    assert.equal(imagenDe(slug), imagen);
    assert.ok(imagen.alt.length >= 20 && imagen.alt.length <= 140 && imagen.alt.endsWith("."), slug);
    const svg = readFileSync(new URL(`${slug}.svg`, carpetaDeCategorias), "utf8");
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 240 240"/);
    assert.doesNotMatch(svg, /<script|<image|<text|<foreignObject|<use|href=|url\(|on[a-z]+=|<style/i);
    assert.ok(svg.length < 6_000, `${slug} pesa ${svg.length} bytes`);
  }
  assert.equal(new Set(Object.values(CATEGORIAS).map((c) => c.alt)).size, Object.keys(CATEGORIAS).length);
});
