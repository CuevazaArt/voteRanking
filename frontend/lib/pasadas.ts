// La página de votaciones terminadas (docs/HISTORICO.md): qué pide la
// dirección, cómo se arman sus enlaces y qué se resume de cada resultado.
// Lógica pura, sin React ni red. Se prueba en pasadas.test.ts.

import { SLUG } from "./forum.ts";
import type { PastRow, PastVotes } from "./types.ts";

export const RUTA_DEL_HISTORICO = "/archive";
export const RESULTADOS_POR_PAGINA = 24;

export type Consulta = {
  /** El día en que empezó la temporada: "2026-12-01". */
  season?: string;
  community?: string;
  ranking?: string;
  page: number;
};

type Parametros = Record<string, string | string[] | undefined>;
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Lo que pide la dirección; lo que no tiene forma válida se ignora. */
export function leerConsulta(p: Parametros): Consulta {
  const season = uno(p.season);
  const community = uno(p.community);
  const ranking = uno(p.ranking);
  const page = uno(p.page);
  return {
    ...(/^\d{4}-\d{2}-\d{2}$/.test(season) ? { season } : {}),
    ...(SLUG.test(community) ? { community } : {}),
    // Un ranking solo se entiende dentro de su comunidad.
    ...(SLUG.test(community) && SLUG.test(ranking) ? { ranking } : {}),
    page: /^[1-9]\d{0,3}$/.test(page) ? Number(page) : 1,
  };
}

/** La dirección de una consulta, sin idioma delante y sin lo que ya va por omisión. */
export function enlaceDelHistorico({ season, community, ranking, page = 1 }: Partial<Consulta> = {}): string {
  const q = new URLSearchParams();
  // La vida de un ranking trae todas sus temporadas: la temporada no aplica.
  if (season && !ranking) q.set("season", season);
  if (community) q.set("community", community);
  if (community && ranking) q.set("ranking", ranking);
  if (page > 1) q.set("page", String(page));
  const texto = q.toString();
  return texto ? `${RUTA_DEL_HISTORICO}?${texto}` : RUTA_DEL_HISTORICO;
}

/** La misma consulta como la entiende el lector. */
export function consultaDelLector({ season, community, ranking, page }: Consulta): string {
  const q = new URLSearchParams();
  if (season) q.set("period", season);
  if (community) q.set("community", community);
  if (ranking) q.set("ranking", ranking);
  q.set("limit", String(RESULTADOS_POR_PAGINA));
  if (page > 1) q.set("offset", String((page - 1) * RESULTADOS_POR_PAGINA));
  return `?${q}`;
}

/** La gráfica de una temporada, en la página de su ranking. Un resultado guardado de
 *  antes de un reinicio de la red ya no la tiene: se va a la página, sin temporada. */
export const paginaDelResultado = (r: { community: string; ranking: string; season: number; saved?: boolean }): string => {
  const pagina = `/r/${encodeURIComponent(r.community)}/${encodeURIComponent(r.ranking)}`;
  return r.saved ? pagina : `${pagina}?season=${r.season}`;
};

/** ¿Terminó ya alguna temporada? */
export const hayPasado = (d: Pick<PastVotes, "periods">) => d.periods.length > 0;

/** Quién quedó en primer lugar: uno, varios si empataron, o nadie si no hubo votos. */
export const ganadores = <T extends Pick<PastRow, "position" | "votes" | "rank">>(rows: readonly T[]): T[] =>
  rows.filter((r) => r.votes > 0 && (r.rank ?? r.position) === 1);

/** Qué parte del primer lugar tiene cada quien, de 0 a 100, para dibujar su barra. */
export const parteDelPrimero = (votes: number, rows: readonly Pick<PastRow, "votes">[]): number => {
  const mas = Math.max(0, ...rows.map((r) => r.votes));
  return mas ? Math.round((votes / mas) * 100) : 0;
};
