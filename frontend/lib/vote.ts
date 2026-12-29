// Reglas del voto en la web: lógica pura, sin React, sin red, sin dependencias.
// Se prueba con `npm test` (node --test). Solo importa tipos.
//
// Las reglas de verdad las aplica el lector (indexer/voteranking_indexer/engine.py).
// Aquí hay dos cosas:
//   1. Lo que la pantalla necesita para explicarle al fan qué puede hacer.
//   2. Una copia pequeña de esas reglas para el "modo práctica", que deja probar
//      el voto sin wallet ni cadena. Debe dar los mismos veredictos que el lector.
import { escribirMonto } from "./numeros.ts";
import type { RankingRow } from "./types";

export const DROPS_PER_XRP = 1_000_000;
export const DEFAULT_MAX_PAID_VOTES = 10;

// ---- Formas ----

export type WalletVote = {
  candidate: string; votes: number; free: boolean;
  /** El pago del voto vigente más reciente, para verlo en la cadena. Falta en el modo práctica. */
  last_tx?: string;
  /** El pago de un voto vigente suyo que todavía no lee en el ledger; null, ya leyó todos. Solo se lo dice el lector a su dueño. */
  unread_tx?: string | null;
  /** Cuándo leyó el último (docs/MISIONES.md). */
  read_at?: string | null;
};

/** Cómo va una wallet en la temporada que corre (GET /rankings/…/wallet/…). */
export type WalletStatus = {
  votes: number;
  paid_votes: number;
  max_paid_votes: number;
  /** El precio del siguiente voto pagado por wallet, sin el freno por candidato. */
  next_cost_drops: number;
  /** El precio de verdad del siguiente voto pagado a cada candidato (con el freno). */
  next_cost_by_candidate?: Record<string, number>;
  season: number | null;
  free_vote: { candidate: string; cast_at: number; can_move_at: number } | null;
  by_candidate: WalletVote[];
  cost_unit?: number;
  move_cooldown_seconds?: number;
  /** Escala k del freno por candidato; null o ausente: sin freno. */
  price_scale?: number | null;
  /** Su dueño oculta sus votos y quien pregunta no es él: lo demás viene vacío
   * (docs/VOTO_OCULTO.md). No significa que no haya votado. */
  hidden?: boolean;
};

/** El veredicto de un pago de voto (GET /votes/{cadena}/{tx}). */
export type VoteVerdict = {
  accepted: boolean;
  reason: string | null;
  /** No cuenta porque su wallet no ha abierto la cuenta, y todavía puede contar si la abre. */
  waiting?: boolean;
  kind: "free" | "paid" | null;
  moved: boolean;
  moved_from: string | null;
  vote_number: number | null;
  cost_drops: number | null;
  candidate: string;
  position?: number | null;
  /** El lugar que se muestra: con los mismos votos, el mismo (1, 1, 3). */
  rank?: number | null;
  candidate_votes?: number | null;
  /** Los Empujones que lleva el candidato en la temporada: van aparte y no cambian su lugar. */
  candidate_boosts?: number | null;
  /** Con qué cuenta se firmó; null si su dueño oculta sus votos. */
  wallet?: string | null;
};

/** El pago llegó, y si contó solo lo lee su dueño con su sesión (docs/CLEAN_COUNT.md). `waiting`:
 * quien vota y entra con la misma firma la abre en unos segundos, y entonces se sabe. */
export const SOLO_SU_DUENO: VoteVerdict = {
  accepted: false, reason: "private", waiting: true, kind: null, moved: false, moved_from: null,
  vote_number: null, cost_drops: null, candidate: "",
};

/** El veredicto cuando no hay identificador del pago: se deduce de cómo
 * cambió el estado de la wallet. `before` es el estado al firmar y `seen` el
 * que devuelve el lector ahora. Devuelve null si el voto todavía no se ve. */
export function verdictFromStatus(
  before: WalletStatus, seen: WalletStatus | null, candidate: string, move: boolean,
): VoteVerdict | null {
  if (!seen) return null;
  const counted = seen.votes > before.votes || (move && seen.free_vote?.candidate === candidate);
  if (!counted) return null;
  const free = move || before.votes === 0;
  return {
    accepted: true, reason: null, kind: free ? "free" : "paid", moved: move,
    moved_from: move ? before.free_vote?.candidate ?? null : null,
    vote_number: free ? 1 : seen.paid_votes + 1, cost_drops: null, candidate,
  };
}

/** El pago nuevo de la wallet en un candidato, si el lector ya lo cuenta: el que
 * no estaba al empezar a firmar. Sirve cuando se perdió el aviso de Xaman. */
export function pagoNuevo(before: WalletStatus, seen: WalletStatus | null, candidate: string): string | null {
  const ultimo = (s: WalletStatus | null) => s?.by_candidate.find((v) => v.candidate === candidate)?.last_tx;
  const ahora = ultimo(seen);
  return ahora && ahora !== ultimo(before) ? ahora : null;
}

/** El pago del voto sin precio, si el lector ya lo tiene con ese candidato. */
export function pagoDelVotoLibre(seen: WalletStatus | null, candidate: string): string | null {
  if (seen?.free_vote?.candidate !== candidate) return null;
  return seen.by_candidate.find((v) => v.candidate === candidate)?.last_tx ?? null;
}

export const emptyStatus = (maxPaid = DEFAULT_MAX_PAID_VOTES): WalletStatus => ({
  votes: 0, paid_votes: 0, max_paid_votes: maxPaid, next_cost_drops: 0,
  season: null, free_vote: null, by_candidate: [],
});

// ---- Costo y texto ----

/** Debe coincidir con indexer/voteranking_indexer/cost.py. */
export function voteCostDrops(voteNumber: number, unitDrops: number): number {
  return unitDrops * Math.max(0, voteNumber - 1) ** 2;
}

/**
 * El freno por candidato (cost.py): unidad × (1 + P/k)², redondeado hacia
 * arriba, con P los votos pagados que el candidato ya tiene en la temporada.
 * Sin escala no hay freno (0).
 */
export function candidateBrakeDrops(candidatePaid: number, unitDrops: number, scale?: number | null): number {
  if (!scale) return 0;
  const numerator = BigInt(unitDrops) * BigInt(scale + Math.max(0, candidatePaid)) ** 2n;
  const denominator = BigInt(scale) * BigInt(scale);
  return Number((numerator + denominator - 1n) / denominator);
}

/** Lo que cuesta un voto pagado: el más caro de los dos frenos (por wallet y por candidato). */
export const paidVoteCostDrops = (voteNumber: number, candidatePaid: number, unitDrops: number, scale?: number | null) =>
  Math.max(voteCostDrops(voteNumber, unitDrops), candidateBrakeDrops(candidatePaid, unitDrops, scale));

/** Las palabras de la espera en un idioma (`tiempo` del diccionario). */
export type WaitTexts = {
  dias: (n: number) => string;
  horas: (n: number) => string;
  minutos: (n: number) => string;
  menosDeUnMinuto: string;
};

/** 1500 drops -> "0.0015 XRP", igual en los seis idiomas. En Testnet es XRP de prueba, sin valor. */
export function formatXrp(drops: number): string {
  return `${escribirMonto(drops / DROPS_PER_XRP, 6)} XRP`;
}

/** Lo mismo, pero un costo de cero se dice con la palabra del idioma ("gratis"). */
export const formatCost = (drops: number, gratis: string) =>
  (drops <= 0 ? gratis : formatXrp(drops));

/** "rPEPPER7kfTD9w2To4CQk6UCfuHM9c6GDY" -> "rPEPP…6GDY". */
export function shortAddress(address: string): string {
  return address.length <= 12 ? address : `${address.slice(0, 5)}…${address.slice(-4)}`;
}

/** La wallet de práctica guarda "práctica-ab12cd": en pantalla va solo "ab12cd",
 *  porque la palabra "práctica" ya la dice la cabecera en el idioma de la página. */
export const PREFIJO_PRACTICA = "práctica-";
export function walletLabel(address: string): string {
  return address.startsWith(PREFIJO_PRACTICA)
    ? address.slice(PREFIJO_PRACTICA.length)
    : shortAddress(address);
}

/** Cuánto falta, en palabras: "3 días", "5 horas", "12 minutos". */
export function waitText(seconds: number, t: WaitTexts): string {
  const s = Math.max(0, Math.ceil(seconds));
  if (s >= 86400) return t.dias(Math.ceil(s / 86400));
  if (s >= 3600) return t.horas(Math.ceil(s / 3600));
  if (s >= 60) return t.minutos(Math.ceil(s / 60));
  return t.menosDeUnMinuto;
}

/**
 * Segundos que faltan para mover el voto gratis. El reloj de la página se
 * pone al día cada medio minuto, así que justo después de votar puede ir
 * por detrás del voto: entonces cuenta desde el voto, no desde un reloj
 * viejo que diría "8 días" con una espera de 7.
 */
export function faltaParaMover(free: { cast_at: number; can_move_at: number }, reloj: number): number {
  return Math.max(0, free.can_move_at - Math.max(reloj, free.cast_at));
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
    action: "paid", number: status.paid_votes + 2,
    costDrops: status.next_cost_by_candidate?.[candidate] ?? status.next_cost_drops,
    available: left > 0, left,
  };
  if (free.candidate === candidate) return [paid];
  const move: VoteChoice = {
    action: "move", from: free.candidate, costDrops: 0,
    available: nowSeconds >= free.can_move_at, availableAt: free.can_move_at,
  };
  return move.available ? [move, paid] : [paid, move];
}

/**
 * Lo que un fan debe saber de su voto en este tema antes de pagar nada: si
 * ya lo usó, con quién está y cuántos segundos faltan para poder moverlo.
 */
export type EstadoDelVoto =
  | { usado: false }
  | { usado: true; con: string; aqui: boolean; espera: number; empujones: number; tope: number };

export function estadoDelVoto(status: WalletStatus, candidate: string, reloj: number): EstadoDelVoto {
  const free = status.free_vote;
  if (!free) return { usado: false };
  return {
    usado: true, con: free.candidate, aqui: free.candidate === candidate, espera: faltaParaMover(free, reloj),
    empujones: status.paid_votes, tope: status.max_paid_votes,
  };
}

/** Los Empujones de la wallet en un candidato: lo que no es su voto. */
export const misEmpujones = (v: Pick<WalletVote, "votes" | "free">) => v.votes - (v.free ? 1 : 0);

/** Lo que la wallet tiene en un candidato: su voto y sus Empujones. */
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

/** Los motivos por los que el lector no cuenta un pago como voto. */
export const REJECTIONS = [
  "unknown_topic", "no_season", "unknown_candidate", "not_yet_member", "retired_candidate",
  "underpaid", "same_candidate", "cooldown", "paid_cap", "archived_topic",
  "payment_failed", "grouping_topic", "sanctioned_wallet", "no_account", "boost_unavailable", "group_one_vote", "private",
] as const;

/** Por qué un pago no contó, en palabras para el fan (`voto.rechazos` del diccionario). */
export const rejectionText = (
  reason: string | null | undefined,
  t: Record<(typeof REJECTIONS)[number] | "otro", string>,
) => (reason && Object.hasOwn(t, reason) && (t as Record<string, string>)[reason]) || t.otro;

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
  /** Escala k del freno por candidato; sin ella no hay freno. */
  priceScale?: number | null;
  /** Votos pagados de verdad que ya tiene cada candidato (se suman a los de práctica). */
  candidatePaid?: Record<string, number>;
};

/** P del freno en práctica: los pagados de verdad más los de práctica de ese candidato. */
const practiceCandidatePaid = (ledger: PracticeVote[], candidate: string, rules: PracticeRules) =>
  (rules.candidatePaid?.[candidate] ?? 0)
  + ledger.filter((v) => v.candidate === candidate && v.kind === "paid" && !v.replaced).length;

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
    const cost = paidVoteCostDrops(number, practiceCandidatePaid(ledger, req.candidate, rules), rules.costUnit,
      rules.priceScale);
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
    next_cost_by_candidate: Object.fromEntries(rules.candidates.map((c) => [
      c, free ? paidVoteCostDrops(paid + 2, practiceCandidatePaid(ledger, c, rules), rules.costUnit, rules.priceScale) : 0,
    ])),
    season,
    free_vote: free
      ? { candidate: free.candidate, cast_at: free.at, can_move_at: free.at + rules.cooldownSeconds }
      : null,
    by_candidate: [...by.values()].sort((a, b) => b.votes - a.votes || a.candidate.localeCompare(b.candidate)),
    cost_unit: rules.costUnit,
    move_cooldown_seconds: rules.cooldownSeconds,
    price_scale: rules.priceScale ?? null,
  };
}

/**
 * La tabla con los votos de práctica sumados encima de los de verdad. Como en
 * el lector, el orden sale solo de los votos gratis, uno por wallet; los
 * Empujones van aparte. En empate se conserva el orden que traía la tabla.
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
      votes: r.votes + free,
      free_votes: (r.free_votes ?? r.votes) + free,
      paid_votes: (r.paid_votes ?? 0) + mine.length - free,
      fans: r.fans + free,
      first_vote: r.first_vote ?? (free ? Math.min(...mine.filter((v) => v.kind === "free").map((v) => v.at)) : null),
    };
  });
  return merged
    .map((r, i) => ({ r, i }))
    .sort((a, b) => b.r.votes - a.r.votes || a.i - b.i)
    .map(({ r }, i) => ({ ...r, position: i + 1 }));
}
