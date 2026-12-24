// De qué está hecho cada voto: la "fiesta de las gráficas" parte cada barra en
// votos gratis (de cariño) y votos pagados (empujones comprados), y cuenta los
// fans. El fundador lo pidió el 19 de diciembre de 2026 (revisión de ataques):
// que una compra se vea, y que el voto orgánico tenga su propio orden. Pagar
// está permitido; solo se nota. Lógica pura, sin React (composicion.test.ts).
import type { RankingRow } from "./types";

/** Rayas sobre el color del candidato: así se ve el empujón comprado aun sin
 * distinguir colores (y la gráfica dice lo mismo en su tabla). */
export const RAYADO = {
  symbol: "rect", symbolSize: 1, dashArrayX: [1, 0], dashArrayY: [3, 4], rotation: -Math.PI / 4,
  color: "rgba(26, 20, 48, 0.55)",
};
/** La parte gratis, lisa. Con las rayas encendidas ECharts le pone unas propias
 * a cada serie: estas no se ven. (`decal: "none"` rompe ECharts 5 y deja la
 * gráfica vacía.) */
export const SIN_RAYAS = { color: "transparent" };

export type Composicion = { candidate: string; gratis: number; pagados: number; fans: number; total: number };

/** Los votos gratis y pagados de cada fila. Una fila sin el desglose (lector viejo, histórico) no se parte. */
export function composicion(rows: RankingRow[]): Composicion[] | null {
  if (!rows.length || rows.some((r) => r.free_votes === undefined || r.paid_votes === undefined)) return null;
  return rows.map((r) => ({
    candidate: r.candidate, gratis: r.free_votes ?? 0, pagados: r.paid_votes ?? 0, fans: r.fans, total: r.votes,
  }));
}

/** El orden si solo contaran los votos de cariño (gratis). En empate, el orden que traía la tabla. */
export function ordenOrganico(rows: RankingRow[]): RankingRow[] {
  return rows
    .map((r, i) => ({ r, i }))
    .sort((a, b) => (b.r.free_votes ?? 0) - (a.r.free_votes ?? 0) || a.i - b.i)
    .map(({ r }) => r);
}

/**
 * Qué decir del voto orgánico bajo la gráfica: si el cariño solo coronaría a
 * otro candidato ("otro"), si el líder también gana en cariño ("igual"), o
 * nada cuando no hay votos pagados o no hay desglose.
 */
export function veredictoOrganico(rows: RankingRow[]): { tipo: "otro" | "igual"; candidate: string } | null {
  const partes = composicion(rows);
  if (!partes || !partes.some((p) => p.pagados > 0)) return null;
  const lider = rows[0];
  const organico = ordenOrganico(rows)[0];
  if (!lider || !organico || (organico.free_votes ?? 0) === 0) return null;
  return organico.candidate === lider.candidate
    ? { tipo: "igual", candidate: lider.candidate }
    : { tipo: "otro", candidate: organico.candidate };
}
