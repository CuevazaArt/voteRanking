// La guía de después de votar (docs/ACCESO_RAPIDO.md). Juan, 24 de diciembre de
// 2026: "propongo que se retroalimente al usuario acia el siguiente boton u
// accion opcional a continuacion, a manera de guia como algun destello discreto
// ... queremos que el user vote una y otra vez, y entre cada voto comente y
// comparta idealmente". El orden que eligió: comentar, compartir, siguiente tema.
//
// Señala un solo paso a la vez, siempre algo opcional. Vive en la memoria de la
// página: no se guarda en ningún lado. Se prueba en guiaDelVoto.test.ts.
import { useSyncExternalStore } from "react";
import type { Destino } from "./barra.ts";

export const PASOS = ["comentar", "compartir", "siguiente"] as const;
export type Paso = (typeof PASOS)[number];

/** El voto que se acaba de contar. `cercanos`: a qué temas invita la hoja donde se votó, los más cercanos primero. */
export type Votado = Destino & { candidate: string; name: string; cercanos?: readonly Destino[] };
export type Guia = {
  voto: Votado;
  /** El paso que se señala ahora. */
  paso: Paso;
  /** Los que ya hizo o saltó. */
  hechos: readonly Paso[];
  /** La fiesta del voto todavía está en marcha: el destello y el sonido esperan a que termine. */
  quieta?: boolean;
  /** A dónde seguir votando. undefined: todavía se busca; null: ya votó en todos. */
  siguiente?: Destino | null;
};

/** La guía con el primer paso que falta, o null si ya no hay ninguno. */
function conElQueToca(guia: Omit<Guia, "paso">): Guia | null {
  const paso = PASOS.find((p) => !guia.hechos.includes(p) && !(p === "siguiente" && guia.siguiente === null));
  return paso ? { ...guia, paso } : null;
}

/** La guía de un voto recién contado. `sinComentar`: no hay dónde, o ya dijo por qué, y empieza en compartir. */
export const guiaDe = (voto: Votado, { quieta = false, sinComentar = false } = {}): Guia =>
  conElQueToca({ voto, hechos: sinComentar ? ["comentar"] : [], quieta })!;

/** La guía después de hacer, o de saltar, un paso. Se pueden hacer en cualquier orden; ir al siguiente tema la termina. */
export function trasElPaso(guia: Guia | null, hecho: Paso): Guia | null {
  if (!guia || hecho === "siguiente") return null;
  if (guia.hechos.includes(hecho)) return guia;
  // Quien ya hizo algo no espera a que acabe la fiesta.
  return conElQueToca({ ...guia, hechos: [...guia.hechos, hecho], quieta: false });
}

/** La guía cuando ya se sabe a dónde seguir. Si solo faltaba eso y no hay a dónde, termina. */
export function conSiguiente(guia: Guia | null, topic: string, siguiente: Destino | null): Guia | null {
  if (!guia || guia.voto.topic !== topic) return guia;
  return conElQueToca({ ...guia, siguiente });
}

// ---- En la página ----

let actual: Guia | null = null;
const oyentes = new Set<() => void>();
const poner = (nueva: Guia | null) => {
  if (nueva === actual) return;
  actual = nueva;
  oyentes.forEach((f) => f());
};

export const empezarGuia = (voto: Votado, como?: Parameters<typeof guiaDe>[1]) => poner(guiaDe(voto, como));
/** Terminó la fiesta de ese voto. */
export const despertarGuia = (topic: string) => {
  if (actual?.quieta && actual.voto.topic === topic) poner({ ...actual, quieta: false });
};
/** Hizo este paso, o lo saltó: la guía pasa al que sigue. */
export const avanzarGuia = (hecho: Paso) => poner(trasElPaso(actual, hecho));
export const ponerSiguiente = (topic: string, siguiente: Destino | null) => poner(conSiguiente(actual, topic, siguiente));
export const cortarGuia = () => poner(null);
export const verGuia = (): Guia | null => actual;

const oir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
export const useGuia = (): Guia | null => useSyncExternalStore(oir, verGuia, () => null);
