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
  CategoryInfo,
  RankingRow,
  TopicSummary,
  SearchResult,
  TimelineVote,
  Trends,
  View,
} from "./types";

const KIND_NAMES: Record<string, string> = {
  galaxy: "Galaxy", category: "Category", class: "Class", dimension: "Dimension", candidate: "Candidate",
};

const NODES: { kind: string; kind_name: string; slug: string; name: string }[] = [
  ["galaxy", "wizards", "Wizards"], ["galaxy", "kaiju", "Kaiju"], ["galaxy", "drivers", "Drivers"],
  ["category", "fiction-wizards", "Wizards of fiction"], ["category", "monster-movies", "Monster movies"],
  ["category", "formula-1", "Formula 1"],
  ["class", "fantasy-literature", "Fantasy literature"], ["class", "comics", "Comics"],
  ["dimension", "power", "Power"], ["dimension", "charisma", "Charisma"],
  ["dimension", "speed", "Speed"], ["dimension", "consistency", "Consistency"],
  ["candidate", "merlin", "Merlin"], ["candidate", "gandalf", "Gandalf"],
  ["candidate", "dumbledore", "Dumbledore"], ["candidate", "rincewind", "Rincewind"],
  ["candidate", "zatanna", "Zatanna"], ["candidate", "godzilla", "Godzilla"],
  ["candidate", "ghidorah", "Ghidorah"], ["candidate", "mothra", "Mothra"],
  ["candidate", "gamera", "Gamera"], ["candidate", "senna", "Senna"],
  ["candidate", "schumacher", "Schumacher"], ["candidate", "hamilton", "Hamilton"],
  ["candidate", "fangio", "Fangio"],
].map(([kind, slug, name]) => ({ kind, slug, name, kind_name: KIND_NAMES[kind] ?? kind }));

const EDGES: [string, string, string][] = [
  ["belongs-to", "fiction-wizards", "wizards"], ["belongs-to", "monster-movies", "kaiju"],
  ["belongs-to", "formula-1", "drivers"],
  ["belongs-to", "fantasy-literature", "fiction-wizards"], ["belongs-to", "comics", "fiction-wizards"],
  ["belongs-to", "merlin", "fiction-wizards"], ["belongs-to", "gandalf", "fantasy-literature"],
  ["belongs-to", "dumbledore", "fantasy-literature"], ["belongs-to", "rincewind", "fantasy-literature"],
  ["belongs-to", "zatanna", "comics"], ["connected-to", "merlin", "gandalf"],
  ["belongs-to", "godzilla", "monster-movies"], ["belongs-to", "ghidorah", "monster-movies"],
  ["belongs-to", "mothra", "monster-movies"], ["belongs-to", "gamera", "monster-movies"],
  ["belongs-to", "senna", "formula-1"], ["belongs-to", "schumacher", "formula-1"],
  ["belongs-to", "hamilton", "formula-1"], ["belongs-to", "fangio", "formula-1"],
];

/** La categoría de la que cuelgan los temas de cada galaxia. */
const CATEGORIA: Record<string, string> = {
  wizards: "fiction-wizards", kaiju: "monster-movies", drivers: "formula-1",
};

type DemoTopic = {
  galaxy: string;
  topic: string;
  title: string;
  dimension?: string;
  main?: string;
  candidates: string[];
  votes: number; // cuántos votos inventar
};

const RANKINGS: DemoTopic[] = [
  { galaxy: "wizards", topic: "most-powerful", title: "Which wizard is the most powerful?",
    candidates: ["merlin", "gandalf", "dumbledore", "rincewind", "zatanna"], votes: 48 },
  { galaxy: "wizards", topic: "most-charismatic", title: "Which wizard has the most charisma?",
    dimension: "charisma", main: "most-powerful",
    candidates: ["merlin", "gandalf", "dumbledore", "rincewind", "zatanna"], votes: 22 },
  { galaxy: "kaiju", topic: "most-fearsome", title: "Which kaiju is the most fearsome?",
    candidates: ["godzilla", "ghidorah", "mothra", "gamera"], votes: 36 },
  { galaxy: "drivers", topic: "greatest-of-all-time", title: "Who is the greatest driver of all time?",
    candidates: ["senna", "schumacher", "hamilton", "fangio"], votes: 41 },
  { galaxy: "drivers", topic: "fastest", title: "Who is the fastest driver?",
    dimension: "speed", main: "greatest-of-all-time",
    candidates: ["senna", "schumacher", "hamilton", "fangio"], votes: 18 },
  { galaxy: "drivers", topic: "most-consistent", title: "Who is the most consistent driver?",
    dimension: "consistency", main: "greatest-of-all-time",
    candidates: ["senna", "schumacher", "hamilton", "fangio"], votes: 15 },
];

// El Gran Ranking de la portada: los fans votan qué categoría les importa más.
// No sale en las listas.
const GENERAL: DemoTopic = {
  galaxy: "voteranking", topic: "grand-ranking", title: "Which category matters most to you?",
  candidates: ["fiction-wizards", "monster-movies", "formula-1"], votes: 34,
};

// Una familia por región de ejemplo (docs/REGIONES.md): un tema hermano por
// cada idioma del sitio y uno que los agrupa, que suma sus votos. Solo se
// llega a ella por su dirección o por la búsqueda: no sale en la portada, en
// las tendencias ni en la red, para que nada de eso cambie.
const REGION_NAMES: Record<string, string> = {
  "region-en": "English", "region-es": "Español", "region-ja": "日本語",
  "region-ko": "한국어", "region-pt": "Português", "region-de": "Deutsch",
};
const FAMILIA = { galaxy: "desserts", topic: "best-dessert", title: "What is the best dessert?" };
type DemoHermano = DemoTopic & { region: string };
const HERMANOS: DemoHermano[] = ([
  ["en", ["apple-pie", "brownie", "cheesecake"], 21],
  ["es", ["flan", "churros", "tres-leches-cake", "cheesecake"], 27],
  ["ja", ["mochi", "dorayaki", "cheesecake"], 24],
  ["ko", ["bingsu", "hotteok", "mochi"], 16],
  ["pt", ["brigadeiro", "pastel-de-nata", "flan"], 19],
  ["de", ["strudel", "black-forest-cake", "cheesecake"], 14],
] as [string, string[], number][]).map(([idioma, candidates, votes]) => ({
  galaxy: FAMILIA.galaxy, topic: `${FAMILIA.topic}-${idioma}`,
  title: `${FAMILIA.title} (${REGION_NAMES[`region-${idioma}`]})`,
  region: `region-${idioma}`, candidates, votes,
}));
const esElQueAgrupa = (galaxy: string, topic: string) =>
  galaxy === FAMILIA.galaxy && topic === FAMILIA.topic;
const NODOS_DE_FAMILIA = [
  ["apple-pie", "Apple pie"], ["brownie", "Brownie"], ["cheesecake", "Cheesecake"],
  ["flan", "Flan"], ["churros", "Churros"], ["tres-leches-cake", "Tres leches cake"], ["mochi", "Mochi"],
  ["dorayaki", "Dorayaki"], ["bingsu", "Bingsu"], ["hotteok", "Hotteok"], ["brigadeiro", "Brigadeiro"],
  ["pastel-de-nata", "Pastel de nata"], ["strudel", "Apple strudel"], ["black-forest-cake", "Black Forest cake"],
].map(([slug, name]) => ({ kind: "candidate", kind_name: KIND_NAMES.candidato, slug, name }));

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
const galaxyName = (slug: string) => nameOf(slug);

function seeded(text: string) {
  let seed = 0;
  for (const ch of text) seed = (seed * 31 + ch.charCodeAt(0)) % 233280;
  return () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
}

/** Votos inventados: la preferencia de los fans cambia con el tiempo, para
 * que la gráfica de posiciones tenga subidas y bajadas. */
function votesOf(r: DemoTopic): DemoVote[] {
  const rand = seeded(`${r.galaxy}/${r.topic}`);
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

const members = (r: DemoTopic) => r.candidates.map((slug) => ({ slug, name: nameOf(slug) }));
const find = (galaxy: string, topic: string) =>
  [...RANKINGS, GENERAL, ...HERMANOS].find((r) => r.galaxy === galaxy && r.topic === topic);

export function demoRanking(galaxy: string, topic: string, _view: View = "today"): RankingRow[] {
  // En el ejemplo solo hay una temporada que ya empezó: hoy e histórico coinciden.
  // El que agrupa no tiene votos propios: suma, voto por voto, los de sus hermanos.
  if (esElQueAgrupa(galaxy, topic)) {
    return sumarHermanos(HERMANOS.map((h) => ({
      region: h.region, topic: h.topic, rows: standings(members(h), votesOf(h)),
    })));
  }
  const r = find(galaxy, topic);
  return r ? standings(members(r), votesOf(r)) : [];
}

const fichaDeHermano = (h: DemoHermano) => ({
  topic: h.topic, title: h.title, region: h.region, region_name: REGION_NAMES[h.region],
});

export function demoTopics(): TopicSummary[] {
  return RANKINGS.map((r) => ({
    galaxy: r.galaxy, galaxy_name: galaxyName(r.galaxy), topic: r.topic,
    title: r.title, status: "consolidated", dimension: r.dimension ?? null,
    dimension_name: r.dimension ? nameOf(r.dimension) : null, main: r.main ?? null,
    season: 1, votes: votesOf(r).length, alltime_votes: votesOf(r).length,
  })).sort((a, b) => b.votes - a.votes);
}

export function demoInfo(galaxy: string, topic: string): CategoryInfo | null {
  if (esElQueAgrupa(galaxy, topic)) {
    return {
      galaxy, galaxy_name: galaxyName(galaxy), topic, title: FAMILIA.title, description: "",
      status: "consolidated", category: galaxy, dimension: null, dimension_name: null, main: null,
      dimensions: [], region: null, region_name: null, is_group: true,
      regions: HERMANOS.map(fichaDeHermano),
      move_cooldown_seconds: COOLDOWN, cost_unit: 1000, max_paid_votes: 10,
      seasons: [], // el que agrupa no tiene temporadas: suma las de sus hermanos
    };
  }
  const r = find(galaxy, topic);
  if (!r) return null;
  const hermano = HERMANOS.find((h) => h === r);
  const main = r.main ?? r.topic;
  const family = RANKINGS.filter(
    (x) => x.galaxy === galaxy && (x.topic === main || x.main === main) && x !== r,
  );
  return {
    galaxy, galaxy_name: galaxyName(galaxy), topic, title: r.title, description: "",
    status: "consolidated", category: CATEGORIA[galaxy] ?? galaxy, dimension: r.dimension ?? null,
    dimension_name: r.dimension ? nameOf(r.dimension) : null, main: r.main ?? null,
    dimensions: family.filter((x) => x.dimension).map((x) => ({
      topic: x.topic, title: x.title, dimension: x.dimension!, dimension_name: nameOf(x.dimension!),
    })).sort((a, b) => a.topic.localeCompare(b.topic)),
    ...(hermano ? {
      region: hermano.region, region_name: REGION_NAMES[hermano.region], main: FAMILIA.topic, is_group: false,
      regions: HERMANOS.filter((h) => h !== hermano).map(fichaDeHermano),
    } : {}),
    move_cooldown_seconds: COOLDOWN, cost_unit: 1000, max_paid_votes: 10,
    seasons: SEASONS.map(([starts_at, ends_at], i) => ({
      number: i + 1, starts_at, ends_at, snapshot_hash: null, total_votes: null,
    })),
  };
}

export function demoHistory(galaxy: string, topic: string): History {
  const r = find(galaxy, topic);
  if (!r) return { season: null, changes: [] };
  return {
    season: 1, starts_at: SEASONS[0][0], ends_at: SEASONS[0][1],
    changes: replayHistory(members(r), votesOf(r), SEASON_START),
  };
}

export function demoRadar(galaxy: string, topic: string, view: View = "today"): Radar | null {
  const info = demoInfo(galaxy, topic);
  if (!info) return null;
  const mainSlug = (info.dimension && info.main) || topic;
  const mainInfo = demoInfo(galaxy, mainSlug)!;
  const family = [{ topic: mainSlug, title: mainInfo.title, dimension: null as string | null, label: "Main" },
    ...mainInfo.dimensions.map((d) => ({
      topic: d.topic, title: d.title, dimension: d.dimension, label: d.dimension_name ?? d.topic,
    }))];
  const tables = family.map((f) => demoRanking(galaxy, f.topic, view));
  return {
    view,
    axes: family.map((f, i) => ({ ...f, total: tables[i].reduce((s, row) => s + row.votes, 0) })),
    candidates: demoRanking(galaxy, topic, view).map((row) => ({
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
  const topics = RANKINGS.map((r) => {
    const votes = votesOf(r);
    const recent = votes.filter((v) => v.at >= since);
    const current = standings(members(r), votes);
    const then = standings(members(r), votes.filter((v) => v.at < since));
    let mover: Trends["topics"][number]["mover"] = null;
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
      galaxy: r.galaxy, galaxy_name: galaxyName(r.galaxy), topic: r.topic,
      title: r.title, dimension: r.dimension ?? null, dimension_name: r.dimension ? nameOf(r.dimension) : null,
      season: 1, season_ends_at: SEASONS[0][1], recent_votes: recent.length,
      recent_fans: new Set(recent.map((v) => v.wallet)).size,
      last_vote: votes.length ? votes[votes.length - 1].at : null, votes: votes.length,
      podium: current.slice(0, 3).map((x) => ({ candidate: x.candidate, name: x.name, position: x.position, votes: x.votes })),
      mover, leader_changed, is_new: false,
      score: trendScore(recent, now, { leaderChanged: leader_changed, createdAt: SEASON_START }),
    };
  }).sort((a, b) => b.score - a.score || b.recent_votes - a.recent_votes || b.votes - a.votes);
  return { days, topics: topics.slice(0, limit) };
}

export function demoHome(): Home {
  const now = Math.floor(Date.now() / 1000);
  const votes = votesOf(GENERAL);
  const rows = standings(members(GENERAL), votes).map((row) => {
    const featured = RANKINGS.filter((r) => CATEGORIA[r.galaxy] === row.candidate && !r.main)
      .sort((a, b) => b.votes - a.votes)[0];
    const table = featured ? demoRanking(featured.galaxy, featured.topic) : [];
    const first = table.find((x) => x.position === 1 && x.votes > 0);
    return {
      ...row,
      category: featured ? {
        galaxy: featured.galaxy, topic: featured.topic, title: featured.title,
        votes: table.reduce((sum, x) => sum + x.votes, 0),
        topics: RANKINGS.filter((r) => CATEGORIA[r.galaxy] === row.candidate).length,
        leader: first ? { candidate: first.candidate, name: first.name, votes: first.votes } : null,
      } : null,
    };
  });
  const everything = [...RANKINGS, GENERAL].flatMap(votesOf);
  return {
    galaxy: GENERAL.galaxy, topic: GENERAL.topic, title: GENERAL.title, description: "",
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
    topics: [
      ...RANKINGS.map((r) => ({
        galaxy: r.galaxy, galaxy_name: galaxyName(r.galaxy), topic: r.topic,
        title: r.title, dimension: r.dimension ?? null, dimension_name: r.dimension ? nameOf(r.dimension) : null,
        main: r.main ?? null, candidates: r.candidates, rows: demoRanking(r.galaxy, r.topic),
      })),
      // La familia por región de ejemplo: el que agrupa y sus hermanos.
      {
        galaxy: FAMILIA.galaxy, galaxy_name: galaxyName(FAMILIA.galaxy), topic: FAMILIA.topic,
        title: FAMILIA.title, is_group: true,
        candidates: [...new Set(HERMANOS.flatMap((h) => h.candidates))],
        rows: demoRanking(FAMILIA.galaxy, FAMILIA.topic),
      },
      ...HERMANOS.map((h) => ({
        galaxy: h.galaxy, galaxy_name: galaxyName(h.galaxy), topic: h.topic, title: h.title,
        region: h.region, region_name: REGION_NAMES[h.region], main: FAMILIA.topic,
        candidates: h.candidates, rows: demoRanking(h.galaxy, h.topic),
      })),
    ],
  };
  return searchCatalog(catalog, query);
}

export function demoNetwork(): Network {
  const id = (slug: string) => `node:${NODES.findIndex((n) => n.slug === slug) + 1}`;
  const rid = (r: DemoTopic) => `topic:${RANKINGS.indexOf(r) + 1}`;
  const edges = [
    ...EDGES.map(([type, from, to]) => ({ type, source: id(from), target: id(to) })),
    ...RANKINGS.flatMap((r) => r.candidates.map((c) => ({ type: "competes-in", source: id(c), target: rid(r) }))),
    ...RANKINGS.map((r) => ({ type: "topic-of", source: rid(r), target: id(CATEGORIA[r.galaxy]) })),
    ...RANKINGS.filter((r) => r.dimension).map((r) => ({ type: "measures", source: rid(r), target: id(r.dimension!) })),
    ...RANKINGS.filter((r) => r.main).map((r) => ({
      type: "dimension-of", source: rid(r), target: rid(find(r.galaxy, r.main!)!),
    })),
  ];
  return {
    nodes: NODES.map((n) => ({ id: id(n.slug), kind: n.kind, slug: n.slug, name: n.name })),
    topics: RANKINGS.map((r) => ({ id: rid(r), galaxy: r.galaxy, slug: r.topic, title: r.title, status: "consolidated" })),
    edges,
  };
}

export function demoTimeline(): TimelineVote[] {
  return RANKINGS.flatMap((r) =>
    votesOf(r).map((v) => ({
      close_time: v.at, galaxy: r.galaxy, topic: r.topic, candidate: v.candidate, wallet: v.wallet,
    })),
  ).sort((a, b) => b.close_time - a.close_time);
}

/** El histórico de ejemplo: el sitio está en su primera temporada, así que
 * todavía no hay resultados finales, igual que en el sitio de verdad. */
export function demoPastVotes(_query = ""): PastVotes {
  const abiertos = [...RANKINGS, GENERAL];
  return {
    periods: [], period: null, galaxies: [], results: [], total: 0, limit: 0, offset: 0, archived: [],
    running: {
      number: 1, starts_at: SEASONS[0][0], ends_at: SEASONS[0][1], topics: abiertos.length,
      votes: abiertos.reduce((suma, r) => suma + votesOf(r).length, 0),
    },
  };
}
