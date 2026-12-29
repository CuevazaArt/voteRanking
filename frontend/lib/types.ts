// Formas de los datos que da la API del lector (indexer/voteranking_indexer/api.py).
import type { MarcasDeTraduccion } from "./traduccion";

export type View = "today" | "alltime";

export type TopicSummary = {
  /** Qué textos llegan traducidos y cómo (lib/traduccion.ts). */
  i18n?: MarcasDeTraduccion;
  /** Los textos que quedaron sin traducir y en qué idioma están. */
  lang_of?: Partial<Record<string, string>>;
  galaxy: string;
  galaxy_name?: string;
  topic: string;
  title?: string;
  status?: string;
  dimension?: string | null;
  dimension_name?: string | null;
  main?: string | null; // el tema principal de su familia, si es una dimensión o de una región
  region?: string | null; // si es de una región (lib/regiones.ts)
  is_group?: boolean; // agrupa a sus hermanos por región: sus votos son la suma de ellos
  season?: number | null;
  votes: number; // votos vigentes de la temporada que corre
  alltime_votes?: number;
};

/** Todos los candidatos de los temas principales con sus votos de hoy (`/everyone`, docs/CINTA_DE_TODOS.md). */
export type TodosLosCandidatos = {
  topics: {
    galaxy: string; galaxy_name?: string; topic: string; title?: string;
    candidates: { candidate: string; name?: string; votes: number }[];
  }[];
};

export type RankingRow = {
  position: number;
  candidate: string;
  name?: string;
  votes: number; // los que dan el orden: gratis, uno por fan
  free_votes?: number; // lo mismo que votes
  paid_votes?: number; // Empujones: aparte, no cambian el lugar
  fans: number;
  seasons?: number;
  first_vote: number | null; // null: todavía sin votos
  rank?: number; // lugar que se muestra: con los mismos votos, el mismo (1, 1, 3)
  tied?: boolean; // comparte lugar con otro
  leaves_at?: number | null; // si se despide: cuándo sale (segundos Unix)
  // Solo en el tema que agrupa a sus hermanos por región: de dónde vienen los votos.
  regions?: RegionVotes[];
};

/** Los votos que una región le da a un candidato en el tema que agrupa. */
export type RegionVotes = { region: string; topic: string; votes: number };

export type SeasonInfo = {
  number: number;
  starts_at: string;
  ends_at: string | null;
  snapshot_hash: string | null;
  total_votes: number | null;
};

export type Sibling = {
  topic: string;
  title: string;
  dimension: string | null;
  dimension_name?: string | null;
};

/** Un hermano por región (migración 0011 del lector). */
export type RegionalSibling = {
  topic: string;
  title: string;
  region: string | null;
  region_name?: string | null;
};

export type TopicInfo = {
  i18n?: MarcasDeTraduccion;
  lang_of?: Partial<Record<string, string>>;
  galaxy: string;
  galaxy_name?: string;
  topic: string;
  title: string;
  description?: string;
  status: string;
  category?: string;
  dimension: string | null;
  dimension_name?: string | null;
  main: string | null; // el tema principal de su familia; null si es él, o si no tiene
  dimensions: Sibling[];
  // Temas hermanos por región (lib/regiones.ts). Opcionales: un lector
  // anterior a la migración 0011 no los manda.
  region?: string | null;
  region_name?: string | null;
  is_group?: boolean; // este tema agrupa: no recibe votos, suma los de sus hermanos
  regions?: RegionalSibling[];
  move_cooldown_seconds: number;
  cost_unit: number;
  max_paid_votes?: number; // tope de votos pagados por wallet y temporada
  price_scale?: number | null; // escala del freno por candidato (cost.py); null: sin freno
  seasons: SeasonInfo[];
  /** A cuántos modelos de IA se les preguntó su favorito, si ya hay algo que enseñar (docs/PANEL_DE_IA.md). */
  ai_panel?: number;
};

export type PositionChange = {
  at: number;
  candidate: string;
  position: number;
  votes: number;
};

export type History = {
  season: number | null;
  starts_at?: string;
  ends_at?: string | null;
  changes: PositionChange[];
};

export type RadarAxis = {
  topic: string;
  title: string;
  dimension: string | null;
  label: string;
  total: number;
};

export type Radar = {
  view: View;
  axes: RadarAxis[];
  candidates: { candidate: string; name?: string; values: number[]; positions: (number | null)[] }[];
};

export type PodiumEntry = { candidate: string; name?: string; position: number; rank?: number; votes: number };

export type Trend = {
  galaxy: string;
  galaxy_name?: string;
  topic: string;
  title: string;
  dimension?: string | null;
  dimension_name?: string | null;
  season: number | null;
  season_ends_at?: string | null;
  recent_votes: number;
  recent_fans: number;
  last_vote: number | null;
  votes: number;
  podium: PodiumEntry[];
  mover: { candidate: string; name?: string; from: number; to: number; gain: number } | null;
  score?: number; // puntaje de tendencia (docs/PORTADA.md)
  leader_changed?: boolean; // cambió el primer lugar en las últimas 24 horas
  is_new?: boolean; // tema de menos de 7 días
};

export type Trends = { days: number; since?: string; topics: Trend[] };

export type SearchPlace = {
  galaxy: string;
  topic: string;
  title: string;
  position: number | null;
  rank?: number | null; // lugar que se muestra: con los mismos votos, el mismo
  votes: number | null;
};

export type SearchTopic = {
  galaxy: string;
  galaxy_name?: string;
  topic: string;
  title: string;
  status?: string;
  dimension?: string | null;
  dimension_name?: string | null;
  region?: string | null; // si es de una región (lib/regiones.ts)
  region_name?: string | null;
  is_group?: boolean; // agrupa a sus hermanos por región
};

export type SearchResult = {
  query: string;
  topics: SearchTopic[];
  candidates: { kind: string; kind_name?: string; slug: string; name: string; topics: SearchPlace[] }[];
  nodes: { kind: string; kind_name?: string; slug: string; name: string; topics: number }[];
};

export type NetworkNode = { id: string; kind: string; slug: string; name: string };
export type NetworkTopic = { id: string; galaxy: string; slug: string; title: string; status: string };
export type NetworkEdge = { type: string; source: string; target: string };
export type Network = { nodes: NetworkNode[]; topics: NetworkTopic[]; edges: NetworkEdge[] };

export type Paradigm = {
  provisional: boolean;
  season_months: number;
  first_season_starts_at: string;
  move_cooldown_seconds: number;
  new_member_round: { when: string; proposal_days: number; curation_days?: number };
  cost_formula: string;
  max_paid_votes?: number;
  candidate_price_scale?: number | null; // freno por candidato para las temporadas que se abran
  trend?: { half_life_hours: number; fan_weight: number; leader_bonus: number; new_boost: number; new_days: number };
};

export type Config = {
  project_account: string;
  cost_unit_drops: number;
  move_cooldown_seconds?: number;
  chains: string[];
  paradigm?: Paradigm;
};

export type TimelineVote = {
  close_time: number;
  chain?: string;
  galaxy: string;
  topic: string;
  candidate: string;
  /** null: su dueño oculta sus votos (docs/VOTO_OCULTO.md). */
  wallet?: string | null;
  kind?: "free" | "paid";
  moved?: boolean; // llegó por un cambio del voto gratis
  in_force?: boolean; // false: voto gratis que después se movió a otro candidato
};

// ---- Portada: el Gran Ranking ----

/** El tema de un tema que la portada muestra junto a él: el más votado. */
export type CategoryInfo = {
  galaxy: string;
  topic: string;
  title: string;
  votes: number;
  topics: number; // cuántos temas tiene el tema
  leader: { candidate: string; name?: string; votes: number } | null;
};

export type HomeRow = RankingRow & { category?: CategoryInfo | null };

export type Home = {
  galaxy: string;
  topic: string | null; // null: el catálogo aún no tiene Gran Ranking
  title?: string;
  description?: string;
  season?: number | null;
  season_starts_at?: string | null;
  season_ends_at?: string | null;
  rows: HomeRow[];
  total_votes?: number;
  last_vote?: number | null; // último voto en el Gran Ranking (segundos Unix)
  votes_last_10m?: number;
  site_last_vote?: number | null; // último voto en cualquier ranking
  farewell_hours?: number; // cuánto dura la cuenta atrás de despedida
  departed?: Departed[]; // temas que salieron hace poco, para su despedida
};

export type Departed = {
  candidate: string;
  name?: string;
  left_at: number; // segundos Unix
  last_position: number | null; // cómo iba justo antes de salir
  votes: number;
};

export type Loaded<T> = { data: T; demo: boolean };

// ---- El histórico: las votaciones que ya terminaron (docs/HISTORICO.md) ----

/** El resultado final de un tema en una temporada, tal como se guardó al cerrar. */
export type PastResult = {
  i18n?: MarcasDeTraduccion;
  lang_of?: Partial<Record<string, string>>;
  galaxy: string;
  galaxy_name?: string;
  topic: string;
  title: string;
  status: string;
  region?: string | null;
  region_name?: string | null;
  season: number;
  starts_at: string;
  ends_at: string;
  hash: string;
  total_votes: number;
  fans: number;
  /** Guardado aparte porque la red de pruebas se reinició: sus votos ya no están en la cadena. */
  saved?: boolean;
  rows: PastRow[];
};

export type PastRow = {
  position: number;
  candidate: string;
  name?: string;
  votes: number;
  free_votes: number;
  paid_votes: number;
  fans: number;
  rank?: number;
  tied?: boolean;
};

export type ArchivedTopic = {
  lang_of?: Partial<Record<string, string>>;
  galaxy: string;
  galaxy_name?: string;
  topic: string;
  title: string;
  archived_at: string;
  region?: string | null;
  region_name?: string | null;
  votes: number; // de todas sus temporadas
  leader: { candidate: string; name?: string; votes: number } | null;
};

export type PastVotes = {
  /** Las temporadas con resultados, la más nueva primero. `period` es el día en que empezó. */
  periods: { period: string; number: number; starts_at: string; ends_at: string; topics: number; votes: number }[];
  /** La que se está viendo; null si no hay ninguna o si se ve un solo tema. */
  period: string | null;
  /** `topics` y `votes` van sin el Gran Ranking, como en la portada; sus votos llegan aparte en `grand_votes`
   * (null si esa temporada no lo incluye; ausente con un lector anterior, que todavía lo contaba dentro). */
  running: { number: number; starts_at: string; ends_at: string; topics: number; votes: number; grand_votes?: number | null } | null;
  galaxies: { galaxy: string; galaxy_name?: string; topics: number }[];
  results: PastResult[];
  total: number;
  limit: number;
  offset: number;
  archived: ArchivedTopic[];
};
