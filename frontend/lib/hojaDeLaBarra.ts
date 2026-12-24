// Qué hoja de la barra está abierta (docs/ACCESO_RAPIDO.md). La barra vive en la
// plantilla, pero la abren también otras piezas: la hoja del voto, para ir al
// siguiente tema, y una firma que Xaman devuelve a una página donde su tema no
// está. Vive en la memoria de la página.
import { useSyncExternalStore } from "react";

export type HojaDeLaBarra =
  /** Votar en un tema. Sin candidato, primero se elige uno. */
  | { cual: "voto"; topic: string; candidate?: string | null }
  /** Elegir en qué tema votar. */
  | { cual: "temas" }
  /** El comentario que toca, y escribir. */
  | { cual: "jurado" }
  /** En qué va el voto ya firmado. */
  | { cual: "recorrido" };

let abierta: HojaDeLaBarra | null = null;
const oyentes = new Set<() => void>();
const poner = (nueva: HojaDeLaBarra | null) => { abierta = nueva; oyentes.forEach((f) => f()); };

export const abrirHoja = (hoja: HojaDeLaBarra) => poner(hoja);
/** Cierra la que está abierta. Con `esta`, solo si sigue siendo esa: al pasar de una hoja
 * a otra, el aviso de que la primera se cerró llega cuando la segunda ya está abierta. */
export const cerrarHoja = (esta?: HojaDeLaBarra) => { if (abierta && (!esta || esta === abierta)) poner(null); };

const oir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
export const useHojaDeLaBarra = (): HojaDeLaBarra | null => useSyncExternalStore(oir, () => abierta, () => null);

// ---- Las mesas de voto que hay en la página ----

const mesas = new Map<string, number>();
/** Una mesa de voto de este tema está en la página: ella retoma su firma a medias. Devuelve cómo quitarla. */
export function ponerMesa(topic: string): () => void {
  mesas.set(topic, (mesas.get(topic) ?? 0) + 1);
  return () => {
    const quedan = (mesas.get(topic) ?? 1) - 1;
    if (quedan) mesas.set(topic, quedan);
    else mesas.delete(topic);
  };
}
export const hayMesa = (topic: string): boolean => mesas.has(topic);

// ---- Un voto cambió ----

const AVISO = "vr-voto-contado";
/** Un voto de esta persona ya se sabe en qué terminó: quien lo enseñe, que lo vuelva a pedir. */
export function avisarVoto(topic: string) {
  window.dispatchEvent(new CustomEvent(AVISO, { detail: topic }));
}
export function alCambiarElVoto(hacer: (topic: string) => void): () => void {
  const oido = (e: Event) => hacer(String((e as CustomEvent).detail));
  window.addEventListener(AVISO, oido);
  return () => window.removeEventListener(AVISO, oido);
}
