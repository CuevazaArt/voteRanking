// Datos de ejemplo para ver la web sin el lector en Python (por ejemplo, en
// una vista previa de Vercel antes de tener Render y Neon). Siguen el
// catálogo de ejemplo del lector (indexer/voteranking_indexer/catalogo_ejemplo.json)
// y las mismas reglas de orden. Los votos son inventados y siempre los mismos.
import {
  replayHistory,
  searchCatalog,
  shares,
  standings,
  type CatalogForSearch,
  type DemoVote,
} from "./explorer";
import { sumarHermanos } from "./familia";
import { trendScore } from "./portada";
import type {
  History,
  Home,
  Network,
  PastVotes,
  Radar,
  RankingInfo,
  RankingRow,
  RankingSummary,
  SearchResult,
  TimelineVote,
  Trends,
  View,
} from "./types";

const KIND_NAMES: Record<string, string> = {
  comunidad: "Community", categoria: "Category", dimension: "Dimension", candidato: "Candidate",
};

const NODES: { kind: string; kind_name: string; slug: string; name: string }[] = [
  ["comunidad", "wizards", "Wizards"], ["comunidad", "kaiju", "Kaiju"], ["comunidad", "drivers", "Drivers"],
  ["categoria", "fantasy-literature", "Fantasy literature"], ["categoria", "comics", "Comics"],
  ["categoria", "monster-movies", "Monster movies"], ["categoria", "formula-1", "Formula 1"],
  ["dimension", "power", "Power"], ["dimension", "charisma", "Charisma"],
  ["dimension", "speed", "Speed"], ["dimension", "consistency", "Consistency"],
  ["candidato", "merlin", "Merlin"], ["candidato", "gandalf", "Gandalf"],
  ["candidato", "dumbledore", "Dumbledore"], ["candidato", "rincewind", "Rincewind"],
  ["candidato", "zatanna", "Zatanna"], ["candidato", "godzilla", "Godzilla"],
  ["candidato", "ghidorah", "Ghidorah"], ["candidato", "mothra", "Mothra"],
  ["candidato", "gamera", "Gamera"], ["candidato", "senna", "Senna"],
  ["candidato", "schumacher", "Schumacher"], ["candidato", "hamilton", "Hamilton"],
  ["candidato", "fangio", "Fangio"],
].map(([kind, slug, name]) => ({ kind, slug, name, kind_name: KIND_NAMES[kind] ?? kind }));

const EDGES: [string, string, string][] = [
  ["pertenece-a", "merlin", "wizards"], ["pertenece-a", "gandalf", "wizards"],
  ["pertenece-a", "dumbledore", "wizards"], ["pertenece-a", "rincewind", "wizards"],
  ["pertenece-a", "zatanna", "wizards"], ["pertenece-a", "gandalf", "fantasy-literature"],
  ["pertenece-a", "dumbledore", "fantasy-literature"], ["pertenece-a", "rincewind", "fantasy-literature"],
  ["pertenece-a", "zatanna", "comics"], ["pertenece-a", "godzilla", "kaiju"],
  ["pertenece-a", "ghidorah", "kaiju"], ["pertenece-a", "mothra", "kaiju"],
  ["pertenece-a", "gamera", "kaiju"], ["pertenece-a", "monster-movies", "kaiju"],
  ["pertenece-a", "senna", "drivers"], ["pertenece-a", "schumacher", "drivers"],
  ["pertenece-a", "hamilton", "drivers"], ["pertenece-a", "fangio", "drivers"],
  ["pertenece-a", "formula-1", "drivers"], ["relacionado-con", "merlin", "gandalf"],
  ["pertenece-a", "godzilla", "monster-movies"], ["pertenece-a", "ghidorah", "monster-movies"],
  ["pertenece-a", "mothra", "monster-movies"], ["pertenece-a", "gamera", "monster-movies"],
  ["pertenece-a", "senna", "formula-1"], ["pertenece-a", "schumacher", "formula-1"],
  ["pertenece-a", "hamilton", "formula-1"], ["pertenece-a", "fangio", "formula-1"],
];

type DemoRanking = {
  community: string;
  ranking: string;
  title: string;
  dimension?: string;
  general?: string;
  candidates: string[];
  votes: number; // cuántos votos inventar
};

const RANKINGS: DemoRanking[] = [
  { community: "wizards", ranking: "most-powerful", title: "Which wizard is the most powerful?",
    candidates: ["merlin", "gandalf", "dumbledore", "rincewind", "zatanna"], votes: 48 },
  { community: "wizards", ranking: "most-charismatic", title: "Which wizard has the most charisma?",
    dimension: "charisma", general: "most-powerful",
    candidates: ["merlin", "gandalf", "dumbledore", "rincewind", "zatanna"], votes: 22 },
  { community: "kaiju", ranking: "most-fearsome", title: "Which kaiju is the most fearsome?",
    candidates: ["godzilla", "ghidorah", "mothra", "gamera"], votes: 36 },
  { community: "drivers", ranking: "greatest-of-all-time", title: "Who is the greatest driver of all time?",
    candidates: ["senna", "schumacher", "hamilton", "fangio"], votes: 41 },
  { community: "drivers", ranking: "fastest", title: "Who is the fastest driver?",
    dimension: "speed", general: "greatest-of-all-time",
    candidates: ["senna", "schumacher", "hamilton", "fangio"], votes: 18 },
  { community: "drivers", ranking: "most-consistent", title: "Who is the most consistent driver?",
    dimension: "consistency", general: "greatest-of-all-time",
    candidates: ["senna", "schumacher", "hamilton", "fangio"], votes: 15 },
];

// El ranking general de la portada: los fans votan qué tema les importa más.
// Cada tema es un ranking de arriba (su comunidad). No sale en las listas.
const GENERAL: DemoRanking = {
  community: "voteranking", ranking: "grand-ranking", title: "What topic matters most to you?",
  candidates: ["wizards", "kaiju", "drivers"], votes: 34,
};

// Una familia por región de ejemplo (docs/REGIONES.md): un ranking hermano por
// cada idioma del sitio y uno que los agrupa, que suma sus votos. Solo se
// llega a ella por su dirección o por la búsqueda: no sale en la portada, en
// las tendencias ni en la red, para que nada de eso cambie.
const REGION_NAMES: Record<string, string> = {
  "region-en": "English", "region-es": "Español", "region-ja": "日本語",
  "region-ko": "한국어", "region-pt": "Português", "region-de": "Deutsch",
};
const FAMILIA = { community: "desserts", ranking: "best-dessert", title: "What is the best dessert?" };
type DemoHermano = DemoRanking & { region: string };
const HERMANOS: DemoHermano[] = ([
  ["en", ["apple-pie", "brownie", "cheesecake"], 21],
  ["es", ["flan", "churros", "tres-leches-cake", "cheesecake"], 27],
  ["ja", ["mochi", "dorayaki", "cheesecake"], 24],
  ["ko", ["bingsu", "hotteok", "mochi"], 16],
  ["pt", ["brigadeiro", "pastel-de-nata", "flan"], 19],
  ["de", ["strudel", "black-forest-cake", "cheesecake"], 14],
] as [string, string[], number][]).map(([idioma, candidates, votes]) => ({
  community: FAMILIA.community, ranking: `${FAMILIA.ranking}-${idioma}`,
  title: `${FAMILIA.title} (${REGION_NAMES[`region-${idioma}`]})`,
  region: `region-${idioma}`, candidates, votes,
}));
const esElQueAgrupa = (community: string, ranking: string) =>
  community === FAMILIA.community && ranking === FAMILIA.ranking;
const NODOS_DE_FAMILIA = [
  ["apple-pie", "Apple pie"], ["brownie", "Brownie"], ["cheesecake", "Cheesecake"],
  ["flan", "Flan"], ["churros", "Churros"], ["tres-leches-cake", "Tres leches cake"], ["mochi", "Mochi"],
  ["dorayaki", "Dorayaki"], ["bingsu", "Bingsu"], ["hotteok", "Hotteok"], ["brigadeiro", "Brigadeiro"],
  ["pastel-de-nata", "Pastel de nata"], ["strudel", "Apple strudel"], ["black-forest-cake", "Black Forest cake"],
].map(([slug, name]) => ({ kind: "candidato", kind_name: KIND_NAMES.candidato, slug, name }));

const EXTRA_NAMES: Record<string, string> = {
  voteranking: "voteRanking", desserts: "Desserts",
  ...Object.fromEntries(NODOS_DE_FAMILIA.map((n) => [n.slug, n.name])),
};

// El paradigma provisional: temporadas trimestrales desde el 1 de diciembre de 2026.
const SEASONS = [
  ["2026-12-01T00:00:00Z", "2027-03-01T00:00:00Z"],
  ["2027-03-01T00:00:00Z", "2027-06-01T00:00:00Z"],
  ["2027-06-01T00:00:00Z", "2027-09-01T00:00:00Z"],
  ["2027-09-01T00:00:00Z", "2027-12-01T00:00:00Z"],
];
const SEASON_START = Date.parse(SEASONS[0][0]) / 1000;
const COOLDOWN = 7 * 86400;

const nameOf = (slug: string) => NODES.find((n) => n.slug === slug)?.name ?? EXTRA_NAMES[slug] ?? slug;
const communityName = (slug: string) => nameOf(slug);

function seeded(text: string) {
  let seed = 0;
  for (const ch of text) seed = (seed * 31 + ch.charCodeAt(0)) % 233280;
  return () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
}

/** Votos inventados: la preferencia de los fans cambia con el tiempo, para
 * que la gráfica de posiciones tenga subidas y bajadas. */
function votesOf(r: DemoRanking): DemoVote[] {
  const rand = seeded(`${r.community}/${r.ranking}`);
  const now = Math.floor(Date.now() / 1000);
  const end = Math.min(now, Date.parse(SEASONS[0][1]) / 1000);
  const span = Math.max(3600, end - SEASON_START);
  const out: DemoVote[] = [];
  for (let i = 0; i < r.votes; i++) {
    const t = Math.pow(rand(), 0.7); // más votos recientes
    const at = Math.floor(SEASON_START + t * span);
    const weights = r.candidates.map((_, k) => Math.max(0.05, 1 + (k % 2 ? t : -t) * (k + 1) * 0.6 - k * 0.15));
    let pick = rand() * weights.reduce((a, b) => a + b, 0);
    let idx = 0;
    while ((pick -= weights[idx]) > 0 && idx < weights.length - 1) idx++;
    out.push({ candidate: r.candidates[idx], wallet: `rDemo${Math.floor(rand() * 40)}`, at });
  }
  return out.sort((a, b) => a.at - b.at);
}

const members = (r: DemoRanking) => r.candidates.map((slug) => ({ slug, name: nameOf(slug) }));
const find = (community: string, ranking: string) =>
  [...RANKINGS, GENERAL, ...HERMANOS].find((r) => r.community === community && r.ranking === ranking);

export function demoRanking(community: string, ranking: string, _view: View = "today"): RankingRow[] {
  // En el ejemplo solo hay una temporada que ya empezó: hoy e histórico coinciden.
  // El que agrupa no tiene votos propios: suma, voto por voto, los de sus hermanos.
  if (esElQueAgrupa(community, ranking)) {
    return sumarHermanos(HERMANOS.map((h) => ({
      region: h.region, ranking: h.ranking, rows: standings(members(h), votesOf(h)),
    })));
  }
  const r = find(community, ranking);
  return r ? standings(members(r), votesOf(r)) : [];
}

const fichaDeHermano = (h: DemoHermano) => ({
  ranking: h.ranking, title: h.title, region: h.region, region_name: REGION_NAMES[h.region],
});

export function demoRankings(): RankingSummary[] {
  return RANKINGS.map((r) => ({
    community: r.community, community_name: communityName(r.community), ranking: r.ranking,
    title: r.title, status: "consolidated", dimension: r.dimension ?? null,
    dimension_name: r.dimension ? nameOf(r.dimension) : null, general: r.general ?? null,
    season: 1, votes: votesOf(r).length, alltime_votes: votesOf(r).length,
  })).sort((a, b) => b.votes - a.votes);
}

export function demoInfo(community: string, ranking: string): RankingInfo | null {
  if (esElQueAgrupa(community, ranking)) {
    return {
      community, community_name: communityName(community), ranking, title: FAMILIA.title, description: "",
      status: "consolidated", anchor: community, dimension: null, dimension_name: null, general: null,
      dimensions: [], region: null, region_name: null, group: null, is_group: true,
      regions: HERMANOS.map(fichaDeHermano),
      move_cooldown_seconds: COOLDOWN, cost_unit: 1000, max_paid_votes: 10,
      seasons: [], // el que agrupa no tiene temporadas: suma las de sus hermanos
    };
  }
  const r = find(community, ranking);
  if (!r) return null;
  const hermano = HERMANOS.find((h) => h === r);
  const general = r.general ?? r.ranking;
  const family = RANKINGS.filter(
    (x) => x.community === community && (x.ranking === general || x.general === general) && x !== r,
  );
  return {
    community, community_name: communityName(community), ranking, title: r.title, description: "",
    status: "consolidated", anchor: community, dimension: r.dimension ?? null,
    dimension_name: r.dimension ? nameOf(r.dimension) : null, general: r.general ?? null,
    dimensions: family.filter((x) => x.dimension).map((x) => ({
      ranking: x.ranking, title: x.title, dimension: x.dimension!, dimension_name: nameOf(x.dimension!),
    })).sort((a, b) => a.ranking.localeCompare(b.ranking)),
    ...(hermano ? {
      region: hermano.region, region_name: REGION_NAMES[hermano.region], group: FAMILIA.ranking, is_group: false,
      regions: HERMANOS.filter((h) => h !== hermano).map(fichaDeHermano),
    } : {}),
    move_cooldown_seconds: COOLDOWN, cost_unit: 1000, max_paid_votes: 10,
    seasons: SEASONS.map(([starts_at, ends_at], i) => ({
      number: i + 1, starts_at, ends_at, snapshot_hash: null, total_votes: null,
    })),
  };
}

export function demoHistory(community: string, ranking: string): History {
  const r = find(community, ranking);
  if (!r) return { season: null, changes: [] };
  return {
    season: 1, starts_at: SEASONS[0][0], ends_at: SEASONS[0][1],
    changes: replayHistory(members(r), votesOf(r), SEASON_START),
  };
}

export function demoRadar(community: string, ranking: string, view: View = "today"): Radar | null {
  const info = demoInfo(community, ranking);
  if (!info) return null;
  const generalSlug = info.general ?? ranking;
  const generalInfo = demoInfo(community, generalSlug)!;
  const family = [{ ranking: generalSlug, title: generalInfo.title, dimension: null as string | null, label: "General" },
    ...generalInfo.dimensions.map((d) => ({
      ranking: d.ranking, title: d.title, dimension: d.dimension, label: d.dimension_name ?? d.ranking,
    }))];
  const tables = family.map((f) => demoRanking(community, f.ranking, view));
  return {
    view,
    axes: family.map((f, i) => ({ ...f, total: tables[i].reduce((s, row) => s + row.votes, 0) })),
    candidates: demoRanking(community, ranking, view).map((row) => ({
      candidate: row.candidate, name: row.name,
      values: tables.map((t) => {
        const idx = t.findIndex((x) => x.candidate === row.candidate);
        return idx < 0 ? 0 : shares(t)[idx];
      }),
      positions: tables.map((t) => t.find((x) => x.candidate === row.candidate)?.position ?? null),
    })),
  };
}

export function demoTrends(days = 7, limit = 6): Trends {
  const now = Math.floor(Date.now() / 1000);
  const since = now - days * 86400;
  const rankings = RANKINGS.map((r) => {
    const votes = votesOf(r);
    const recent = votes.filter((v) => v.at >= since);
    const current = standings(members(r), votes);
    const then = standings(members(r), votes.filter((v) => v.at < since));
    let mover: Trends["rankings"][number]["mover"] = null;
    for (const row of current) {
      const before = then.find((x) => x.candidate === row.candidate)!.position;
      if (before - row.position > (mover?.gain ?? 0)) {
        mover = { candidate: row.candidate, name: row.name, from: before, to: row.position, gain: before - row.position };
      }
    }
    const leaderOf = (rows: ReturnType<typeof standings>) => rows.find((x) => x.position === 1 && x.votes > 0)?.candidate;
    const leaderThen = leaderOf(standings(members(r), votes.filter((v) => v.at <= now - 86400)));
    const leaderNow = leaderOf(current);
    const leader_changed = Boolean(leaderThen && leaderNow && leaderThen !== leaderNow);
    return {
      community: r.community, community_name: communityName(r.community), ranking: r.ranking,
      title: r.title, dimension: r.dimension ?? null, dimension_name: r.dimension ? nameOf(r.dimension) : null,
      season: 1, season_ends_at: SEASONS[0][1], recent_votes: recent.length,
      recent_fans: new Set(recent.map((v) => v.wallet)).size,
      last_vote: votes.length ? votes[votes.length - 1].at : null, votes: votes.length,
      podium: current.slice(0, 3).map((x) => ({ candidate: x.candidate, name: x.name, position: x.position, votes: x.votes })),
      mover, leader_changed, is_new: false,
      score: trendScore(recent, now, { leaderChanged: leader_changed, createdAt: SEASON_START }),
    };
  }).sort((a, b) => b.score - a.score || b.recent_votes - a.recent_votes || b.votes - a.votes);
  return { days, rankings: rankings.slice(0, limit) };
}

export function demoHome(): Home {
  const now = Math.floor(Date.now() / 1000);
  const votes = votesOf(GENERAL);
  const rows = standings(members(GENERAL), votes).map((row) => {
    const featured = RANKINGS.filter((r) => r.community === row.candidate && !r.general)
      .sort((a, b) => b.votes - a.votes)[0];
    const table = featured ? demoRanking(featured.community, featured.ranking) : [];
    const first = table.find((x) => x.position === 1 && x.votes > 0);
    return {
      ...row,
      topic: featured ? {
        community: featured.community, ranking: featured.ranking, title: featured.title,
        votes: table.reduce((sum, x) => sum + x.votes, 0),
        rankings: RANKINGS.filter((r) => r.community === row.candidate).length,
        leader: first ? { candidate: first.candidate, name: first.name, votes: first.votes } : null,
      } : null,
    };
  });
  const everything = [...RANKINGS, GENERAL].flatMap(votesOf);
  return {
    community: GENERAL.community, ranking: GENERAL.ranking, title: GENERAL.title, description: "",
    season: 1, season_starts_at: SEASONS[0][0], season_ends_at: SEASONS[0][1], rows,
    total_votes: votes.length,
    last_vote: votes.length ? votes[votes.length - 1].at : null,
    votes_last_10m: votes.filter((v) => v.at >= now - 600).length,
    site_last_vote: everything.length ? Math.max(...everything.map((v) => v.at)) : null,
  };
}

export function demoSearch(query: string): SearchResult {
  const catalog: CatalogForSearch = {
    nodes: [...NODES, ...NODOS_DE_FAMILIA],
    edges: EDGES,
    rankings: [
      ...RANKINGS.map((r) => ({
        community: r.community, community_name: communityName(r.community), ranking: r.ranking,
        title: r.title, dimension: r.dimension ?? null, dimension_name: r.dimension ? nameOf(r.dimension) : null,
        general: r.general ?? null, candidates: r.candidates, rows: demoRanking(r.community, r.ranking),
      })),
      // La familia por región de ejemplo: el que agrupa y sus hermanos.
      {
        community: FAMILIA.community, community_name: communityName(FAMILIA.community), ranking: FAMILIA.ranking,
        title: FAMILIA.title, is_group: true,
        candidates: [...new Set(HERMANOS.flatMap((h) => h.candidates))],
        rows: demoRanking(FAMILIA.community, FAMILIA.ranking),
      },
      ...HERMANOS.map((h) => ({
        community: h.community, community_name: communityName(h.community), ranking: h.ranking, title: h.title,
        region: h.region, region_name: REGION_NAMES[h.region], group: FAMILIA.ranking,
        candidates: h.candidates, rows: demoRanking(h.community, h.ranking),
      })),
    ],
  };
  return searchCatalog(catalog, query);
}

export function demoNetwork(): Network {
  const id = (slug: string) => `node:${NODES.findIndex((n) => n.slug === slug) + 1}`;
  const rid = (r: DemoRanking) => `ranking:${RANKINGS.indexOf(r) + 1}`;
  const edges = [
    ...EDGES.map(([type, from, to]) => ({ type, source: id(from), target: id(to) })),
    ...RANKINGS.flatMap((r) => r.candidates.map((c) => ({ type: "compite-en", source: id(c), target: rid(r) }))),
    ...RANKINGS.map((r) => ({ type: "se-ancla-en", source: rid(r), target: id(r.community) })),
    ...RANKINGS.filter((r) => r.dimension).map((r) => ({ type: "mide", source: rid(r), target: id(r.dimension!) })),
    ...RANKINGS.filter((r) => r.general).map((r) => ({
      type: "dimension-de", source: rid(r), target: rid(find(r.community, r.general!)!),
    })),
  ];
  return {
    nodes: NODES.map((n) => ({ id: id(n.slug), kind: n.kind, slug: n.slug, name: n.name })),
    rankings: RANKINGS.map((r) => ({ id: rid(r), community: r.community, slug: r.ranking, title: r.title, status: "consolidated" })),
    edges,
  };
}

export function demoTimeline(): TimelineVote[] {
  return RANKINGS.flatMap((r) =>
    votesOf(r).map((v) => ({
      close_time: v.at, community: r.community, ranking: r.ranking, candidate: v.candidate, wallet: v.wallet,
    })),
  ).sort((a, b) => b.close_time - a.close_time);
}

/** El histórico de ejemplo: el sitio está en su primera temporada, así que
 * todavía no hay resultados finales, igual que en el sitio de verdad. */
export function demoPastVotes(_query = ""): PastVotes {
  const abiertos = [...RANKINGS, GENERAL];
  return {
    periods: [], period: null, communities: [], results: [], total: 0, limit: 0, offset: 0, archived: [],
    running: {
      number: 1, starts_at: SEASONS[0][0], ends_at: SEASONS[0][1], rankings: abiertos.length,
      votes: abiertos.reduce((suma, r) => suma + votesOf(r).length, 0),
    },
  };
}
