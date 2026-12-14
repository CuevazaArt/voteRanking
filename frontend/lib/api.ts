// Cliente de la API del lector. Si la API no responde, usa datos de ejemplo
// (lib/demo.ts) para que la interfaz se pueda ver mientras se desarrolla, y
// la página avisa que son de ejemplo.
import {
  demoHistory,
  demoInfo,
  demoNetwork,
  demoRadar,
  demoRanking,
  demoRankings,
  demoSearch,
  demoTimeline,
  demoTrends,
} from "./demo";
import type {
  Config,
  History,
  Loaded,
  Network,
  Radar,
  RankingInfo,
  RankingRow,
  RankingSummary,
  SearchResult,
  TimelineVote,
  Trends,
  View,
} from "./types";

export type * from "./types";
export { pretty } from "./explorer";

const BASE = process.env.NEXT_PUBLIC_INDEXER_URL ?? "http://localhost:8000";

// Las páginas se guardan en la CDN y se refrescan cada pocos segundos
// (docs/PLAN_ALPHA.md, 2.1): así una visita no despierta la base de Neon.
const REVALIDATE_SECONDS = 15;
// `next` lo entiende el fetch de Next.js; el tipo se declara aquí porque la
// revisión de tipos corre antes de que Next genere sus propias declaraciones.
const CACHED: RequestInit & { next: { revalidate: number } } = { next: { revalidate: REVALIDATE_SECONDS } };

async function get<T>(path: string, fallback: () => T): Promise<Loaded<T>> {
  try {
    const res = await fetch(`${BASE}${path}`, CACHED);
    if (!res.ok) throw new Error(String(res.status));
    return { data: (await res.json()) as T, demo: false };
  } catch {
    return { data: fallback(), demo: true };
  }
}

/** Como `get`, pero un 404 de la API es "no existe" (null), no una falla. */
async function getOrMissing<T>(path: string, fallback: () => T | null): Promise<Loaded<T | null>> {
  try {
    const res = await fetch(`${BASE}${path}`, CACHED);
    if (res.status === 404) return { data: null, demo: false };
    if (!res.ok) throw new Error(String(res.status));
    return { data: (await res.json()) as T, demo: false };
  } catch {
    return { data: fallback(), demo: true };
  }
}

const part = (s: string) => encodeURIComponent(s);
const rankingPath = (community: string, ranking: string) => `/rankings/${part(community)}/${part(ranking)}`;

export const fetchRankings = () => get<RankingSummary[]>("/rankings", demoRankings);

export const fetchTrends = (days = 7, limit = 6) =>
  get<Trends>(`/trends?days=${days}&limit=${limit}`, () => demoTrends(days, limit));

export const fetchSearch = (query: string) =>
  get<SearchResult>(`/search?q=${part(query)}`, () => demoSearch(query));

export const fetchNetwork = () => get<Network>("/network", demoNetwork);

// Solo los votos vigentes: un voto gratis que se movió ya no suma donde estaba.
export const fetchTimeline = async (): Promise<Loaded<TimelineVote[]>> => {
  const loaded = await get<TimelineVote[]>("/timeline", demoTimeline);
  return { ...loaded, data: loaded.data.filter((v) => v.in_force !== false) };
};

export function fetchRanking(community: string, ranking: string, view: View = "today", season?: number) {
  const query = view === "alltime" ? "?view=alltime" : season ? `?season=${season}` : "";
  return get<RankingRow[]>(`${rankingPath(community, ranking)}${query}`, () => demoRanking(community, ranking, view));
}

export const fetchRankingInfo = (community: string, ranking: string) =>
  getOrMissing<RankingInfo>(`${rankingPath(community, ranking)}/info`, () => demoInfo(community, ranking));

export const fetchHistory = (community: string, ranking: string, season?: number) =>
  get<History>(
    `${rankingPath(community, ranking)}/history${season ? `?season=${season}` : ""}`,
    () => demoHistory(community, ranking),
  );

export const fetchRadar = (community: string, ranking: string, view: View = "today") =>
  getOrMissing<Radar>(
    `${rankingPath(community, ranking)}/radar${view === "alltime" ? "?view=alltime" : ""}`,
    () => demoRadar(community, ranking, view),
  );

export const fetchConfig = () =>
  get<Config>("/config", () => ({
    project_account: "",
    cost_unit_drops: 1000,
    move_cooldown_seconds: 7 * 86400,
    chains: ["xrpl-testnet"],
    paradigm: {
      provisional: true, season_months: 3, first_season_starts_at: "2026-12-01T00:00:00Z",
      move_cooldown_seconds: 7 * 86400,
      new_member_round: { when: "season_start", nomination_days: 14 }, cost_formula: "open",
    },
  }));

// Costo provisional: el primer voto es gratis y desde el segundo crece
// de forma cuadrática (ver docs/DISENO.md). Debe coincidir con indexer/cost.py.
export function voteCostDrops(voteNumber: number, unitDrops: number): number {
  return unitDrops * Math.max(0, voteNumber - 1) ** 2;
}

export const fetchWalletVotes = (
  community: string,
  ranking: string,
  wallet: string,
  chain = "xrpl-testnet",
) => {
  // El estado de una wallet cambia con cada voto: nunca se guarda en caché.
  const path = `${rankingPath(community, ranking)}/wallet/${part(wallet)}?chain=${part(chain)}`;
  return fetch(`${BASE}${path}`, { cache: "no-store" })
    .then(async (res) => {
      if (!res.ok) throw new Error(String(res.status));
      return { data: (await res.json()) as { votes: number; next_cost_drops: number }, demo: false };
    })
    .catch(() => ({ data: { votes: 0, next_cost_drops: 0 }, demo: true }));
};
