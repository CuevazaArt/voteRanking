// Clean Count (docs/CLEAN_COUNT.md): lo que manda el lector y las cuentas
// pequeñas que no dependen de React (se prueban en cleanCount.test.ts).

/** Las mañas de la galería, en su orden. Cada caso publicado dice cuál fue. */
export const MANAS = ["crowd", "choir", "cardboard"] as const;
export type Mana = (typeof MANAS)[number];

/** Lo que un fan puede señalar de un tema: siempre de la lista, nunca un nombre. */
export const MOTIVOS = ["burst", "new_wallets", "asked", "other"] as const;
export type Motivo = (typeof MOTIVOS)[number];

export const CLEAN_COUNT = "/clean-count";
export const rutaDelCaso = (id: number) => `${CLEAN_COUNT}/${id}`;

type Candidato = { candidate: string; name: string; votes: number };
export type TemaDelCaso = { topic: string; title: string; votes: number; candidates: Candidato[] };
export type Caso = {
  id: number; trick: Mana; wallets: number; votes: number; topics: TemaDelCaso[];
  invited_at: string; closed_at: string; comes_down_at: string;
};
export type Correccion = { id: number; at: string; wallets: number; votes: number; days: number };
export type Tablero = {
  enabled: true; season: { number: number; ends_at: string };
  counted: number; removed: number; given_back: number;
  cases: Caso[]; corrections: Correccion[];
};
/** La página de un caso. Corregido del todo, solo quedan `id` y sus correcciones. */
export type PaginaDelCaso = Partial<Caso> & Pick<Caso, "id" | "wallets" | "votes" | "topics"> & {
  shown: string[]; some_not_shown: boolean; corrections: Correccion[];
};

export type Permiso = {
  can: boolean; why: "age" | "votes" | "used" | null; since: string | null;
  left: number; per_week: number; min_age_days: number;
};
export type EstadoDeSenal = "checking" | "confirmed" | "not_proven";
export type MiSenal = {
  topic: string; title: string; kind: Motivo; created_at: string; status: EstadoDeSenal; answered_at: string | null; case_id: number | null;
};
/** Cómo está la propia cuenta. Solo la lee su dueño. */
export type MiEstado = {
  enabled: true;
  votes: { counted: number; not_counted: { reason: string | null; votes: number }[] };
  allowance: Permiso; signals: MiSenal[]; seals: { season: number; earned_at: string }[];
};

/** Un caso como lo ve el equipo (GET sanctions, `clean_count.cases`). */
export type CasoDelEquipo = {
  id: number; funder: string | null; opened_at: string; ends_at: string; one_vote_at: string | null; banned_at: string | null;
  published_at: string | null; trick: Mana | null; wallets: number; addresses: string[]; not_shown: number; newcomers: string[];
  again: number; counted: number; boosts: number; boost_drops: number; topics: TemaDelCaso[];
};
export type CasosDelEquipo = { enabled: false } | { enabled: true; season_ends_at: string; cases: CasoDelEquipo[] };
export type SenalesDeFans = {
  enabled: boolean;
  topics: { topic: string; title: string; people: number; signals: number; kinds: Partial<Record<Motivo, number>>; first_at: string; last_at: string }[];
};

export type Paso = "unVoto" | "expulsar" | "publicar" | "error";

/** Qué puede decidir el admin en un caso, en su orden. Lo que ya pasó no se ofrece otra vez. */
export function pasosDe(c: Pick<CasoDelEquipo, "one_vote_at" | "banned_at" | "published_at" | "topics">): Paso[] {
  if (c.published_at) return ["error"];
  if (c.banned_at) return c.topics.length ? ["publicar", "error"] : ["error"];
  return c.one_vote_at ? ["expulsar", "error"] : ["unVoto", "expulsar", "error"];
}

/** Los motivos que más se repiten primero; los de igual cuenta, en el orden de la lista. */
export const motivosDe = (kinds: Partial<Record<Motivo, number>>) =>
  MOTIVOS.filter((m) => kinds[m]).map((m) => [m, kinds[m] ?? 0] as const).sort((a, b) => b[1] - a[1]);

/**
 * Dónde cae cada máscara en el dibujo del caso: de la figura hacia los lados,
 * en dos hileras. Un grupo grande enseña hasta `tope`; el número lo dice el texto.
 */
export function caida(wallets: number, tope = 16): { x: number; y: number; giro: number }[] {
  const n = Math.max(1, Math.min(wallets, tope));
  return Array.from({ length: n }, (_, i) => {
    const lado = i % 2 ? 1 : -1;
    const k = Math.floor(i / 2);
    const fila = k % 2;
    return { x: lado * (62 + Math.floor(k / 2) * 46 + fila * 21), y: fila * 34, giro: ((i * 47) % 70) - 35 };
  });
}
