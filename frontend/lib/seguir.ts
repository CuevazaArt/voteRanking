// El toque "Sigo con…" (docs/SEGUIR_UN_TEMA.md): el fan vuelve a un tema y dice que
// sigue con su favorito. No se firma, no es un voto y solo lo ve su dueño. Qué cuenta
// lo decide el lector (indexer/.../follows.py); aquí, lo que se prueba sin navegador.
import type { IdDePieza } from "./misiones/index.ts";

/** Cómo va la semana: cuántos temas cuentan ya, de cuántos, y cuándo empieza otra. */
export type Semana = { counted: number; limit: number; week_ends_at: string };

/** Lo que cambió en el tema desde que el fan lo siguió por última vez. Todo es público. */
export type Novedades = {
  since: string;
  /** El lugar de su favorito; los empatados comparten el mismo. */
  place: { was: number; is: number } | null;
  /** A quién le llegaron más votos. */
  gained: { candidate: string; name: string | null; votes: number } | null;
  messages: number;
};

/** Lo que contesta el lector en account/follows?topic= y al tocar. */
export type TemaSeguido = Semana & {
  topic: string;
  favorite: { candidate: string; name: string | null } | null;
  /** Esta semana ya cuenta: votó, movió su voto, escribió o tocó. */
  followed: boolean;
  news: Novedades | null;
};
export type AlSeguir = TemaSeguido & { added: boolean; grew: IdDePieza[] };

/** En qué va la tarjeta. Sin voto puesto no hay a quién seguir, y no sale. */
export type Fase = "nada" | "preguntar" | "cuenta" | "llena";
export function faseDe(t: Pick<TemaSeguido, "favorite" | "followed" | "counted" | "limit">): Fase {
  if (!t.favorite) return "nada";
  if (t.followed) return "cuenta";
  return t.counted >= t.limit ? "llena" : "preguntar";
}

/** Un renglón de lo que cambió. */
export type Renglon =
  | { tipo: "subio" | "bajo"; de: number; a: number }
  | { tipo: "igual"; a: number }
  | { tipo: "recibio"; candidate: string; name: string | null; votos: number }
  | { tipo: "mensajes"; n: number };

/** Lo que cambió, en orden: primero su favorito, luego quién sumó más y los mensajes.
 * Si nadie se movió ni escribió, no hay renglones: que su favorito siga donde estaba no es noticia. */
export function renglones(n: Novedades | null): Renglon[] {
  if (!n) return [];
  const otros: Renglon[] = [
    ...(n.gained ? [{ tipo: "recibio" as const, candidate: n.gained.candidate, name: n.gained.name, votos: n.gained.votes }] : []),
    ...(n.messages > 0 ? [{ tipo: "mensajes" as const, n: n.messages }] : []),
  ];
  if (!n.place) return otros;
  const { was, is } = n.place;
  if (was !== is) return [{ tipo: is < was ? "subio" : "bajo", de: was, a: is }, ...otros];
  return otros.length ? [{ tipo: "igual", a: is }, ...otros] : [];
}
