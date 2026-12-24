// Qué disputa sale en el escenario de la portada y de la bienvenida de la alpha.
//
// Primero la más reñida de la semana (lib/teatro/disputa.ts), con su tabla y su
// historia. Si no hay una de verdad, el escenario estrena con un ejemplo
// rotulado como tal: dos rivales del catálogo fundador separados por muy pocos
// votos (votos inventados). Los nombres van traducidos si el tema existe, y
// solo entonces los botones llevan a votar.
import { fetchHistory, fetchRanking } from "@/lib/api";
import { colorFor, PALETTE } from "@/lib/palette";
import { armaDisputa, disputaDeEjemplo, EJEMPLO_DE_PORTADA, preferida, type Disputa } from "@/lib/teatro/disputa";
import type { Loaded, TopicSummary, Trends } from "@/lib/types";

async function disputaDeLaSemana(trends: Loaded<Trends>, lang: string): Promise<Disputa | null> {
  const trend = preferida(trends.data.topics);
  if (!trend) return null;
  const [filas, history] = await Promise.all([
    fetchRanking(trend.galaxy, trend.topic, "today", undefined, lang),
    fetchHistory(trend.galaxy, trend.topic, undefined, lang),
  ]);
  // No se mezclan datos reales con los de muestra.
  if (filas.demo !== trends.demo || history.demo !== trends.demo) return null;
  return armaDisputa({ trend, filas: filas.data, history: history.data }, Math.floor(Date.now() / 1000), colorFor, PALETTE);
}

async function ejemplo(topics: Loaded<TopicSummary[]>, lang: string) {
  const e = EJEMPLO_DE_PORTADA;
  const existe = topics.demo ? undefined : topics.data.find((r) => r.galaxy === e.galaxy && r.topic === e.topic);
  let nombres: Map<string, string> | undefined;
  if (existe) {
    const filas = await fetchRanking(e.galaxy, e.topic, "today", undefined, lang);
    if (!filas.demo) nombres = new Map(filas.data.flatMap((f) => (f.name ? [[f.candidate, f.name] as [string, string]] : [])));
  }
  const cierre = new Date().toISOString().slice(0, 10);
  return { disputa: disputaDeEjemplo({ cierre, titulo: existe?.title, nombres }), enlazaEjemplo: Boolean(existe) };
}

/** La disputa del escenario: la real de la semana o, si no hay, el ejemplo. */
export async function disputaParaEscenario(
  trends: Loaded<Trends>, topics: Loaded<TopicSummary[]>, lang: string,
): Promise<{ disputa: Disputa; enlazaEjemplo: boolean }> {
  const real = await disputaDeLaSemana(trends, lang);
  return real ? { disputa: real, enlazaEjemplo: false } : ejemplo(topics, lang);
}
