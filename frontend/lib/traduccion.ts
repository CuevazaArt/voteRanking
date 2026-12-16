// Traducciones del contenido de la base (docs/TRADUCCION.md).
//
// El lector aplica solo las traducciones del catálogo cuando la página pide
// `?lang=`; cada objeto traducido trae `i18n` con "auto" (borrador de máquina)
// o "revisada" (aprobada por el staff). Los mensajes del foro llegan en su
// idioma original con `lang`, y quien lee pide la traducción con un botón.

/** Marca de traducción que manda el lector: campo -> "auto" | "revisada". */
export type MarcasDeTraduccion = Partial<Record<string, "auto" | "revisada">>;

/** El idioma base del contenido: se escribe en inglés y lo demás se traduce. */
export const IDIOMA_BASE = "en";

/**
 * El idioma de un texto del catálogo que quedó sin traducir, para el atributo
 * `lang` (el lector lo manda en `lang_of`). undefined si está en el de la página.
 */
export function idiomaOriginal(
  item: { lang_of?: Partial<Record<string, string>> } | null | undefined,
  campo: string,
): string | undefined {
  return item?.lang_of?.[campo] || undefined;
}

const IDIOMA = /^[a-z]{2}$/;

/** `path` con `lang=` añadido (o tal cual si el idioma no es válido). */
export function conIdioma(path: string, lang?: string | null): string {
  if (!lang || !IDIOMA.test(lang)) return path;
  return `${path}${path.includes("?") ? "&" : "?"}lang=${lang}`;
}

/** ¿Algún texto de este objeto es una traducción de máquina sin revisar? */
export function esAutomatica(item: { i18n?: MarcasDeTraduccion } | null | undefined, campo?: string): boolean {
  const marcas = item?.i18n;
  if (!marcas) return false;
  return campo ? marcas[campo] === "auto" : Object.values(marcas).includes("auto");
}

/** ¿Hay traducciones de máquina en algún lugar de estos datos? */
export function hayAutomaticas(datos: unknown): boolean {
  if (Array.isArray(datos)) return datos.some(hayAutomaticas);
  if (!datos || typeof datos !== "object") return false;
  if (esAutomatica(datos as { i18n?: MarcasDeTraduccion })) return true;
  return Object.values(datos as Record<string, unknown>).some(
    (v) => typeof v === "object" && v !== null && hayAutomaticas(v),
  );
}

/** ¿Este mensaje está en otro idioma que el de la página? (sin `lang`, el idioma base). */
export function otroIdioma(idiomaDelTexto: string | null | undefined, idiomaDeLaPagina: string): boolean {
  return (idiomaDelTexto || IDIOMA_BASE) !== idiomaDeLaPagina;
}

export type Traduccion = { text: string; lang: string; source_lang: string; auto: boolean; cached: boolean };
