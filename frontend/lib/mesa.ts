// Lo que hace falta para votar en un tema fuera de su página: la hoja de la
// barra (docs/ACCESO_RAPIDO.md) lo pide al abrirse. Son las mismas reglas que la
// página del tema (app/[lang]/topic/[topic]/page.tsx). Se prueba en mesa.test.ts.
import type { ReglasDelTema } from "../components/useVotar.ts";
import { hermanosDelTema } from "./familia.ts";
import { temporadaAbierta } from "./misVotos.ts";
import { siguientes, type Sugerencia } from "./siguiente.ts";
import type { Config, RankingRow, TopicInfo, Trends } from "./types.ts";

/** Lo que duran la temporada y el tope de votos si el lector no lo dice. */
const SEMANA = 7 * 86_400;

export type Mesa = ReglasDelTema & {
  title: string;
  season: number;
  seasonEndsAt: string | null;
  projectAccount: string;
  /** A dónde invitar después de votar: las demás regiones y dimensiones, y lo que más se mueve. */
  invitaciones: Sugerencia[];
};

/** La mesa de un tema, o null si ahora no se vota ahí: archivado, agrupa a otros o entre temporadas. */
export function armarMesa({ info, rows, config, tendencias = [], lang, textos, ahora }: {
  info: TopicInfo; rows: RankingRow[]; config: Config; tendencias?: Trends["topics"]; lang: string;
  textos: Parameters<typeof hermanosDelTema>[2]; ahora: number;
}): Mesa | null {
  const temporada = info.status === "archived" || info.is_group ? null : temporadaAbierta(info.seasons, ahora);
  if (!temporada || !rows.length) return null;
  const { galaxy, topic, title } = info;
  return {
    galaxy, topic, title, rows,
    season: temporada.number, seasonEndsAt: temporada.ends_at ?? null,
    projectAccount: config.project_account,
    costUnit: info.cost_unit ?? config.cost_unit_drops,
    priceScale: info.price_scale !== undefined ? info.price_scale : config.paradigm?.candidate_price_scale,
    cooldownSeconds: info.move_cooldown_seconds ?? config.move_cooldown_seconds ?? SEMANA,
    maxPaid: info.max_paid_votes ?? config.paradigm?.max_paid_votes ?? 10,
    invitaciones: siguientes({ galaxy, topic }, hermanosDelTema(info, lang, textos), tendencias),
  };
}
