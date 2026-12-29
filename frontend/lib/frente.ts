// Los temas que van al frente y cuál abre la portada (docs/PORTADA.md, sección 0).
//
// Los ocho se eligieron el 26 de diciembre de 2026 para los primeros invitados,
// que son gente de XRPL. El 28 de diciembre se decidió que el tema de frases
// cripto no va al frente y que el frente lleva los temas más afines a las
// comunidades donde empieza la difusión: gente técnica de XRPL. Por eso van
// primero el consenso, la criptografía y los sustos de quien usa una wallet, y
// después el oficio de programar. Los demás siguen abiertos, más abajo, con
// sus votos.
// La lista se cambia aquí y en ningún otro lado: la portada, su teatro, la
// bienvenida de la alpha y la hoja de "elige un tema" salen de ella. Son los
// nombres cortos de los temas, y el orden cuenta: es el de la página y el que
// desempata cuál abre.
//
// Lógica pura, sin React, con prueba (frente.test.ts).
import type { TodosLosCandidatos, TopicSummary } from "./types.ts";

export const TEMAS_AL_FRENTE: readonly string[] = [
  "best-consensus",
  "most-elegant-crypto-idea",
  "worst-crypto-nightmare",
  "most-fearsome-bug",
  "best-programming-language",
  "best-data-structure",
  "most-beautiful-algorithm",
  "tabs-or-spaces",
];

/** Los que están en la lista van primero y en su orden; los demás quedan como venían. */
export function frentePrimero<T>(temas: readonly T[], nombre: (t: T) => string, lista = TEMAS_AL_FRENTE): { frente: T[]; resto: T[] } {
  const frente = lista.flatMap((slug) => temas.filter((t) => nombre(t) === slug));
  const puestos = new Set(frente);
  return { frente, resto: temas.filter((t) => !puestos.has(t)) };
}

/**
 * El tema que abre la portada: de los del frente que se pueden votar, el que
 * lleva más votos en la temporada. Con los mismos votos, el primero de la
 * lista. Si no hay ninguno del frente, el más votado de los que haya.
 */
export function temaQueAbre(topics: readonly TopicSummary[], lista = TEMAS_AL_FRENTE): TopicSummary | null {
  const sePuede = topics.filter((t) => t.status !== "archived" && !t.is_group && t.season !== null);
  const { frente, resto } = frentePrimero(sePuede, (t) => t.topic, lista);
  const deDonde = frente.length ? frente : resto;
  return deDonde.reduce<TopicSummary | null>((mejor, t) => (!mejor || t.votes > mejor.votes ? t : mejor), null);
}

/** Quién va arriba en un tema: nadie todavía, uno solo o varios empatados. */
export type Cima = { votos: number; quienes: { id: string; nombre: string }[] };

export function cimaDe(filas: readonly { candidate: string; name?: string; votes: number }[]): Cima {
  const votos = Math.max(0, ...filas.map((f) => f.votes));
  return { votos, quienes: votos > 0 ? filas.filter((f) => f.votes === votos).map((f) => ({ id: f.candidate, nombre: f.name ?? f.candidate })) : [] };
}

/** Los candidatos de un tema con sus votos de hoy. null: el lector no los dio. */
export const candidatosDe = (todos: TodosLosCandidatos | null, topic: string) =>
  todos?.topics.find((t) => t.topic === topic)?.candidates ?? null;
