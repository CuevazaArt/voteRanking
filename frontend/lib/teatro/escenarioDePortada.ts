// Qué tema sale en el escenario de la portada y de la bienvenida de la alpha:
// uno de verdad, con los votos que tenga. Lo elige lib/frente.ts.
//
// Los votos de todos los candidatos ya vienen en una sola lectura (`todos`).
// Solo si puede haber duelo se pide además la historia, para contar los días.
import { fetchHistory, fetchRanking } from "@/lib/api";
import { candidatosDe, temaQueAbre } from "@/lib/frente";
import { coloresDeTema, colorEn, PALETTE } from "@/lib/palette";
import { armaDisputa, type Disputa } from "@/lib/teatro/disputa";
import type { Loaded, TodosLosCandidatos, TopicSummary } from "@/lib/types";

/** null: el lector no contesta, o no hay ningún tema que contar. El teatro lo dice, sin inventar votos. */
export async function disputaParaEscenario(
  topics: Loaded<TopicSummary[]>, todos: TodosLosCandidatos | null, lang: string,
): Promise<Disputa | null> {
  const abre = topics.demo ? null : temaQueAbre(topics.data);
  if (!abre) return null;
  let filas = candidatosDe(todos, abre.topic);
  if (!filas) {
    const suya = await fetchRanking(abre.topic, "today", undefined, lang);
    if (suya.demo) return null;
    filas = suya.data;
  }
  const history = filas.filter((f) => f.votes > 0).length >= 2 ? await fetchHistory(abre.topic, undefined, lang) : null;
  const colores = coloresDeTema(filas.map((f) => f.candidate));
  return armaDisputa(
    { tema: { ...abre, title: abre.title ?? abre.topic }, filas, history: history && !history.demo ? history.data : null },
    Math.floor(Date.now() / 1000), (id) => colorEn(colores, id), PALETTE,
  );
}
