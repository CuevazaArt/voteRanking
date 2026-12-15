// La puerta de los textos: `textos("ja")` da el diccionario de ese idioma.
// Las importaciones llevan ".ts" para que las pruebas (node --test) puedan
// cargar este archivo tal cual.
import { DE } from "./de.ts";
import { EN } from "./en.ts";
import { ES, type Textos } from "./es.ts";
import { idiomaDe, type Idioma } from "./idiomas.ts";
import { JA } from "./ja.ts";
import { KO } from "./ko.ts";
import { PT } from "./pt.ts";

export const DICCIONARIOS: Record<Idioma, Textos> = { en: EN, es: ES, ja: JA, ko: KO, pt: PT, de: DE };

/** Los textos de un idioma. Con un idioma desconocido, los del idioma de partida. */
export function textos(idioma: unknown): Textos {
  return DICCIONARIOS[idiomaDe(idioma)];
}

export type { Textos } from "./es.ts";
export * from "./idiomas.ts";
