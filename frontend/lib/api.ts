// Cliente de la API del lector. Si la API no responde, usa datos de ejemplo
// para que la interfaz se pueda ver mientras se desarrolla.

export type RankingSummary = {
  community: string;
  ranking: string;
  votes: number; // votos vigentes de la temporada que corre
  alltime_votes?: number;
  title?: string;
};
export type RankingRow = {
  position: number;
  candidate: string;
  name?: string;
  votes: number;
  fans: number;
  first_vote: number | null; // null: todavía sin votos
};
export type TimelineVote = {
  close_time: number;
  chain?: string;
  community: string;
  ranking: string;
  candidate: string;
  wallet: string;
  kind?: "free" | "paid";
  moved?: boolean; // llegó por un cambio del voto gratis
  in_force?: boolean; // false: voto gratis que después se movió a otro candidato
};
export type Loaded<T> = { data: T; demo: boolean };

const BASE = process.env.NEXT_PUBLIC_INDEXER_URL ?? "http://localhost:8000";

async function get<T>(path: string, fallback: T): Promise<Loaded<T>> {
  try {
    const res = await fetch(`${BASE}${path}`, { cache: "no-store" });
    if (!res.ok) throw new Error(String(res.status));
    return { data: (await res.json()) as T, demo: false };
  } catch {
    return { data: fallback, demo: true };
  }
}

// ---- Datos de ejemplo ----
const DEMO_CANDIDATES: Record<string, string[]> = {
  "magos/mas-poderoso": ["merlin", "gandalf", "dumbledore", "rincewind", "zatanna"],
  "kaiju/mas-temible": ["godzilla", "ghidorah", "mothra", "gamera"],
  "pilotos/mejor-de-la-historia": ["senna", "schumacher", "hamilton", "fangio"],
};

function demoTimeline(): TimelineVote[] {
  const now = Math.floor(Date.now() / 1000);
  const out: TimelineVote[] = [];
  let seed = 7;
  const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (const [key, cands] of Object.entries(DEMO_CANDIDATES)) {
    const [community, ranking] = key.split("/");
    for (let i = 0; i < 40; i++) {
      const idx = Math.floor(Math.pow(rand(), 1.6) * cands.length);
      out.push({
        close_time: now - Math.floor(rand() * 14 * 86400),
        community,
        ranking,
        candidate: cands[idx],
        wallet: `rDemo${Math.floor(rand() * 30)}`,
      });
    }
  }
  return out.sort((a, b) => b.close_time - a.close_time);
}

function demoRanking(community: string, ranking: string): RankingRow[] {
  const votes = demoTimeline().filter(
    (v) => v.community === community && v.ranking === ranking,
  );
  const map = new Map<string, RankingRow>();
  for (const v of votes) {
    const row = map.get(v.candidate) ?? {
      position: 0, candidate: v.candidate, votes: 0, fans: 0, first_vote: v.close_time,
    };
    row.votes += 1;
    row.fans += 1;
    row.first_vote = Math.min(row.first_vote ?? v.close_time, v.close_time);
    map.set(v.candidate, row);
  }
  return [...map.values()]
    .sort((a, b) => b.votes - a.votes)
    .map((r, i) => ({ ...r, position: i + 1 }));
}

function demoRankings(): RankingSummary[] {
  return Object.keys(DEMO_CANDIDATES).map((key) => {
    const [community, ranking] = key.split("/");
    return { community, ranking, votes: 40 };
  });
}

export const fetchRankings = () => get("/rankings", demoRankings());
// Solo los votos vigentes: un voto gratis que se movió ya no suma donde estaba.
export const fetchTimeline = async (): Promise<Loaded<TimelineVote[]>> => {
  const loaded = await get("/timeline", demoTimeline());
  return { ...loaded, data: loaded.data.filter((v) => v.in_force !== false) };
};
export const fetchRanking = (community: string, ranking: string) =>
  get(`/rankings/${community}/${ranking}`, demoRanking(community, ranking));
export const fetchConfig = () =>
  get("/config", {
    project_account: "",
    cost_unit_drops: 1000,
    chains: ["xrpl-testnet"] as string[],
  });

// Costo provisional: el primer voto es gratis y desde el segundo crece
// de forma cuadrática (ver docs/DISENO.md). Debe coincidir con indexer/cost.py.
export function voteCostDrops(voteNumber: number, unitDrops: number): number {
  return unitDrops * Math.max(0, voteNumber - 1) ** 2;
}

export const pretty = (slug: string) =>
  slug.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());

export const fetchWalletVotes = (
  community: string,
  ranking: string,
  wallet: string,
  chain = "xrpl-testnet",
) =>
  get(`/rankings/${community}/${ranking}/wallet/${encodeURIComponent(wallet)}?chain=${encodeURIComponent(chain)}`, {
    votes: 0,
    next_cost_drops: 0,
  });
