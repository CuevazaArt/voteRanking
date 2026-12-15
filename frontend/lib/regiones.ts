// Las regiones de los rankings hermanos y el orden "primero tu región".
// Lógica pura: sin React, sin red y sin dependencias. Se prueba con
// `npm test` (regiones.test.ts).
//
// Juan decidió el 15 de diciembre de 2026 que un mismo ranking puede tener
// hermanos por región y uno que los agrupe ("ranking hermanos y uno que los
// agrupe"). Todo sigue disponible para todos: la región solo decide el orden
// en que se muestra cada lista. Primero los de tu región, después los que son
// para todos y al final los de las demás regiones (la cola larga).
//
// Hoy una región es una comunidad de idioma: una por cada idioma del sitio, y
// el idioma de la dirección decide cuál va primero. Si se decide otra forma
// de elegirla (un selector propio, por ejemplo), solo cambia `regionDeIdioma`.

import { CODIGOS, idiomaDe, type Idioma } from "./i18n/idiomas.ts";

/** El nombre permanente del nodo de cada región en la base: "region-ja". */
export function slugDeRegion(idioma: Idioma): string {
  return `region-${idioma}`;
}

/** Todas las regiones, en el orden de los idiomas del botón. */
export const REGIONES: readonly string[] = CODIGOS.map(slugDeRegion);

export function esRegion(valor: unknown): valor is string {
  return typeof valor === "string" && REGIONES.includes(valor);
}

/** La región que va primero para quien lee en ese idioma. */
export function regionDeIdioma(idioma: unknown): string {
  return slugDeRegion(idiomaDe(idioma));
}

/** El idioma de una región ("region-ja" -> "ja"), o null si no es una región conocida. */
export function idiomaDeRegion(region: string | null | undefined): Idioma | null {
  if (!esRegion(region)) return null;
  return region.slice("region-".length) as Idioma;
}

/**
 * Qué tan cerca está un ranking de quien lo ve: 0 si es de su región, 1 si
 * es para todos (sin región) y 2 si es de otra región.
 */
export function cercania(region: string | null | undefined, miRegion: string): 0 | 1 | 2 {
  if (!region) return 1;
  return region === miRegion ? 0 : 2;
}

/**
 * La lista con lo de tu región primero, luego lo que es para todos y al
 * final lo de las demás regiones. Dentro de cada grupo se respeta el orden
 * en que llegó (por votos, por fecha, por lo que haya decidido quien llama).
 * No quita nada: todo sigue en la lista.
 */
export function primeroTuRegion<T>(
  items: readonly T[],
  miRegion: string,
  regionDe: (item: T) => string | null | undefined,
): T[] {
  return items
    .map((item, i) => ({ item, i, c: cercania(regionDe(item), miRegion) }))
    .sort((a, b) => a.c - b.c || a.i - b.i)
    .map(({ item }) => item);
}

/** Cuántos elementos de la lista ya ordenada son de tu región (para marcar dónde empieza el resto). */
export function cuantosDeTuRegion<T>(
  items: readonly T[],
  miRegion: string,
  regionDe: (item: T) => string | null | undefined,
): number {
  return items.filter((item) => cercania(regionDe(item), miRegion) === 0).length;
}
