// Reglas del voto en la web: lógica pura, sin React, sin red, sin dependencias.
// Se prueba con `npm test` (node --test). Solo importa tipos.
//
// Las reglas de verdad las aplica el lector (indexer/voteranking_indexer/engine.py).
// Aquí hay dos cosas:
//   1. Lo que la pantalla necesita para explicarle al fan qué puede hacer.
//   2. Una copia pequeña de esas reglas para el "modo práctica", que deja probar
//      el voto sin wallet ni cadena. Debe dar los mismos veredictos que el lector.
import type { RankingRow } from "./types";

export const DROPS_PER_XRP = 1_000_000;
export const DEFAULT_MAX_PAID_VOTES = 10;

// ---- Formas ----

export type WalletVote = { candidate: string; votes: number; free: boolean };

/** Cómo va una wallet en la temporada que corre (GET /rankings/…/wallet/…). */
export type WalletStatus = {
  votes: number;
  paid_votes: number;
  max_paid_votes: number;
  next_cost_drops: number;
  season: number | null;
  free_vote: { candidate: string; cast_at: number; can_move_at: number } | null;
  by_candidate: WalletVote[];
  cost_unit?: number;
  move_cooldown_seconds?: number;
};

/** El veredicto de un pago de voto (GET /votes/{cadena}/{tx}). */
export type VoteVerdict = {
  accepted: boolean;
  reason: string | null;
  kind: "free" | "paid" | null;
  moved: boolean;
  moved_from: string | null;
  vote_number: number | null;
  cost_drops: number | null;
  candidate: string;
  position?: number | null;
  candidate_votes?: number | null;
};

export const emptyStatus = (maxPaid = DEFAULT_MAX_PAID_VOTES): WalletStatus => ({
  votes: 0, paid_votes: 0, max_paid_votes: maxPaid, next_cost_drops: 0,
  season: null, free_vote: null, by_candidate: [],
});

// ---- Costo y texto ----

/** Debe coincidir con indexer/voteranking_indexer/cost.py. */
export function voteCostDrops(voteNumber: number, unitDrops: number): number {
  return unitDrops * Math.max(0, voteNumber - 1) ** 2;
}

/** 1500 drops -> "0.0015 XRP". En Testnet es XRP de prueba, sin valor. */
export function formatXrp(drops: number): string {
  const xrp = drops / DROPS_PER_XRP;
  return `${xrp.toLocaleString("es-MX", { maximumFractionDigits: 6 })} XRP`;
}

export const formatCost = (drops: number) => (drops <= 0 ? "gratis" : formatXrp(drops));

/** "rPEPPER7kfTD9w2To4CQk6UCfuHM9c6GDY" -> "rPEPP…6GDY". */
export function shortAddress(address: string): string {
  return address.length <= 12 ? address : `${address.slice(0, 5)}…${address.slice(-4)}`;
}

/** Cuánto falta, en palabras: "3 días", "5 horas", "12 minutos". */
export function waitText(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const say = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  if (s >= 86400) return say(Math.ceil(s / 86400), "día", "días");
  if (s >= 3600) return say(Math.ceil(s / 3600), "hora", "horas");
  if (s >= 60) return say(Math.ceil(s / 60), "minuto", "minutos");
  return "menos de un minuto";
}

// ---- Qué puede hacer el fan con un candidato ----

export type VoteChoice =
  | { action: "free"; costDrops: 0 }
  | { action: "move"; from: string; available: boolean; availableAt: number; costDrops: 0 }
  | { action: "paid"; number: number; costDrops: number; available: boolean; left: number };

/**
 * Las opciones de una wallet frente a un candidato, la más natural primero:
 * su voto gratis si aún no lo usa; si ya lo usó, moverlo aquí (cuando pasó la
 * espera) o sumar un voto pagado (mientras no llegue al tope).
 */
export function voteChoices(status: WalletStatus, candidate: string, nowSeconds: number): VoteChoice[] {
  const free = status.free_vote;
  if (!free) return [{ action: "free", costDrops: 0 }];
  const left = Math.max(0, status.max_paid_votes - status.paid_votes);
  const paid: VoteChoice = {
    action: "paid", number: status.paid_votes + 2, costDrops: status.next_cost_drops,
    available: left > 0, left,
  };
  if (free.candidate === candidate) return [paid];
  const move: VoteChoice = {
    action: "move", from: free.candidate, costDrops: 0,
    available: nowSeconds >= free.can_move_at, availableAt: free.can_move_at,
  };
  return move.available ? [move, paid] : [paid, move];
}

/** Los votos vigentes de la wallet en un candidato. */
export function myVotes(status: WalletStatus, candidate: string): WalletVote | undefined {
  return status.by_candidate.find((v) => v.candidate === candidate);
}

/** Lo que se paga en la cadena: el costo, o el mínimo que la cadena acepta. */
export const paymentDrops = (choice: VoteChoice, minPayment: number) =>
  Math.max(minPayment, choice.costDrops);

/** Peso de la celebración: 1 el voto gratis; un voto pagado, su número. */
export function celebrationPower(verdict: Pick<VoteVerdict, "kind" | "vote_number">): number {
  return verdict.kind === "paid" ? Math.max(2, verdict.vote_number ?? 2) : 1;
}

const REASONS: Record<string, string> = {
  unknown_ranking: "Ese ranking no existe en el catálogo.",
  no_season: "No hay una temporada abierta en este momento.",
  unknown_candidate: "Ese candidato no compite en este ranking.",
  not_yet_member: "Ese candidato todavía no había entrado al ranking.",
  retired_candidate: "Ese candidato ya fue retirado del ranking.",
  underpaid: "El pago no alcanzó para cubrir el costo de ese voto.",
  same_candidate: "Tu voto gratis ya estaba con ese candidato.",
  cooldown: "Todavía no pasa el tiempo de espera para mover tu voto gratis.",
  paid_cap: "Ya usaste todos tus votos pagados de esta temporada.",
};

/** Por qué un pago no contó, en palabras para el fan. */
export const rejectionText = (reason: string | null | undefined) =>
  (reason && REASONS[reason]) || "El lector no contó este pago como voto.";

// ---- Modo práctica: las reglas del lector, en chico ----

export type PracticeVote = {
  tx: string;
  wallet: string;
  candidate: string;
  at: number; // segundos Unix
  kind: "free" | "paid";
  movedFrom?: string;
  replaced?: boolean; // voto gratis que después se movió: ya no está vigente
};

export type PracticeRules = {
  costUnit: number;
  cooldownSeconds: number;
  maxPaid: number;
  candidates: string[];
};

export type PracticeRequest = {
  tx: string;
  wallet: string;
  candidate: string;
  move: boolean;
  amount: number;
  at: number;
};

/** Juzga un voto de práctica igual que `engine.apply_vote` y devuelve la bitácora nueva. */
export function practiceVote(
  ledger: PracticeVote[], req: PracticeRequest, rules: PracticeRules,
): { ledger: PracticeVote[]; verdict: VoteVerdict } {
  const verdict: VoteVerdict = {
    accepted: false, reason: null, kind: null, moved: false, moved_from: null,
    vote_number: null, cost_drops: null, candidate: req.candidate,
  };
  const reject = (reason: string) => ({ ledger, verdict: { ...verdict, reason } });
  if (!rules.candidates.includes(req.candidate)) return reject("unknown_candidate");

  const mine = ledger.filter((v) => v.wallet === req.wallet);
  const free = mine.find((v) => v.kind === "free" && !v.replaced);
  let next: PracticeVote[];

  if (!free) {
    // Primer voto de la wallet en la temporada: es el gratis, pida o no moverlo.
    Object.assign(verdict, { kind: "free", vote_number: 1, cost_drops: 0 });
    next = [...ledger, { tx: req.tx, wallet: req.wallet, candidate: req.candidate, at: req.at, kind: "free" }];
  } else if (req.move) {
    if (free.candidate === req.candidate) return reject("same_candidate");
    if (req.at - free.at < rules.cooldownSeconds) return reject("cooldown");
    Object.assign(verdict, { kind: "free", vote_number: 1, cost_drops: 0, moved: true, moved_from: free.candidate });
    next = [
      ...ledger.map((v) => (v === free ? { ...v, replaced: true } : v)),
      { tx: req.tx, wallet: req.wallet, candidate: req.candidate, at: req.at, kind: "free", movedFrom: free.candidate },
    ];
  } else {
    const paid = mine.filter((v) => v.kind === "paid").length;
    const number = paid + 2;
    const cost = voteCostDrops(number, rules.costUnit);
    Object.assign(verdict, { kind: "paid", vote_number: number, cost_drops: cost });
    if (paid >= rules.maxPaid) return reject("paid_cap");
    if (req.amount < cost) return reject("underpaid");
    next = [...ledger, { tx: req.tx, wallet: req.wallet, candidate: req.candidate, at: req.at, kind: "paid" }];
  }

  return { ledger: next, verdict: { ...verdict, accepted: true } };
}

/** Cómo va una wallet de práctica, con la misma forma que da el lector. */
export function practiceStatus(
  ledger: PracticeVote[], wallet: string, rules: PracticeRules, season: number | null,
): WalletStatus {
  const live = ledger.filter((v) => v.wallet === wallet && !v.replaced);
  const free = live.find((v) => v.kind === "free");
  const paid = live.filter((v) => v.kind === "paid").length;
  const by = new Map<string, WalletVote>();
  for (const v of live) {
    const entry = by.get(v.candidate) ?? { candidate: v.candidate, votes: 0, free: false };
    entry.votes += 1;
    entry.free = entry.free || v.kind === "free";
    by.set(v.candidate, entry);
  }
  return {
    votes: live.length,
    paid_votes: paid,
    max_paid_votes: rules.maxPaid,
    next_cost_drops: free ? voteCostDrops(paid + 2, rules.costUnit) : 0,
    season,
    free_vote: free
      ? { candidate: free.candidate, cast_at: free.at, can_move_at: free.at + rules.cooldownSeconds }
      : null,
    by_candidate: [...by.values()].sort((a, b) => b.votes - a.votes || a.candidate.localeCompare(b.candidate)),
    cost_unit: rules.costUnit,
    move_cooldown_seconds: rules.cooldownSeconds,
  };
}

/**
 * La tabla con los votos de práctica sumados encima de los de verdad. En
 * empate se conserva el orden que traía la tabla.
 */
export function withPracticeVotes(rows: RankingRow[], ledger: PracticeVote[]): RankingRow[] {
  const live = ledger.filter((v) => !v.replaced);
  if (!live.length) return rows;
  const merged = rows.map((r) => {
    const mine = live.filter((v) => v.candidate === r.candidate);
    if (!mine.length) return r;
    const free = mine.filter((v) => v.kind === "free").length;
    return {
      ...r,
      votes: r.votes + mine.length,
      free_votes: (r.free_votes ?? 0) + free,
      paid_votes: (r.paid_votes ?? 0) + mine.length - free,
      fans: r.fans + new Set(mine.map((v) => v.wallet)).size,
      first_vote: r.first_vote ?? Math.min(...mine.map((v) => v.at)),
    };
  });
  return merged
    .map((r, i) => ({ r, i }))
    .sort((a, b) => b.r.votes - a.r.votes || a.i - b.i)
    .map(({ r }, i) => ({ ...r, position: i + 1 }));
}
