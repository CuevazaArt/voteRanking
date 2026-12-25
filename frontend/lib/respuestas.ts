// El aviso de que alguien te contestó (docs/FORO_Y_CICLO.md, sección 12). El
// lector dice qué te contestaron; qué ya viste solo lo sabe este navegador:
// ningún servidor guarda qué leyó cada quien. Lógica pura, sin React. Se prueba
// en respuestas.test.ts.

import type { Visitas } from "./conversacion.ts";
import type { Respuesta, ThreadKind } from "./forum.ts";
import { rutaDelHilo, rutaDelTema } from "./rutas.ts";

export const CLAVE_DE_RESPUESTAS = "vr-respuestas";
/** Cada cuánto se vuelve a preguntar, como mucho. */
export const PAUSA_ENTRE_PREGUNTAS = 5 * 60_000;
const MAXIMO = 5;

/** Hasta qué mensaje dijo "Entendido" cada wallet que ha entrado en este navegador. */
export type Vistas = Record<string, number>;

export function leerVistas(guardado: string | null | undefined): Vistas {
  if (!guardado) return {};
  try {
    const dato: unknown = JSON.parse(guardado);
    if (!dato || typeof dato !== "object" || Array.isArray(dato)) return {};
    return Object.fromEntries(Object.entries(dato).filter(([, n]) => Number.isSafeInteger(n) && n > 0)) as Vistas;
  } catch {
    return {};
  }
}

/** Las vistas con esta anotada. Nunca retrocede. */
export function anotarVistas(vistas: Vistas, wallet: string, hasta: number): Vistas {
  const { [wallet]: antes = 0, ...resto } = vistas;
  return Object.fromEntries([[wallet, Math.max(antes, hasta)], ...Object.entries(resto)].slice(0, MAXIMO));
}

/** Lo que falta por ver: ni dicho "Entendido", ni leído ya en su hilo. */
export function porVer(respuestas: readonly Respuesta[], hasta: number, visitas: Visitas): Respuesta[] {
  return respuestas.filter((r) => r.id > hasta && !(r.kind !== "comments" && (visitas[r.thread_id]?.hasta ?? 0) >= r.id));
}

/** Directo a la respuesta, o a cualquier otro mensaje. */
export function direccionDeRespuesta(r: { id: number; thread_id: number; kind: ThreadKind; topic: { slug: string } | null }): string {
  return r.kind === "comments" && r.topic
    ? `${rutaDelTema(r.topic.slug)}#comment-${r.id}`
    : rutaDelHilo(r.thread_id, r.id);
}
