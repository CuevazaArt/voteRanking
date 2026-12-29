// Lógica pura del explorador: sin React, sin red, sin dependencias.
// Se prueba con `npm test` (node --test). Importa tipos, que Node borra al
// correr las pruebas, y tres piezas también puras: fechas.ts, nombres.ts y places.ts.
import type {
  History,
  PositionChange,
  Radar,
  RankingRow,
  SearchResult,
  View,
} from "./types";
import { escribirDiaYHora, zonaValida, type TextosDeFecha } from "./fechas.ts";
import { loDeDentro } from "./nombres.ts";
import { withPlaces } from "./places.ts";

// ---- Texto ----

/** Sin mayúsculas, acentos ni guiones, igual que `fold` del lector. */
export function fold(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[-_]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .join(" ");
}

/** "most-powerful" -> "Mas poderoso". Solo para slugs sin nombre visible. */
export const pretty = (slug: string) =>
  slug.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());

export const displayName = (item: { candidate?: string; slug?: string; name?: string | null }) =>
  item.name || pretty(item.candidate ?? item.slug ?? "");

/**
 * Cómo se llaman, en el idioma de la página, los temas y los candidatos de unos votos, por
 * nombre corto. Solo los que salen en esos votos: al navegador no viaja el catálogo entero.
 * Lo que la página no sabe se queda fuera, y quien pinta usa `pretty` de respaldo.
 */
export function nombresDeLosVotos(
  votos: { topic: string; candidate: string }[],
  temas: { topic: string | null; title?: string | null }[],
  candidatos: { candidate: string; name?: string | null }[],
): { titulos: Record<string, string>; nombres: Record<string, string> } {
  const salen = { temas: new Set(votos.map((v) => v.topic)), candidatos: new Set(votos.map((v) => v.candidate)) };
  const titulos: Record<string, string> = {};
  for (const r of temas) if (r.topic && r.title && salen.temas.has(r.topic) && !(r.topic in titulos)) titulos[r.topic] = r.title;
  const nombres: Record<string, string> = {};
  for (const c of candidatos) if (c.name && salen.candidatos.has(c.candidate) && !(c.candidate in nombres)) nombres[c.candidate] = c.name;
  return { titulos, nombres };
}

// ---- Textos ----
// Las frases las pone el diccionario del idioma de la página (lib/i18n). Aquí
// solo se describe la parte que cada función necesita, para no importar nada.

type TimeTexts = {
  dias: (n: number) => string;
  horas: (n: number) => string;
  minutos: (n: number) => string;
};

type DateTexts = {
  localidad: string;
  tiempo: { rango: (inicio: string, fin: string) => string; sinFin: (inicio: string) => string };
};

export type SummaryTexts = {
  vacio: string;
  sinVotos: (historico: boolean, miembros: number) => string;
  puesto: (puesto: number, nombre: string, votos: number) => string;
  conVotos: (historico: boolean, total: number, puestos: string[]) => string;
};

// ---- Parámetros de la dirección ----

/** `?view=alltime` es el histórico (antes, `?vista=historico`); cualquier otra cosa, el de hoy. */
export function parseView(value: string | string[] | undefined): View {
  const v = Array.isArray(value) ? value[0] : value;
  return v === "alltime" || v === "historico" ? "alltime" : "today";
}

export function parseSeason(value: string | string[] | undefined): number | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  if (!v || !/^\d{1,4}$/.test(v)) return undefined;
  const n = Number(v);
  return n >= 1 ? n : undefined;
}

export function parseQuery(value: string | string[] | undefined): string {
  const v = Array.isArray(value) ? value[0] : value;
  return (v ?? "").trim().slice(0, 100);
}

// ---- Fechas y duraciones ----

const DAY = 86400;

/** Las fronteras de temporada son a medianoche UTC; se muestran en UTC. */
export function formatDay(iso: string | number, localidad: string): string {
  const date = typeof iso === "number" ? new Date(iso * 1000) : new Date(iso);
  return date.toLocaleDateString(localidad, {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });
}

/** "1 dic 2026 al 28 feb 2027". El fin de una temporada no se incluye. */
export function seasonRange(startsAt: string, endsAt: string | null | undefined, t: DateTexts): string {
  const start = formatDay(startsAt, t.localidad);
  if (!endsAt) return t.tiempo.sinFin(start);
  return t.tiempo.rango(start, lastDay(endsAt, t.localidad));
}

/** El último día de una temporada que termina en `endsAt` (que no se incluye). */
export function lastDay(endsAt: string, localidad: string): string {
  return formatDay(new Date(new Date(endsAt).getTime() - 1000).toISOString(), localidad);
}

/**
 * Una temporada como la dice el sitio: en UTC, con su etiqueta, y al lado
 * en la hora de quien visita si su zona no va igual que UTC (las fronteras
 * son a medianoche UTC, así que allí suele caer en otro día). En la hora
 * local se dan los dos momentos exactos, con hora: el fin es el instante en
 * que la temporada ya terminó. `zona` es null en el servidor.
 */
export function rangoOficial(
  startsAt: string, endsAt: string | null | undefined, t: DateTexts & TextosDeFecha, zona: string | null = null,
): string {
  const oficial = seasonRange(startsAt, endsAt, t);
  if (!zonaValida(zona)) return t.tiempo.utc(oficial, null);
  const enZona = (iso: string) => escribirDiaYHora(iso, t.localidad, zona, "corto");
  const enUTC = (iso: string) => escribirDiaYHora(iso, t.localidad, "UTC", "corto");
  const igual = enZona(startsAt) === enUTC(startsAt) && (!endsAt || enZona(endsAt) === enUTC(endsAt));
  if (igual) return t.tiempo.utc(oficial, null);
  const local = endsAt ? t.tiempo.rango(enZona(startsAt), enZona(endsAt)) : t.tiempo.sinFin(enZona(startsAt));
  return t.tiempo.utc(oficial, local);
}

export function duration(seconds: number, t: TimeTexts): string {
  if (seconds % DAY === 0) return t.dias(seconds / DAY);
  if (seconds % 3600 === 0) return t.horas(seconds / 3600);
  return t.minutos(Math.round(seconds / 60));
}

// ---- Posiciones ----

export type Member = { slug: string; name?: string };
export type DemoVote = { candidate: string; wallet: string; at: number; weight?: number };

/**
 * Ordena a los miembros como el lector: más votos primero; empate, quien
 * entró antes (su lugar en `members`); luego quien recibió antes su primer voto.
 */
export function standings(members: Member[], votes: DemoVote[]): RankingRow[] {
  const rows = members.map((m, order) => {
    const mine = votes.filter((v) => v.candidate === m.slug);
    const first = mine.length ? Math.min(...mine.map((v) => v.at)) : null;
    return {
      order,
      row: {
        position: 0,
        candidate: m.slug,
        name: m.name,
        votes: mine.reduce((sum, v) => sum + (v.weight ?? 1), 0),
        fans: new Set(mine.map((v) => v.wallet)).size,
        first_vote: first,
      } as RankingRow,
    };
  });
  rows.sort(
    (a, b) =>
      b.row.votes - a.row.votes ||
      a.order - b.order ||
      (a.row.first_vote ?? Infinity) - (b.row.first_vote ?? Infinity),
  );
  return rows.map(({ row }, i) => ({ ...row, position: i + 1 }));
}

/** La historia de posiciones: una fila cada vez que un miembro cambia. */
export function replayHistory(members: Member[], votes: DemoVote[], startsAt: number): PositionChange[] {
  const ordered = [...votes].sort((a, b) => a.at - b.at);
  const changes: PositionChange[] = [];
  let last = new Map<string, { position: number; votes: number }>();
  const record = (at: number, counted: DemoVote[]) => {
    const next = new Map<string, { position: number; votes: number }>();
    for (const row of standings(members, counted)) {
      next.set(row.candidate, { position: row.position, votes: row.votes });
      const before = last.get(row.candidate);
      if (!before || before.position !== row.position || before.votes !== row.votes) {
        changes.push({ at, candidate: row.candidate, position: row.position, votes: row.votes });
      }
    }
    last = next;
  };
  record(startsAt, []);
  ordered.forEach((v, i) => record(v.at, ordered.slice(0, i + 1)));
  return changes;
}

/**
 * Series para la gráfica de posiciones: por candidato, sus puntos
 * [segundos, posición], extendidos hasta `until` con su último lugar.
 */
export function positionSeries(history: History, until: number): Map<string, [number, number][]> {
  const series = new Map<string, [number, number][]>();
  for (const change of history.changes) {
    const points = series.get(change.candidate) ?? [];
    points.push([change.at, change.position]);
    series.set(change.candidate, points);
  }
  for (const points of series.values()) {
    const last = points[points.length - 1];
    if (last[0] < until) points.push([until, last[1]]);
  }
  return series;
}

/**
 * El radar con el eje del tema principal nombrado en el idioma de la página.
 * El lector llama "General" a ese eje (el que no tiene dimensión); los nombres
 * de las dimensiones son contenido de la base y se dejan como vienen.
 */
export function radarEnIdioma(radar: Radar, principal: string): Radar {
  return { ...radar, axes: radar.axes.map((eje) => (eje.dimension === null ? { ...eje, label: principal } : eje)) };
}

/** Cuánto subió (positivo) o bajó cada candidato en la historia dada. */
export function movement(history: History): Map<string, number> {
  const first = new Map<string, number>();
  const last = new Map<string, number>();
  for (const c of history.changes) {
    if (!first.has(c.candidate)) first.set(c.candidate, c.position);
    last.set(c.candidate, c.position);
  }
  const out = new Map<string, number>();
  for (const [candidate, start] of first) out.set(candidate, start - (last.get(candidate) ?? start));
  return out;
}

/** Qué parte de los votos tiene cada fila (0 a 100, un decimal). */
export function shares(rows: { votes: number }[]): number[] {
  const total = rows.reduce((sum, r) => sum + r.votes, 0);
  return rows.map((r) => (total ? Math.round((1000 * r.votes) / total) / 10 : 0));
}

// ---- Búsqueda sin la API (datos de ejemplo) ----

export type CatalogForSearch = {
  nodes: { kind: string; kind_name?: string; slug: string; name: string }[];
  topics: {
    galaxy: string;
    galaxy_name?: string;
    topic: string;
    title: string;
    dimension?: string | null;
    dimension_name?: string | null;
    main?: string | null;
    // Temas hermanos por región (docs/REGIONES.md).
    region?: string | null;
    region_name?: string | null;
    is_group?: boolean;
    candidates: string[];
    rows: RankingRow[];
  }[];
  /** Las relaciones de la red: [clase, de, a], por slug. */
  edges?: readonly (readonly [string, string, string])[];
};

/** Lo mismo que /search del lector, sobre un catálogo en memoria. */
export function searchCatalog(catalog: CatalogForSearch, query: string, limit = 20): SearchResult {
  const q = fold(query);
  const empty: SearchResult = { query, topics: [], candidates: [], nodes: [] };
  if (!q) return empty;
  const has = (...texts: (string | null | undefined)[]) => texts.some((t) => t && fold(t).includes(q));
  const starts = (...texts: (string | null | undefined)[]) => texts.some((t) => t && fold(t).startsWith(q));
  const byPrefix = <T,>(items: T[], key: (item: T) => (string | null | undefined)[]) =>
    items
      .map((item, i) => ({ item, i, prefix: starts(...key(item)) }))
      .sort((a, b) => Number(b.prefix) - Number(a.prefix) || a.i - b.i)
      .map(({ item }) => item);

  const topics = byPrefix(
    catalog.topics.filter((r) =>
      has(r.title, r.topic, r.galaxy, r.galaxy_name, r.dimension_name, r.region_name),
    ).sort((a, b) => Number(Boolean(a.dimension)) - Number(Boolean(b.dimension))),
    (r) => [r.title, r.topic],
  ).slice(0, limit);

  const nodes = byPrefix(
    catalog.nodes.filter((n) => has(n.name, n.slug)).sort(
      (a, b) => Number(b.kind === "candidate") - Number(a.kind === "candidate") || a.name.localeCompare(b.name, "es"),
    ),
    (n) => [n.name, n.slug],
  ).slice(0, limit);

  const placesOf = (slug: string) =>
    catalog.topics
      .filter((r) => r.candidates.includes(slug))
      .sort((a, b) => Number(Boolean(a.dimension)) - Number(Boolean(b.dimension)))
      .map((r) => {
        const row = r.rows.find((x) => x.candidate === slug);
        return {
          galaxy: r.galaxy, topic: r.topic, title: r.title,
          position: row?.position ?? null, votes: row?.votes ?? null,
        };
      });

  const dentroDe = loDeDentro(catalog.edges ?? []);
  // Los temas que cuelgan de un nodo y, si no es galaxia, donde compite lo que hay dentro.
  const temasDe = (n: { kind: string; slug: string }) => {
    const dentro = n.kind === "galaxy" ? [] : dentroDe(n.slug);
    return catalog.topics.filter(
      (r) => r.galaxy === n.slug || r.dimension === n.slug || r.candidates.some((c) => dentro.includes(c)),
    ).length;
  };

  return {
    query,
    topics: topics.map(({ candidates: _c, rows: _r, ...rest }) => rest),
    candidates: nodes
      .filter((n) => n.kind === "candidate" || placesOf(n.slug).length)
      .map((n) => ({ ...n, topics: placesOf(n.slug) })),
    nodes: nodes
      .filter((n) => n.kind !== "candidate" && !placesOf(n.slug).length)
      .map((n) => ({
        ...n,
        topics: temasDe(n),
      })),
  };
}

// ---- Accesibilidad ----

/** Una frase que resume un tema, para lectores de pantalla. */
export function describeTopic(rows: RankingRow[], view: View, t: SummaryTexts): string {
  if (!rows.length) return t.vacio;
  const total = rows.reduce((sum, r) => sum + r.votes, 0);
  const alltime = view === "alltime";
  if (!total) return t.sinVotos(alltime, rows.length);
  // El lugar compartido, como en la lista y el podio: dos con los mismos votos no son "2.º y 3.º".
  // Solo quien ya tiene votos: "2nd: Mercury with 0 votes" era decir un lugar que nadie ganó.
  const top = withPlaces(rows).slice(0, 3).filter((r) => r.votes > 0).map((r) => t.puesto(r.rank, displayName(r), r.votes));
  return t.conVotos(alltime, total, top);
}
