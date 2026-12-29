// Lo último votable que la persona tocó (docs/ACCESO_RAPIDO.md): el tema y, si
// lo hubo, el candidato. La barra lo tiene cargado para votar desde cualquier
// página. Decisión del 24 de diciembre de 2026: se precarga para votar lo último
// votable con lo que la persona interactuó, y se recuerda solo en el
// navegador: ningún servidor sabe qué miró nadie.
//
// Aquí no se guarda si ya votó: eso lo dice el lector solo a su dueño. Se borra
// al salir de la cuenta y se olvida solo a los noventa días. Lógica pura arriba;
// lo del navegador, abajo.
import { useSyncExternalStore } from "react";

export const CLAVE_DE_ULTIMO = "vr-ultimo";
export const DIAS_DEL_ULTIMO = 90;

/** Un toque: abrir un tema, tocar un candidato, votar o comentar. */
export type Toque = {
  galaxy: string;
  topic: string;
  /** El título del tema y el nombre del candidato, como se leían al tocarlos. */
  title: string;
  candidate?: string;
  name?: string;
  /** En qué idioma están esos nombres. */
  lang: string;
};
export type Ultimo = Toque & { at: number };

const texto = (v: unknown, largo: number): v is string => typeof v === "string" && v.length > 0 && v.length <= largo;

/** Lo guardado, ya revisado. Lo viejo y lo que no se entiende cuentan como nada. */
export function leerUltimo(guardado: string | null | undefined, ahora: number): Ultimo | null {
  if (!guardado) return null;
  try {
    const x = JSON.parse(guardado) as Record<string, unknown> | null;
    if (!x || typeof x !== "object") return null;
    if (!texto(x.galaxy, 80) || !texto(x.topic, 80) || !texto(x.title, 300) || !texto(x.lang, 5)) return null;
    if (typeof x.at !== "number" || !Number.isFinite(x.at) || ahora - x.at > DIAS_DEL_ULTIMO * 86_400_000) return null;
    const conCandidato = texto(x.candidate, 120);
    return {
      galaxy: x.galaxy, topic: x.topic, title: x.title, lang: x.lang, at: x.at,
      ...(conCandidato && { candidate: x.candidate as string }),
      ...(conCandidato && texto(x.name, 200) && { name: x.name }),
    };
  } catch {
    return null;
  }
}

/**
 * Lo último, con este toque. Volver a abrir el mismo tema no suelta al candidato
 * que ya se había tocado ahí; `nombres` dice cómo se llama en el idioma de ahora.
 */
export function conToque(antes: Ultimo | null, toque: Toque, ahora: number, nombres: Record<string, string> = {}): Ultimo {
  const candidate = toque.candidate ?? (antes?.topic === toque.topic ? antes.candidate : undefined);
  const { candidate: _c, name: _n, ...tema } = toque;
  if (!candidate) return { ...tema, at: ahora };
  const name = (toque.candidate === candidate ? toque.name : undefined) ?? nombres[candidate]
    ?? (antes?.candidate === candidate && antes.lang === toque.lang ? antes.name : undefined);
  return { ...tema, candidate, ...(name && { name }), at: ahora };
}

/** ¿Dice lo mismo? Para no escribir ni avisar de más. */
const igual = (a: Ultimo | null, b: Ultimo) =>
  a !== null && a.topic === b.topic && a.candidate === b.candidate && a.title === b.title && a.name === b.name && a.lang === b.lang;

/**
 * En qué tema queda cargado un candidato que compite en varios: el que ya estaba
 * cargado, si es uno de ellos, y si no, el primero (van del más movido al menos).
 */
export function temaParaElCandidato<T extends { topic: string }>(ultimo: Ultimo | null, temas: readonly T[]): T | null {
  return temas.find((t) => t.topic === ultimo?.topic) ?? temas[0] ?? null;
}

/**
 * El tema en pocas letras, para el renglón chico de la barra. Los títulos son
 * preguntas que empiezan todas igual ("What is the most…"): cortadas, se leerían
 * iguales. Se quita la entrada de la pregunta y queda lo que las distingue.
 */
export function temaCorto(title: string): string {
  const limpio = title.trim();
  const sin = limpio
    .replace(/^(?:what|which)\s+(.{2,30}?)\s+is\s+the\s+((?:(?:most|least)\s+\S+?|\S+est|best|worst))\s*\?$/i, "$2 $1") // "Which wizard is the most powerful?"
    .replace(/^(?:what|which|who)\s+(?:is|are)\s+(?:the\s+)?/i, "")
    .replace(/^¿\s*(?:cuál|cuáles|qué|quién)\s+(?:es|son)\s+(?:el|la|los|las|lo)?\s*/i, "")
    .replace(/^(?:qual|quais|quem)\s+(?:é|são)\s+(?:o|a|os|as)?\s+/i, "")
    .replace(/^(?:was|wer)\s+(?:ist|sind)\s+/i, "") // en alemán el artículo se queda: sin él, el adjetivo ya no concuerda
    .replace(/^welche[rsnm]?\s+(.+?)\s+ist\s+(der|die|das)\s+/i, "$1: $2 ")
    .replace(/^welche[rsnm]?\s+/i, "")
    .replace(/[はがを]？$|[은는이가]\?$/u, "")
    .replace(/^¿/, "").replace(/\s*[?？]$/u, "");
  return sin ? sin[0].toLocaleUpperCase() + sin.slice(1) : limpio;
}

// ---- En el navegador ----

const AVISO = "vr-ultimo-cambio";
// Cada pestaña carga lo guardado una vez y sigue con lo suyo: lo que se toca en otra no le
// cambia la barra a quien está mirando esta. Al abrir o recargar se toma lo más reciente.
let memoria: string | null = null;
let cargada = false;
let leido: { crudo: string | null; valor: Ultimo | null } = { crudo: null, valor: null };

const crudo = (): string | null => {
  if (!cargada && typeof window !== "undefined") {
    cargada = true;
    try {
      memoria = localStorage.getItem(CLAVE_DE_ULTIMO);
    } catch { /* sin almacenamiento, dura lo que dure la página */ }
  }
  return memoria;
};

/** Lo último que tocó en este navegador, o null. El mismo objeto mientras no cambie. */
export function ultimo(): Ultimo | null {
  const ahora = crudo();
  if (ahora !== leido.crudo) leido = { crudo: ahora, valor: leerUltimo(ahora, Date.now()) };
  return leido.valor;
}

function guardar(nuevo: Ultimo | null) {
  cargada = true;
  memoria = nuevo && JSON.stringify(nuevo);
  try {
    if (memoria) localStorage.setItem(CLAVE_DE_ULTIMO, memoria);
    else localStorage.removeItem(CLAVE_DE_ULTIMO);
  } catch { /* queda en la memoria de la página */ }
  window.dispatchEvent(new Event(AVISO));
}

/** Anota que tocó un tema o un candidato. Gana lo más reciente. */
export function anotarToque(toque: Toque, nombres?: Record<string, string>) {
  const antes = ultimo();
  const nuevo = conToque(antes, toque, Date.now(), nombres);
  if (!igual(antes, nuevo)) guardar(nuevo);
}

/** Los mismos tema y candidato, con sus nombres en otro idioma. */
export function renombrarUltimo(de: Ultimo, nombres: { title: string; name?: string; lang: string }) {
  if (ultimo() !== de) return; // mientras se pedían, tocó otra cosa
  const { name: _, ...resto } = de;
  guardar({ ...resto, title: nombres.title, lang: nombres.lang, ...(de.candidate && nombres.name && { name: nombres.name }) });
}

/** Al salir de la cuenta: quien use después este teléfono no debe verlo. */
export function olvidarUltimo() {
  if (crudo() !== null) guardar(null);
}

function oir(avisar: () => void) {
  // De otra pestaña solo se oye que se borró: al salir de la cuenta se olvida en todas.
  const otra = (e: StorageEvent) => {
    if (e.key !== null && (e.key !== CLAVE_DE_ULTIMO || e.newValue !== null)) return;
    memoria = null;
    avisar();
  };
  window.addEventListener(AVISO, avisar);
  window.addEventListener("storage", otra);
  return () => {
    window.removeEventListener(AVISO, avisar);
    window.removeEventListener("storage", otra);
  };
}
export const useUltimo = (): Ultimo | null => useSyncExternalStore(oir, ultimo, () => null);
