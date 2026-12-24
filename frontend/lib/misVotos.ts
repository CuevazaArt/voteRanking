// La página "Mis votos": dónde están los votos vigentes de una wallet en la
// temporada que corre, cómo van sus favoritos y qué cambió desde su última
// visita. Los datos llegan del lector (GET /wallets/{wallet}/votes) o, en modo
// práctica, de los votos guardados en este navegador. Lógica pura, con prueba.
import { withPlaces } from "./places.ts";
import { rivalidad, type Rivalidad } from "./rivalidad.ts";
import type { RankingRow, SeasonInfo } from "./types";
import { practiceStatus, withPracticeVotes, type PracticeRules, type PracticeVote, type WalletStatus } from "./vote.ts";

type Lugar = { community: string; ranking: string };

/** Un ranking donde la wallet tiene votos, como lo manda el lector. */
export type WalletRanking = {
  community: string;
  community_name?: string | null;
  ranking: string;
  title: string;
  season: number | null;
  season_ends_at: string | null;
  last_vote: number | null; // segundos Unix
  status: WalletStatus;
  rows: RankingRow[];
};

export type WalletVotes = {
  wallet: string; chain: string; rankings: WalletRanking[];
  /** Todos los rankings donde ya votó, aunque el detalle venga cortado. Falta con un lector anterior. */
  voted?: Lugar[];
  /** La marca pública de una wallet expulsada por fingir ser muchos (docs/SANCIONES.md). */
  sanction?: { status: "warned" | "banned"; since: string | null } | null;
};

export type MiCandidato = {
  candidate: string;
  name?: string;
  /** Votos vigentes de la wallet en este candidato. */
  mios: number;
  /** Su voto gratis está aquí. */
  gratis: boolean;
  lugar: number;
  empatado: boolean;
  /** Votos del candidato en la temporada. */
  total: number;
  rivalidad: Rivalidad | null;
  /** El pago de mi voto vigente más reciente aquí (lib/explorador.ts). */
  tx?: string;
};

export type MiRanking = {
  community: string;
  communityName?: string | null;
  ranking: string;
  title: string;
  season: number | null;
  /** Cuándo cierra la temporada, como lo manda el lector; null si no tiene fecha de fin. */
  cierra: string | null;
  /** Votos vigentes de la wallet en este ranking. */
  mios: number;
  candidatos: MiCandidato[];
  /** Dónde está el voto gratis y cuántos segundos faltan para poder moverlo (0: ya se puede). */
  gratis: { candidate: string; espera: number } | null;
  pagadosQuedan: number;
  topePagados: number;
  siguienteCosto: number;
  ultimoVoto: number | null;
};


/** Lo que la página muestra de un ranking, con mis candidatos del mejor colocado al peor. */
export function miRanking(r: WalletRanking, ahora: number): MiRanking {
  const filas = withPlaces(r.rows);
  const candidatos: MiCandidato[] = r.status.by_candidate.flatMap((v) => {
    const fila = filas.find((f) => f.candidate === v.candidate);
    if (!fila) return [];
    return [{
      candidate: v.candidate, name: fila.name, mios: v.votes, gratis: v.free,
      lugar: fila.rank, empatado: fila.tied, total: fila.votes, rivalidad: rivalidad(filas, v.candidate),
      tx: v.last_tx,
    }];
  });
  candidatos.sort((a, b) => a.lugar - b.lugar || b.mios - a.mios || a.candidate.localeCompare(b.candidate));
  const libre = r.status.free_vote;
  return {
    community: r.community,
    communityName: r.community_name,
    ranking: r.ranking,
    title: r.title,
    season: r.season,
    cierra: r.season_ends_at,
    mios: r.status.votes,
    candidatos,
    gratis: libre ? { candidate: libre.candidate, espera: Math.max(0, libre.can_move_at - ahora) } : null,
    pagadosQuedan: Math.max(0, r.status.max_paid_votes - r.status.paid_votes),
    topePagados: r.status.max_paid_votes,
    siguienteCosto: r.status.next_cost_drops,
    ultimoVoto: r.last_vote,
  };
}

/**
 * Lo que se muestra: donde tengo un candidato en la tabla o, si el mío ya se
 * retiró, donde quedó mi voto. Quitarlo diría que ahí todavía falta votar.
 */
export const conMiVoto = (r: MiRanking) => r.candidatos.length > 0 || r.gratis !== null;

/** El tope del detalle en un lector que todavía no manda `voted`. */
const TOPE_DEL_LECTOR_ANTERIOR = 50;

/** Todos los rankings donde ya votó, o null si no se puede saber (lista cortada). */
export function dondeVoto(d: Pick<WalletVotes, "rankings" | "voted">): Lugar[] | null {
  return d.voted ?? (d.rankings.length < TOPE_DEL_LECTOR_ANTERIOR ? d.rankings : null);
}

type Abierto = Lugar & { season?: number | null; is_group?: boolean };

/**
 * Los rankings abiertos separados en dónde ya votó y dónde le falta. Los que
 * agrupan a sus hermanos por región no se cuentan: ahí no se vota.
 */
export function votadosYPorVotar<T extends Abierto>(abiertos: readonly T[], votados: readonly Lugar[]): { votados: number; porVotar: T[] } {
  const ya = new Set(votados.map((v) => `${v.community}/${v.ranking}`));
  const seVota = abiertos.filter((r) => r.season != null && !r.is_group);
  const porVotar = seVota.filter((r) => !ya.has(`${r.community}/${r.ranking}`));
  return { votados: seVota.length - porVotar.length, porVotar };
}

/**
 * A quién invitarle a defender en la Sala del jurado: el favorito de su voto
 * más reciente, si sigue compitiendo.
 */
export function aDefender(rankings: MiRanking[]): { r: MiRanking; candidate: string; name?: string } | null {
  for (const r of rankings) {
    const c = r.candidatos.find((x) => x.gratis) ?? r.candidatos[0];
    if (c) return { r, candidate: c.candidate, name: c.name };
  }
  return null;
}

/** Cuántos votos vigentes tiene la wallet entre todos sus rankings. */
export const votosVigentes = (rankings: MiRanking[]) => rankings.reduce((n, r) => n + r.mios, 0);

// ---- Modo práctica: los votos viven en este navegador ----

/** La temporada abierta de un ranking, o null si ninguna corre ahora. */
export function temporadaAbierta(seasons: SeasonInfo[], ahoraMs: number): SeasonInfo | null {
  return seasons.find((s) => Date.parse(s.starts_at) <= ahoraMs && (!s.ends_at || Date.parse(s.ends_at) > ahoraMs)) ?? null;
}

/**
 * Un ranking del modo práctica con la misma forma que manda el lector: la
 * tabla con los votos de práctica sumados y el estado de la wallet. null si
 * la wallet no tiene votos vigentes ahí.
 */
export function rankingDePractica(
  ficha: { community: string; community_name?: string | null; ranking: string; title: string },
  temporada: Pick<SeasonInfo, "number" | "ends_at">,
  filas: RankingRow[], votos: PracticeVote[], wallet: string, reglas: Omit<PracticeRules, "candidates">,
): WalletRanking | null {
  const status = practiceStatus(votos, wallet, { ...reglas, candidates: filas.map((f) => f.candidate) }, temporada.number);
  if (!status.votes) return null;
  const mios = votos.filter((v) => v.wallet === wallet && !v.replaced);
  return {
    community: ficha.community,
    community_name: ficha.community_name,
    ranking: ficha.ranking,
    title: ficha.title,
    season: temporada.number,
    season_ends_at: temporada.ends_at,
    last_vote: Math.max(...mios.map((v) => v.at)),
    status,
    rows: withPlaces(withPracticeVotes(filas, votos), { recompute: true }),
  };
}

/** Del voto más reciente al más antiguo, como los ordena el lector. */
export const porUltimoVoto = (rankings: WalletRanking[]) =>
  [...rankings].sort((a, b) => (b.last_vote ?? 0) - (a.last_vote ?? 0)
    || `${a.community}/${a.ranking}`.localeCompare(`${b.community}/${b.ranking}`));

// ---- Qué cambió desde la última visita ----
// La foto de cómo iban mis candidatos se guarda solo en este navegador.

export type Foto = {
  /** Cuándo se tomó (segundos Unix). */
  at: number;
  /** "comunidad/ranking/temporada" -> candidato -> cómo iba. */
  lugares: Record<string, Record<string, { lugar: number; votos: number }>>;
};

export type Cambio =
  | { tipo: "subio" | "bajo"; candidate: string; name?: string; de: number; a: number }
  /** No cambió de lugar pero sumó votos. */
  | { tipo: "sumo"; candidate: string; name?: string; votos: number; lugar: number };

const claveDe = (r: Pick<MiRanking, "community" | "ranking" | "season">) => `${r.community}/${r.ranking}/${r.season ?? ""}`;

/** La foto de hoy: el lugar y los votos de cada candidato donde tengo votos. */
export function foto(rankings: MiRanking[], ahora: number): Foto {
  const lugares: Foto["lugares"] = {};
  for (const r of rankings) {
    lugares[claveDe(r)] = Object.fromEntries(r.candidatos.map((c) => [c.candidate, { lugar: c.lugar, votos: c.total }]));
  }
  return { at: ahora, lugares };
}

/**
 * Lo que se movió en un ranking desde la foto anterior. Sin foto, o si el
 * ranking no estaba en ella (o era otra temporada), no hay nada que comparar.
 */
export function cambios(antes: Foto | null, r: MiRanking): Cambio[] {
  const previos = antes?.lugares?.[claveDe(r)];
  if (!previos) return [];
  return r.candidatos.flatMap((c): Cambio[] => {
    const previo = Object.hasOwn(previos, c.candidate) ? previos[c.candidate] : undefined;
    if (!previo || typeof previo.lugar !== "number" || typeof previo.votos !== "number") return [];
    if (c.lugar < previo.lugar) return [{ tipo: "subio", candidate: c.candidate, name: c.name, de: previo.lugar, a: c.lugar }];
    if (c.lugar > previo.lugar) return [{ tipo: "bajo", candidate: c.candidate, name: c.name, de: previo.lugar, a: c.lugar }];
    if (c.total > previo.votos) return [{ tipo: "sumo", candidate: c.candidate, name: c.name, votos: c.total - previo.votos, lugar: c.lugar }];
    return [];
  });
}

/** Lee una foto guardada; cualquier cosa rara cuenta como "sin foto". */
export function leerFoto(texto: string | null | undefined): Foto | null {
  if (!texto) return null;
  try {
    const dato = JSON.parse(texto) as Partial<Foto> | null;
    if (!dato || typeof dato.at !== "number" || !dato.lugares || typeof dato.lugares !== "object") return null;
    return { at: dato.at, lugares: dato.lugares };
  } catch {
    return null;
  }
}
