// Lo que ganó un fan con el voto que acaba de dar (docs/MOMENTO_DEL_FAN.md,
// punto 41 de la revisión de la alpha): se compara su estantería de antes con
// la de después. Lógica pura: no pide nada ni dibuja.
//
// Nunca dice "no ganaste": si ninguna pieza subió de etapa, enseña la que
// quedó más cerca de crecer.
import { esLaUltima } from "./dibujos.ts";
import { laMasCercana, pistaDe, type IdDePieza, type Misiones, type Pieza, type Pista, type SelloDeRanking } from "./index.ts";

/** Una pieza que subió de etapa con este voto. */
export type Subida = { piece: IdDePieza; de: number; a: number; next: Pieza["next"] };
/** La pieza que quedó más cerca de crecer, cuando ninguna subió. */
export type Avance = { piece: IdDePieza; stage: number; next: NonNullable<Pieza["next"]>; antes: number; ahora: number };
export type Premio = {
  /** Las que subieron: primero las terminadas, luego las que llegaron más alto. Tres a lo más. */
  subieron: Subida[];
  /** Cuántas subieron en total, por si fueron más de tres. */
  cuantas: number;
  avance: Avance | null;
  /** El sello del ranking, si este fue su primer voto ahí. */
  sello: SelloDeRanking | null;
  /** Alguna pieza llegó a su última etapa: la celebración sube de nivel. */
  completo: boolean;
};

const A_LA_VISTA = 3;
/** Margen para reconocer una etapa recién ganada cuando no hay con qué comparar (milisegundos). */
const RECIENTE = 10 * 60_000;

/**
 * `antes`: la estantería al abrir la hoja del voto, o null si no se pudo leer.
 * Sin ella, una etapa cuenta como ganada ahora si su fecha es de hace minutos
 * (`desde`: cuándo se firmó el voto).
 */
export function premioDelVoto(
  antes: Misiones | null, despues: Misiones, donde: { community: string; ranking: string }, desde = Date.now(),
): Premio {
  if (despues.banned) return { subieron: [], cuantas: 0, avance: null, sello: null, completo: false };
  const previa = new Map((antes?.pieces ?? []).map((p) => [p.piece, p]));
  const subieron: Subida[] = [];
  for (const p of despues.pieces) {
    const de = antes
      ? previa.get(p.piece)?.stage ?? 0
      // Sin la de antes: lo que dice la fecha de cada etapa.
      : Math.max(0, ...p.reached.filter((r) => Date.parse(r.at) < desde - RECIENTE).map((r) => r.stage));
    if (p.stage > de) subieron.push({ piece: p.piece, de, a: p.stage, next: p.next });
  }
  // Primero las que se terminaron; luego las que más crecieron de un golpe.
  subieron.sort((x, y) => Number(esLaUltima(y.piece, y.a)) - Number(esLaUltima(x.piece, x.a)) || (y.a - y.de) - (x.a - x.de) || y.a - x.a);

  let avance: Avance | null = null;
  if (!subieron.length) {
    // La que recibió pasos con este voto y quedó más cerca; sin eso, la más cercana de todas.
    const movidas = despues.pieces.filter((p) => p.state === "open" && p.next && p.steps > (previa.get(p.piece)?.steps ?? Infinity));
    const p = laMasCercana(movidas) ?? movidas[0] ?? laMasCercana(despues.pieces);
    if (p?.next) avance = { piece: p.piece, stage: p.stage, next: p.next, antes: previa.get(p.piece)?.steps ?? p.steps, ahora: p.steps };
  }

  const aqui = (s: SelloDeRanking) => s.community === donde.community && s.ranking === donde.ranking;
  const nuevo = despues.stamps.find(aqui) ?? null;
  const sello = nuevo && (antes ? !antes.stamps.some(aqui) : nuevo.votes === 1 && Date.parse(nuevo.first_vote) >= desde - RECIENTE) ? nuevo : null;

  return {
    subieron: subieron.slice(0, A_LA_VISTA), cuantas: subieron.length, avance, sello,
    completo: subieron.some((s) => esLaUltima(s.piece, s.a)),
  };
}

/** ¿Hay algo que enseñar? */
export const hayPremio = (p: Premio | null): p is Premio => Boolean(p && (p.subieron.length || p.avance || p.sello));

/** Qué tan cerca quedó de cambiar la pieza que avanzó, sin números. Si apenas se movió: lejos. */
export const pistaDelAvance = (a: Avance): Pista =>
  pistaDe({ piece: a.piece, steps: a.ahora, stage: a.stage, next: a.next, state: "open" }) ?? "lejos";
