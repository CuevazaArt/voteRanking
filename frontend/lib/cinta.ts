// La cinta (Your Ribbon, docs/CINTA.md): el orden que un fan le da a un
// ranking, del mejor (a la izquierda) al menos mejor. PROVISIONAL: es solo de
// su dueño y no cuenta como voto.
//
// Lógica pura, sin React ni navegador. Se prueba en cinta.test.ts.
import { buscar, indexar } from "./busqueda.ts";
import { CODIGOS, idiomaDe } from "./i18n/idiomas.ts";

/** De un lugar al siguiente, en pixeles: la pieza y su hueco. */
export const PASO = 108;
/** Lo que mide una pieza de ancho. */
export const PIEZA = 92;

/**
 * El orden de la cinta con lo guardado y la tabla de hoy: primero lo que el
 * fan acomodó, sin quienes ya no compiten, y al final los que llegaron
 * después, como van en la comunidad.
 */
export function ordenar(guardado: readonly string[] | null, comunidad: readonly string[]): string[] {
  const compiten = new Set(comunidad);
  const suyo = [...new Set(guardado ?? [])].filter((s) => compiten.has(s));
  const puestos = new Set(suyo);
  return [...suyo, ...comunidad.filter((s) => !puestos.has(s))];
}

/** Los que entraron al ranking después de guardar la cinta. Sin cinta, ninguno. */
export function nuevas(guardado: readonly string[] | null, comunidad: readonly string[]): string[] {
  if (!guardado?.length) return [];
  const puestos = new Set(guardado);
  return comunidad.filter((s) => !puestos.has(s));
}

const entre = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);

/** Pone una pieza en un lugar (desde 0) y recorre a las demás. */
export function mover(orden: readonly string[], pieza: string, lugar: number): string[] {
  if (!orden.includes(pieza)) return [...orden];
  const resto = orden.filter((s) => s !== pieza);
  const a = entre(Math.round(lugar), 0, resto.length);
  return [...resto.slice(0, a), pieza, ...resto.slice(a)];
}

/** Sobre qué lugar está una pieza cuya orilla izquierda va en `x`. */
export const lugarBajo = (x: number, total: number, paso = PASO) => entre(Math.round(x / paso), 0, Math.max(0, total - 1));

/** Dónde se dibuja la pieza del lugar `i` mientras otra viaja de `desde` a `hacia`: las vecinas le abren hueco. */
export function lugarAbierto(i: number, desde: number, hacia: number): number {
  if (i === desde) return hacia;
  if (desde < i && i <= hacia) return i - 1;
  if (hacia <= i && i < desde) return i + 1;
  return i;
}

export const mismoOrden = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((s, i) => s === b[i]);

/**
 * La pieza que mejor responde a lo que se escribe, con el mismo buscador del
 * sitio (docs/BUSQUEDA.md): sin acentos, a medio escribir y con errores de dedo.
 */
export function hallar(piezas: { slug: string; nombre: string }[], texto: string, idioma: string): string | null {
  if (!texto.trim()) return null;
  const cual = idiomaDe(idioma);
  const indice = indexar(piezas.map((p) => ({
    id: p.slug, kind: "candidate", slug: p.slug, nombres: CODIGOS.map((c) => (c === cual || c === "en" ? p.nombre : "")),
  })));
  return buscar(indice, texto, cual).hallazgos[0]?.entrada.id ?? null;
}

// ---- La cámara de después del voto (punto 42) ----

/** Un encuadre: la tira se corre `x` pixeles y se dibuja a `escala`. `en` es el lugar que mira; null, la cinta entera. */
export type Encuadre = { x: number; escala: number; en: number | null };

/** De cerca: la pieza al centro, con sus dos vecinas a los lados. */
export function deCerca(lugar: number, ancho: number, paso = PASO): Encuadre {
  const escala = Math.min(1.25, ancho / (paso * 3));
  return { x: ancho / 2 - (lugar + 0.5) * paso * escala, escala, en: lugar };
}

/** De lejos: la cinta completa, centrada. Con pocas piezas tampoco llega a su tamaño: arriba va la marca de cada favorito. */
export function deLejos(total: number, ancho: number, paso = PASO): Encuadre {
  const escala = Math.min(0.72, ancho / (paso * Math.max(1, total)));
  return { x: (ancho - total * paso * escala) / 2, escala, en: null };
}

/**
 * Dónde se dibuja la marca de la pieza `i` con la cinta entera a la vista, sin que se corte en la
 * orilla. `punta` es lo que se corre su flecha para seguir señalando a la pieza.
 */
export function marcaDe(i: number, total: number, e: Encuadre, mitad: number, paso = PASO): { x: number; punta: number } {
  const pieza = e.x + (i + 0.5) * paso * e.escala;
  const ancho = 2 * e.x + total * paso * e.escala; // la cinta va centrada (deLejos)
  const x = Math.min(Math.max(pieza, mitad), Math.max(mitad, ancho - mitad));
  const tope = mitad - 12; // la flecha no se sale de la esquina redonda
  return { x, punta: Math.min(tope, Math.max(-tope, pieza - x)) };
}

/** Cuántos favoritos visita la cámara antes de alejarse. */
export const VISITAS = 3;

/** El recorrido: hasta tres favoritos, del mejor colocado al último, y la cinta entera. */
export function recorrido(mios: readonly number[], total: number, ancho: number): Encuadre[] {
  const paradas = [...new Set(mios)].filter((i) => i >= 0 && i < total).sort((a, b) => a - b).slice(0, VISITAS);
  return [...paradas.map((i) => deCerca(i, ancho)), deLejos(total, ancho)];
}

/** Cuántos votos le faltan para alcanzar al primero. 0: ya está en la cima. */
export function faltanParaLaCima(filas: readonly { candidate: string; votes: number }[], candidato: string): number | null {
  const suya = filas.find((f) => f.candidate === candidato);
  if (!suya) return null;
  return Math.max(...filas.map((f) => f.votes)) - suya.votes;
}
