// La puerta de los textos de soporte, términos y privacidad (docs/LEGALES.md):
// `textosLegales("ja")` da los de ese idioma. Solo los usan páginas del
// servidor y el pie (que se arma en el servidor): no viajan al navegador.
import { idiomaDe, type Idioma } from "../i18n/idiomas.ts";
import { DE } from "./de.ts";
import { EN } from "./en.ts";
import { ES } from "./es.ts";
import { JA } from "./ja.ts";
import { KO } from "./ko.ts";
import { PT } from "./pt.ts";
import type { TextosLegales } from "./tipos.ts";

export const LEGALES: Record<Idioma, TextosLegales> = { en: EN, es: ES, ja: JA, ko: KO, pt: PT, de: DE };

/** Los textos de un idioma. Con un idioma desconocido, los del idioma de partida (inglés). */
export function textosLegales(idioma: unknown): TextosLegales {
  return LEGALES[idiomaDe(idioma)];
}

/** Las direcciones de las tres páginas, sin el idioma delante. */
// Las direcciones van en inglés, como todo lo que el sitio muestra al mundo:
// /en/terms y /en/privacy son las de la consola de Xaman, que como ayuda tiene
// /en/support: esa, y las primeras (/soporte, /terminos, /privacidad), redirigen
// aquí (next.config.mjs).
export const RUTAS_LEGALES = { soporte: "/help", terminos: "/terms", privacidad: "/privacy" } as const;

/** Dónde empieza, dentro de /terms, la política de contenido y retiro. */
export const ANCLA_DE_CONTENIDO = "content-policy";

/** El grifo oficial de XRP de prueba (el mismo de la guía de wallet). */
export const GRIFO = "https://xrpl.org/resources/dev-tools/xrp-faucets";
/** La ayuda oficial de Xaman (la misma de la guía de wallet). */
export const AYUDA_XAMAN = "https://help.xaman.app";

/**
 * Las {marcas} que pueden traer los textos. Las que llevan texto (`{guia:…}`)
 * envuelven ese texto en negritas o en un enlace; las que no (`{motivoDatos}`)
 * se cambian por el nombre del motivo tal como sale en el formulario de contacto, o
 * por el del botón de Trove.
 */
export const MARCAS_LEGALES = {
  conTexto: ["b", "guia", "contacto", "terminos", "privacidad", "politica", "misVotos", "ayudaXaman", "grifo", "exploradores"],
  sinTexto: ["motivoDatos", "motivoRetiro", "motivoFalla", "botonLeer", "botonVer"],
} as const;

export type { Bloque, Pagina, TextosLegales } from "./tipos.ts";
