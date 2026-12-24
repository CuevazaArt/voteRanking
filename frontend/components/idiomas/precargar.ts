import type { Idioma } from "@/lib/i18n/idiomas";

// Los mismos pedazos de JavaScript que pide el proveedor de cada idioma (index.tsx).
const EMPEZAR: Record<Idioma, () => Promise<unknown>> = {
  en: () => import("./en"),
  es: () => import("./es"),
  ja: () => import("./ja"),
  ko: () => import("./ko"),
  pt: () => import("./pt"),
  de: () => import("./de"),
};

/**
 * Empieza a bajar los textos de un idioma antes de que haga falta. Al cambiar de
 * idioma, sin esto el navegador se enteraba de que los necesitaba hasta tener la
 * página: dos esperas seguidas en vez de una. Si falla, la página los pide sola.
 */
export function precargarIdioma(idioma: Idioma): void {
  EMPEZAR[idioma]().catch(() => {});
}
