// Lugares compartidos: con los mismos votos, el mismo lugar.
//
// `position` es el orden único que da el lector (los empates se rompen por
// quién llegó primero). El número que se muestra es `rank`: dos con los mismos
// votos van en el mismo lugar y el siguiente salta (1, 1, 3). Con todos en
// 0 votos, todos van en 1. El lector ya manda `rank` y `tied`; si no vienen
// (datos de demostración o un lector anterior), se calculan aquí.

export type Placed = { position: number; votes: number; rank?: number; tied?: boolean };

export function withPlaces<T extends Placed>(
  rows: T[], { recompute = false }: { recompute?: boolean } = {},
): (T & { rank: number; tied: boolean })[] {
  const count = new Map<number, number>();
  for (const r of rows) count.set(r.votes, (count.get(r.votes) ?? 0) + 1);
  const above = new Map<number, number>();
  let seen = 0;
  for (const votes of [...count.keys()].sort((a, b) => b - a)) {
    above.set(votes, seen);
    seen += count.get(votes) ?? 0;
  }
  return rows.map((r) => ({
    ...r,
    rank: (recompute ? undefined : r.rank) ?? (above.get(r.votes) ?? 0) + 1,
    tied: (recompute ? undefined : r.tied) ?? (count.get(r.votes) ?? 0) > 1,
  }));
}

/** El lugar que se muestra para una fila: el compartido si se conoce, si no
 * el orden único. Sirve donde solo llega un número, como un veredicto. */
export const placeShown = (p: { rank?: number | null; position?: number | null }): number | null =>
  p.rank ?? p.position ?? null;

/** Lo mismo para una fila de la tabla: sin votos no hay lugares (decisión del 28 de diciembre de 2026). */
export const placeInTable = (r: { rank?: number | null; position?: number | null; votes: number | null }): number | null =>
  (r.votes ?? 0) > 0 ? placeShown(r) : null;

/** Cómo se nombra una fila en las gráficas: su medalla o su lugar, y solo el nombre si no tiene votos. */
export const conSuLugar = (r: { rank: number; votes: number }, nombre: string): string =>
  r.votes > 0 ? `${medal(r.rank, r.votes) ?? `#${r.rank}`} ${nombre}` : nombre;

/** La medalla del lugar, solo si tiene votos: en 0 no hay podio todavía. */
export function medal(rank: number, votes: number): string | null {
  if (votes <= 0) return null;
  return ["🥇", "🥈", "🥉"][rank - 1] ?? null;
}
