// Lógica pura de la portada (docs/PORTADA.md): el estado en reposo, los
// niveles de fiesta del ranking general y los tiempos del carrusel de
// tendencias. Sin React, sin red: se prueba con `npm test`.
//
// Todos los valores son provisionales. El fundador aprobó este paradigma el
// 14 de diciembre de 2026 ("sí, iniciemos así"); se ajusta con la experiencia.

// ---- Reposo ----

/** Sin votos en este tiempo, la portada queda en reposo. */
export const IDLE_AFTER_SECONDS = 10 * 60;

export type Mood = "reposo" | "animado";

/** `lastVote` y `now` en segundos Unix. Sin votos nunca, también es reposo. */
export function mood(lastVote: number | null | undefined, now: number): Mood {
  if (!lastVote) return "reposo";
  return now - lastVote >= IDLE_AFTER_SECONDS ? "reposo" : "animado";
}

// ---- Niveles de fiesta ----

/**
 * 0 reposo · 1 chispa (llega un voto) · 2 ola (alguien adelanta un lugar o
 * hay una racha de votos) · 3 fiesta (nuevo primer lugar o un hito de votos)
 * · 4 gran fiesta (cierre de temporada, reservada).
 */
export type PartyLevel = 0 | 1 | 2 | 3 | 4;

/** Votos en los últimos 10 minutos que cuentan como racha. */
export const SURGE_VOTES = 10;
/** Como mucho una fiesta de nivel 2 o más por minuto. */
export const BIG_PARTY_GAP_MS = 60_000;

export type StandingRow = { candidate: string; name?: string; position: number; votes: number };
export type Snapshot = { rows: StandingRow[] };

/** Por qué hay fiesta. La frase la pone el idioma de la página (`partyReasonText`). */
export type PartyReason =
  | { kind: "seasonEnded" }
  | { kind: "newLeader"; name: string }
  | { kind: "milestone"; votes: number }
  | { kind: "climbed"; name: string; position: number }
  | { kind: "surge" };

export type Party = { level: PartyLevel; reason: PartyReason | null; candidate?: string };

/** Las frases de la fiesta en un idioma (`portada.granRanking.fiesta` del diccionario). */
export type PartyTexts = {
  finDeTemporada: string;
  nuevoLider: (nombre: string) => string;
  hito: (votos: number) => string;
  subio: (nombre: string, puesto: number) => string;
  racha: string;
};

/** El motivo de la fiesta, dicho en el idioma de la página. */
export function partyReasonText(reason: PartyReason, t: PartyTexts): string {
  switch (reason.kind) {
    case "seasonEnded": return t.finDeTemporada;
    case "newLeader": return t.nuevoLider(reason.name);
    case "milestone": return t.hito(reason.votes);
    case "climbed": return t.subio(reason.name, reason.position);
    default: return t.racha;
  }
}

const total = (s: Snapshot) => s.rows.reduce((sum, r) => sum + r.votes, 0);
const leader = (s: Snapshot) => s.rows.find((r) => r.position === 1 && r.votes > 0);
const label = (r: StandingRow) => r.name || r.candidate;

/** Los hitos de votos totales: 100, 1,000 y después cada 1,000. */
export function milestoneCrossed(before: number, after: number): number | null {
  if (after <= before) return null;
  let found: number | null = null;
  for (const m of [100, 1000]) if (before < m && after >= m) found = m;
  if (after >= 2000) {
    const step = Math.floor(after / 1000) * 1000;
    if (before < step) found = step;
  }
  return found;
}

/** Qué fiesta merece el cambio entre dos fotos del ranking general. */
export function partyLevel(
  before: Snapshot | null,
  after: Snapshot,
  options: { votesLast10m?: number; seasonEnded?: boolean } = {},
): Party {
  if (options.seasonEnded) return { level: 4, reason: { kind: "seasonEnded" } };
  if (!before) return { level: 0, reason: null };
  const was = total(before);
  const now = total(after);
  if (now <= was) return { level: 0, reason: null };

  const oldLeader = leader(before);
  const newLeader = leader(after);
  if (oldLeader && newLeader && oldLeader.candidate !== newLeader.candidate) {
    return { level: 3, reason: { kind: "newLeader", name: label(newLeader) }, candidate: newLeader.candidate };
  }
  const milestone = milestoneCrossed(was, now);
  if (milestone) {
    return { level: 3, reason: { kind: "milestone", votes: milestone } };
  }
  // Adelantar es pasar a alguien que ya tenía votos (no a quien sigue en cero).
  const placeAfter = (candidate: string) => after.rows.find((x) => x.candidate === candidate)?.position ?? Infinity;
  const climber = after.rows
    .filter((r) => {
      const prev = before.rows.find((p) => p.candidate === r.candidate);
      if (!prev || r.position >= prev.position || r.votes <= prev.votes) return false;
      return before.rows.some((p) => p.position < prev.position && p.votes > 0 && placeAfter(p.candidate) > r.position);
    })
    .sort((a, b) => a.position - b.position)[0];
  if (climber) {
    return { level: 2, reason: { kind: "climbed", name: label(climber), position: climber.position }, candidate: climber.candidate };
  }
  if ((options.votesLast10m ?? 0) >= SURGE_VOTES) {
    return { level: 2, reason: { kind: "surge" } };
  }
  const gainer = after.rows.find((r) => {
    const prev = before.rows.find((p) => p.candidate === r.candidate);
    return r.votes > (prev?.votes ?? 0);
  });
  return { level: 1, reason: null, candidate: gainer?.candidate };
}

/** Baja a chispa una fiesta grande si la anterior fue hace menos de un minuto. */
export function limitParty(party: Party, nowMs: number, lastBigAtMs: number | null): Party {
  if (party.level < 2 || party.level === 4) return party;
  if (lastBigAtMs !== null && nowMs - lastBigAtMs < BIG_PARTY_GAP_MS) return { ...party, level: 1 };
  return party;
}

// ---- Tendencia ----

export const TREND = { halfLifeHours: 24, fanWeight: 2, leaderBonus: 0.5, newBoost: 3, newDays: 7 };

type TrendVote = { wallet: string; at: number; weight?: number };

/**
 * El puntaje de tendencia, igual que el lector (store.trends): cada voto suma
 * 1 y cada fan distinto suma 2 (por su voto más reciente); todo pierde la
 * mitad cada 24 horas. Un cambio de líder en 24 horas multiplica por 1.5; un
 * ranking nuevo recibe 3 puntos que bajan a cero en 7 días.
 */
export function trendScore(
  votes: TrendVote[],
  now: number,
  options: { leaderChanged?: boolean; createdAt?: number } = {},
): number {
  const half = TREND.halfLifeHours * 3600;
  const decay = (at: number) => Math.pow(0.5, Math.max(0, now - at) / half);
  const lastByWallet = new Map<string, number>();
  let heat = 0;
  for (const v of votes) {
    heat += (v.weight ?? 1) * decay(v.at);
    lastByWallet.set(v.wallet, Math.max(lastByWallet.get(v.wallet) ?? 0, v.at));
  }
  for (const at of lastByWallet.values()) heat += TREND.fanWeight * decay(at);
  if (options.leaderChanged) heat *= 1 + TREND.leaderBonus;
  if (options.createdAt !== undefined) {
    const newness = Math.max(0, 1 - (now - options.createdAt) / (TREND.newDays * 86400));
    heat += TREND.newBoost * newness;
  }
  return Math.round(heat * 1000) / 1000;
}

// ---- Carrusel ----

export const SLIDE = { baseMs: 4000, poolMs: 40000, maxMs: 12000 };

/**
 * Cuánto se queda cada lámina: 4 s fijos más una parte de 40 s según su
 * puntaje, con tope de 12 s. Lo más relevante se queda más; lo demás pasa
 * más breve. Sin puntajes, todas duran lo mismo.
 */
export function slideDurations(scores: number[]): number[] {
  const clean = scores.map((s) => (Number.isFinite(s) && s > 0 ? s : 0));
  const sum = clean.reduce((a, b) => a + b, 0);
  return clean.map((s) =>
    Math.round(Math.min(SLIDE.maxMs, SLIDE.baseMs + (sum > 0 ? (SLIDE.poolMs * s) / sum : 0))),
  );
}

/** La lámina que sigue o la anterior, dando la vuelta. */
export const step = (index: number, delta: number, count: number) =>
  count <= 0 ? 0 : (((index + delta) % count) + count) % count;
