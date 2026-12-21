// Reacciones y el favorito que defiende cada mensaje (docs/FORO_Y_CICLO.md,
// sección 10). Lógica pura, sin React ni red. Se prueba en reacciones.test.ts.

import type { Candidato, Post, Reaccion } from "./forum.ts";

type Reacciones = Pick<Post, "reactions" | "reacted" | "support">;

/** ¿El lector sabe guardar reacciones y favoritos? (migración 0022) */
export const admiteReacciones = (post: Pick<Post, "reactions">) => post.reactions !== undefined;

/** Cómo queda un mensaje al poner o quitar una reacción, antes de que conteste el servidor. */
export function conReaccion(post: Reacciones, cual: Reaccion, poner: boolean): Reacciones {
  const mias = post.reacted ?? [];
  if (mias.includes(cual) === poner) return post;
  const reacted = poner ? [...mias, cual] : mias.filter((r) => r !== cual);
  const n = Math.max(0, (post.reactions?.[cual] ?? 0) + (poner ? 1 : -1));
  const reactions = { ...post.reactions, [cual]: n };
  if (!n) delete reactions[cual];
  // El apoyo cuenta personas: solo cambia con la primera que se pone o la última que se quita.
  const cambia = poner ? !mias.length : !reacted.length;
  return { reactions, reacted, support: Math.max(0, (post.support ?? 0) + (cambia ? (poner ? 1 : -1) : 0)) };
}

export type Bando = { candidato: Candidato; personas: number };

/** A quién se defiende en un hilo y cuántas personas lo hacen, de más a menos.
 * Cada persona cuenta una vez, con lo último que eligió. */
export function bandos(
  posts: readonly Pick<Post, "id" | "author" | "backs">[], candidatos: readonly Candidato[],
): Bando[] {
  const deCada = new Map<string, string>();
  for (const p of [...posts].sort((a, b) => a.id - b.id)) if (p.backs) deCada.set(p.author, p.backs);
  const cuenta = new Map<string, number>();
  for (const quien of deCada.values()) cuenta.set(quien, (cuenta.get(quien) ?? 0) + 1);
  return [...cuenta]
    .map(([slug, personas]) => ({ candidato: candidatos.find((c) => c.candidate === slug) ?? { candidate: slug }, personas }))
    .sort((a, b) => b.personas - a.personas || a.candidato.candidate.localeCompare(b.candidato.candidate));
}
