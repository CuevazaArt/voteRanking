// La elección sin wallet (docs/BIENVENIDA.md): quien llega puede tocar a su
// favorito antes de tener wallet. La elección se guarda solo en este
// navegador, se le dice que todavía no cuenta y lo espera mientras prepara su
// wallet. Nunca entra al conteo: no va al lector ni a la cadena.
//
// PROVISIONAL (punto 2 de la revisión de la alpha): celebrar una elección que
// todavía no cuenta es una decisión pendiente. Con esta constante en `false` el
// sitio vuelve a pedir la wallet sin guardar ni mostrar ninguna elección.
export const ELECCION_SIN_WALLET = true;

const KEY = "vr-eleccion";
const EVENT = "vr-eleccion-change";

/** Cuántas elecciones se guardan como mucho: las más recientes. */
export const TOPE_DE_ELECCIONES = 12;
/** Una elección que nadie hizo contar se olvida a los 90 días. */
export const DIAS_DE_ELECCION = 90;

export type Eleccion = {
  galaxy: string;
  topic: string;
  /** La temporada en que se eligió: al cambiar, la elección ya no vale. */
  season: number | null;
  candidate: string;
  /** El nombre del candidato y el título del tema, como se veían al elegir. */
  name: string;
  title: string;
  /** En qué idioma están. Las guardadas antes del 29 de diciembre de 2026 no lo traen. */
  lang?: string;
  /** Cuándo se eligió, en segundos. */
  at: number;
};

const texto = (v: unknown, largo: number): v is string => typeof v === "string" && v.length > 0 && v.length <= largo;

function valida(e: unknown): e is Eleccion {
  if (!e || typeof e !== "object") return false;
  const x = e as Record<string, unknown>;
  return texto(x.galaxy, 80) && texto(x.topic, 80) && texto(x.candidate, 120)
    && texto(x.name, 200) && texto(x.title, 200)
    && (x.lang === undefined || texto(x.lang, 5))
    && (x.season === null || Number.isInteger(x.season))
    && typeof x.at === "number" && Number.isFinite(x.at);
}

/** Lo guardado, ya revisado: lo que no tenga la forma de una elección se descarta. */
export function leerElecciones(guardado: string | null | undefined): Eleccion[] {
  if (!guardado) return [];
  try {
    const lista: unknown = JSON.parse(guardado);
    return Array.isArray(lista) ? lista.filter(valida) : [];
  } catch {
    return [];
  }
}

const mismo = (e: Eleccion, galaxy: string, topic: string) => e.galaxy === galaxy && e.topic === topic;

/** Las elecciones que siguen en pie: ni viejas ni del futuro. */
export function vigentes(todas: Eleccion[], ahora: number): Eleccion[] {
  const desde = ahora - DIAS_DE_ELECCION * 86400;
  return todas.filter((e) => e.at >= desde && e.at <= ahora + 3600);
}

/** Con una elección nueva: reemplaza la del mismo tema y va primero. */
export function conEleccion(todas: Eleccion[], nueva: Eleccion): Eleccion[] {
  return [nueva, ...todas.filter((e) => !mismo(e, nueva.galaxy, nueva.topic))].slice(0, TOPE_DE_ELECCIONES);
}

/** Sin la elección de un tema: al quitarla o cuando el voto ya cuenta. */
export function sinEleccion(todas: Eleccion[], galaxy: string, topic: string): Eleccion[] {
  return todas.filter((e) => !mismo(e, galaxy, topic));
}

/** La elección de un tema en la temporada que corre, si la hay. */
export function eleccionDe(
  todas: Eleccion[], galaxy: string, topic: string, season: number | null,
): Eleccion | null {
  return todas.find((e) => mismo(e, galaxy, topic) && e.season === season) ?? null;
}

// ---- En el navegador ----

const ahoraEnSegundos = () => Math.floor(Date.now() / 1000);

/** Las elecciones guardadas en este navegador que siguen en pie, la más reciente primero. */
export function elecciones(): Eleccion[] {
  if (!ELECCION_SIN_WALLET) return [];
  try {
    return vigentes(leerElecciones(localStorage.getItem(KEY)), ahoraEnSegundos());
  } catch {
    return [];
  }
}

function guardar(lista: Eleccion[]) {
  try {
    if (lista.length) localStorage.setItem(KEY, JSON.stringify(lista));
    else localStorage.removeItem(KEY);
  } catch {
    // Sin almacenamiento: la elección dura lo que dure la hoja abierta.
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Guarda la elección. Devuelve true si es nueva o cambió de candidato (para celebrarla una sola vez). */
export function elegir(e: Omit<Eleccion, "at">): boolean {
  if (!ELECCION_SIN_WALLET) return false;
  const todas = elecciones();
  const antes = eleccionDe(todas, e.galaxy, e.topic, e.season);
  if (antes?.candidate === e.candidate) return false;
  guardar(conEleccion(todas, { ...e, at: ahoraEnSegundos() }));
  return true;
}

/** La misma elección, con sus nombres en otro idioma. */
export function renombrarEleccion(de: Eleccion, nombres: { title: string; name?: string; lang: string }) {
  const todas = elecciones();
  const esta = (e: Eleccion) => mismo(e, de.galaxy, de.topic) && e.candidate === de.candidate && e.at === de.at;
  if (!todas.some(esta)) return; // mientras se pedían, eligió otra cosa
  guardar(todas.map((e) => (esta(e) ? { ...e, title: nombres.title, name: nombres.name ?? e.name, lang: nombres.lang } : e)));
}

/** Olvida la elección de un tema. */
export function olvidarEleccion(galaxy: string, topic: string) {
  const todas = elecciones();
  if (todas.some((e) => mismo(e, galaxy, topic))) guardar(sinEleccion(todas, galaxy, topic));
}

export function alCambiarEleccion(listener: () => void): () => void {
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}
