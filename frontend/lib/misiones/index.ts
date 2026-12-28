// Las misiones coleccionistas (docs/MISIONES.md): lo que se puede probar sin
// navegador. El avance lo calcula el lector (indexer/.../missions.py); aquí
// solo se ordena para mostrarlo. Los números están en reglas.json, que es una
// copia de indexer/voteranking_indexer/misiones.json: se cambian allá y se
// copian (una prueba del lector exige que sean iguales).
import { esLaUltima } from "./dibujos.ts";
import REGLAS_JSON from "./reglas.json" with { type: "json" };
import { MISIONES, rutaDelTema } from "../rutas.ts";

export type Rama = "root" | "explore" | "back" | "community" | "return" | "ledger";
export type IdDePieza =
  | "evolve" | "arrive" | "complete" | "open" | "climb" | "repair" | "build" | "sculpt"
  | "distill" | "help" | "design" | "fill" | "cook" | "read";
export type Regla = { id: IdDePieza; branch: Rama; after: IdDePieza | null; stages: number[]; soon?: boolean };
export type Reglas = {
  topics_per_week: number; changes_per_week: number; arrive_weeks: number; complete_weeks: number; supports_per_round: number; steps_per_day: number; opens_at_stage: number;
  post_wait_hours: number; post_supporters: number; newcomer_days: number; reading_rest_minutes: number; party_days: number; pieces: Regla[];
};
export const REGLAS = REGLAS_JSON as unknown as Reglas;
export const PIEZAS: readonly IdDePieza[] = REGLAS.pieces.map((p) => p.id);
/** Las ramas, en el orden en que se muestran. La raíz va aparte. */
export const RAMAS = ["explore", "back", "community", "return", "ledger"] as const;

export type TemaDeMision = { galaxy: string; galaxy_name: string; topic: string; title: string };
export type Pieza = {
  piece: IdDePieza; branch: Rama; after: IdDePieza | null;
  steps: number;
  /** Pasos ganados que entran en los próximos días, por el tope diario. */
  waiting: number;
  /** Ya ganó su siguiente forma y espera su semana (docs/MISIONES.md, "El ritmo"). */
  ready?: boolean;
  state: "open" | "locked" | "soon";
  /** 0: todavía nada. De 1 en adelante: sus etapas, que no son las mismas en cada pieza (de 4 a 9). */
  stage: number;
  next: { stage: number; at: number; missing: number } | null;
  reached: { stage: number; at: string; topic: TemaDeMision | null }[];
};
export type SelloDeTema = TemaDeMision & {
  first_vote: string; last_vote: string; votes: number; candidate: string; name: string; season: number;
};
export type SelloDeTemporada = {
  season: number;
  /** El día en que cerró ("2027-03-01"): así se pide su imagen. */
  closed: string;
  ends_at: string; topics: number; votes: number;
  /** La etapa de cada pieza ese día. */
  shelf: Partial<Record<IdDePieza, number>>;
};
export type Misiones = {
  pieces: Pieza[];
  party: { starts_at: string; ends_at: string; on: boolean } | null;
  /** Cuándo cierra la temporada en curso: ese día llega el siguiente sello. */
  season_ends_at: string | null;
  stamps: SelloDeTema[];
  seasons: SelloDeTemporada[];
  banned: boolean;
};

export const reglaDe = (id: IdDePieza): Regla => REGLAS.pieces.find((p) => p.id === id)!;

/** Cuánto lleva hacia la siguiente etapa, de 0 a 1. */
export function parteDelCamino(p: Pick<Pieza, "piece" | "steps" | "stage" | "next">): number {
  if (!p.next) return esLaUltima(p.piece, p.stage) ? 1 : 0;
  const desde = p.stage ? reglaDe(p.piece).stages[p.stage - 1] : 0;
  return Math.max(0, Math.min(1, (p.steps - desde) / Math.max(1, p.next.at - desde)));
}

/** Las piezas de una rama, en el orden en que se abren. */
export const deLaRama = (piezas: readonly Pieza[], rama: Rama): Pieza[] => piezas.filter((p) => p.branch === rama);

/**
 * Qué tan cerca está de cambiar, sin números: la página no dice cuántos pasos
 * faltan ni cuántas etapas quedan (22 de diciembre de 2026: "debe ser
 * misterioso"). Sin pista: todavía no se mueve desde su último cambio.
 */
export type Pista = "lejos" | "medio" | "cerca";
export function pistaDe(p: Pick<Pieza, "piece" | "steps" | "stage" | "next" | "state">): Pista | null {
  if (!p.next || p.state !== "open") return null;
  const parte = parteDelCamino(p);
  if (p.next.missing <= 1 || parte >= 2 / 3) return "cerca";
  if (parte <= 0) return null;
  return parte >= 1 / 3 ? "medio" : "lejos";
}

/** ¿Llegó a su última etapa? */
export const terminada = (p: Pick<Pieza, "piece" | "stage">): boolean => p.stage > 0 && esLaUltima(p.piece, p.stage);

/** La estantería de muestra, para quien todavía no tiene la suya: todas en boceto, que es como empiezan. */
export function muestra(): Pieza[] {
  return REGLAS.pieces.map((r) => ({
    piece: r.id, branch: r.branch, after: r.after, waiting: 0, reached: [], next: null,
    state: r.soon ? "soon" : "open", stage: 1, steps: r.stages[0] ?? 0,
  }));
}

/** La pieza que está más cerca de crecer, para invitar a dar el siguiente paso. */
export function laMasCercana(piezas: readonly Pieza[]): Pieza | null {
  const abiertas = piezas.filter((p) => p.state === "open" && p.next && p.next.missing > 0);
  return abiertas.reduce<Pieza | null>((mejor, p) => (!mejor || p.next!.missing < mejor.next!.missing ? p : mejor), null);
}

// ---- Qué cambió desde la última visita. Se compara en este navegador. ----

export type Etapas = Partial<Record<IdDePieza, number>>;
export const etapas = (piezas: readonly Pieza[]): Etapas =>
  Object.fromEntries(piezas.filter((p) => p.stage > 0).map((p) => [p.piece, p.stage]));

export function leerEtapas(texto: string | null): Etapas | null {
  try {
    const v: unknown = JSON.parse(texto ?? "");
    if (!v || typeof v !== "object" || Array.isArray(v)) return null;
    return Object.fromEntries(Object.entries(v).filter(([k, n]) =>
      (PIEZAS as readonly string[]).includes(k) && Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 9));
  } catch {
    return null;
  }
}

/** Las piezas que subieron de etapa desde `antes`. En la primera visita no hay con qué comparar. */
export function crecieron(antes: Etapas | null, piezas: readonly Pieza[]): Pieza[] {
  return antes ? piezas.filter((p) => p.stage > (antes[p.piece] ?? 0)) : [];
}

// ---- Compartir ----

/** El tema que hizo llegar la pieza a su etapa de hoy. */
export const temaDe = (p: Pieza): TemaDeMision | null =>
  p.reached.find((r) => r.stage === p.stage)?.topic ?? null;

/**
 * A dónde lleva el enlace de una pieza: al tema que la hizo crecer, para
 * que quien llegue pueda votar ahí. Con el voto oculto no se nombra ningún
 * tema, porque diría dónde votó: lleva a la página de las misiones.
 * `piece` dice qué logro trajo la visita.
 */
export function destinoDeLaPieza(p: Pieza, oculto: boolean): string {
  const r = oculto ? null : temaDe(p);
  const pagina = r ? rutaDelTema(r.topic) : MISIONES;
  return `${pagina}?piece=${p.piece}`;
}

/** La tarjeta la dibuja el sitio con la sesión de su dueño: la dirección no lleva wallet ni apodo. */
export const tarjetaDeLaPieza = (id: IdDePieza, idioma: string): string =>
  `/api/forum/missions/${id}/image?lang=${idioma}`;
export const tarjetaDeLaEstanteria = (cierre: string, idioma: string): string =>
  `/api/forum/missions/shelf/image?season=${cierre}&lang=${idioma}`;

export const esPieza = (id: string): id is IdDePieza => (PIEZAS as readonly string[]).includes(id);
