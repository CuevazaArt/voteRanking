import type { CSSProperties } from "react";
import Banderines from "@/components/Banderines";
import CelebrationDemo from "@/components/CelebrationDemo";
import DemoNotice from "@/components/DemoNotice";
import GrandRanking from "@/components/GrandRanking";
import { Enlace } from "@/components/Idioma";
import ParadigmNote from "@/components/ParadigmNote";
import SearchBox from "@/components/SearchBox";
import Teatro from "@/components/Teatro";
import TimelineChart from "@/components/TimelineChart";
import TrendCarousel from "@/components/TrendCarousel";
import { fetchConfig, fetchHistory, fetchHome, fetchRanking, fetchRankings, fetchTimeline, fetchTrends } from "@/lib/api";
import { daysLeft, lastDay, pretty } from "@/lib/explorer";
import { textos } from "@/lib/i18n";
import { colorFor, PALETTE } from "@/lib/palette";
import { deTendencias } from "@/lib/siguiente";
import { armaDisputa, disputaDeEjemplo, EJEMPLO_DE_PORTADA, preferida, type Disputa } from "@/lib/teatro/disputa";
import type { RankingSummary, Trend } from "@/lib/types";

export const revalidate = 15;

/** Los rankings por comunidad, cada general con sus dimensiones al lado. */
function byCommunity(rankings: RankingSummary[]) {
  const groups = new Map<string, { name: string; generals: RankingSummary[]; dims: RankingSummary[] }>();
  for (const r of rankings) {
    const g = groups.get(r.community) ?? { name: r.community_name ?? pretty(r.community), generals: [], dims: [] };
    (r.general ? g.dims : g.generals).push(r);
    groups.set(r.community, g);
  }
  return [...groups.entries()];
}

const href = (community: string, ranking: string) =>
  `/r/${encodeURIComponent(community)}/${encodeURIComponent(ranking)}`;

// El teatro: la disputa más reñida de la semana (lib/teatro/disputa.ts). Solo
// pide la tabla y la historia de ese ranking; si algo no llega, no hay teatro.
async function disputaDeLaSemana(lista: Trend[], demo: boolean, lang: string): Promise<Disputa | null> {
  const trend = preferida(lista);
  if (!trend) return null;
  const [filas, history] = await Promise.all([
    fetchRanking(trend.community, trend.ranking, "today", undefined, lang),
    fetchHistory(trend.community, trend.ranking, undefined, lang),
  ]);
  // No se mezclan datos reales con los de muestra.
  if (filas.demo !== demo || history.demo !== demo) return null;
  return armaDisputa({ trend, filas: filas.data, history: history.data }, Math.floor(Date.now() / 1000), colorFor, PALETTE);
}

// Mientras no haya una disputa de verdad, el escenario estrena con un ejemplo
// rotulado como tal: dos rivales del catálogo fundador separados por muy pocos
// votos (votos inventados). Los nombres van traducidos si el ranking existe.
async function disputaDeMuestraParaPortada(rankings: RankingSummary[], demo: boolean, lang: string) {
  const e = EJEMPLO_DE_PORTADA;
  const existe = !demo ? rankings.find((r) => r.community === e.community && r.ranking === e.ranking) : undefined;
  let nombres: Map<string, string> | undefined;
  if (existe) {
    const filas = await fetchRanking(e.community, e.ranking, "today", undefined, lang);
    if (!filas.demo) nombres = new Map(filas.data.flatMap((f) => (f.name ? [[f.candidate, f.name] as [string, string]] : [])));
  }
  const cierre = new Date().toISOString().slice(0, 10);
  return { disputa: disputaDeEjemplo({ cierre, titulo: existe?.title, nombres }), enlaza: Boolean(existe) };
}

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const t = textos(lang);
  const PORTADA = t.portada;
  const [home, trends, rankings, config, timeline] = await Promise.all([
    fetchHome(lang), fetchTrends(7, 6, lang), fetchRankings(lang), fetchConfig(), fetchTimeline(lang),
  ]);
  const demo = home.demo || trends.demo || rankings.demo;
  // El ranking general tiene su lugar arriba; no se repite en la lista de abajo.
  const general = home.data;
  const listed = rankings.data.filter((r) => !(r.community === general.community && r.ranking === general.ranking));
  const paradigm = config.data.paradigm;
  const current = trends.data.rankings.find((t) => t.season && t.season_ends_at);
  const left = daysLeft(current?.season_ends_at);
  const real = await disputaDeLaSemana(trends.data.rankings, trends.demo, lang);
  const ejemplo = real ? null : await disputaDeMuestraParaPortada(rankings.data, rankings.demo, lang);
  const disputa = real ?? ejemplo?.disputa ?? null;
  return (
    <>
      <section className="hero" aria-labelledby="titulo">
        <Banderines />
        <h1 id="titulo">{PORTADA.inicio.titulo}</h1>
        {disputa && <Teatro disputa={disputa} grande enlazaEjemplo={Boolean(ejemplo?.enlaza)} />}
        <p className="lead">{PORTADA.inicio.entrada}</p>
        <SearchBox big />
        {current?.season && current.season_ends_at && left !== null && (
          <p className="season-banner">
            <span aria-hidden="true">🎉</span>{" "}
            {PORTADA.temporada(current.season, lastDay(current.season_ends_at, t.localidad), left)}
          </p>
        )}
      </section>

      <DemoNotice show={demo} />

      {general.ranking && (
        <GrandRanking
          home={general}
          projectAccount={config.data.project_account}
          costUnit={config.data.cost_unit_drops}
          cooldownSeconds={config.data.move_cooldown_seconds ?? 7 * 86400}
          maxPaid={config.data.paradigm?.max_paid_votes ?? 10}
          siguientes={trends.demo && !home.demo ? [] : deTendencias(trends.data.rankings)}
        />
      )}

      <section id="tendencias" aria-labelledby="tendencias-titulo">
        <h2 id="tendencias-titulo">{PORTADA.tendencias.titulo}</h2>
        <p className="summary">{PORTADA.tendencias.resumen}</p>
        <TrendCarousel trends={trends.data.rankings} />
      </section>

      <section id="rankings" aria-labelledby="rankings-titulo">
        <h2 id="rankings-titulo">{PORTADA.rankings.titulo}</h2>
        {byCommunity(listed).map(([slug, group]) => (
          <section key={slug} className="community" aria-labelledby={`comunidad-${slug}`}
                   style={{ "--accent": colorFor(slug) } as CSSProperties}>
            <h3 id={`comunidad-${slug}`}>{group.name}</h3>
            <ul className="tiles">
              {group.generals.map((r) => (
                <li key={r.ranking} className="tile">
                  <Enlace href={href(r.community, r.ranking)} className="tile-link">
                    <span className="tile-title">{r.title ?? pretty(r.ranking)}</span>
                    <span className="tile-meta">{PORTADA.rankings.votos(r.votes, r.alltime_votes)}</span>
                  </Enlace>
                  {group.dims.some((d) => d.general === r.ranking) && (
                    <ul className="chips" aria-label={PORTADA.rankings.dimensiones(r.title ?? pretty(r.ranking))}>
                      {group.dims.filter((d) => d.general === r.ranking).map((d) => (
                        <li key={d.ranking}>
                          <Enlace href={href(d.community, d.ranking)} className="chip">
                            {d.dimension_name ?? pretty(d.ranking)}
                          </Enlace>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
              {group.dims.filter((d) => !group.generals.some((g) => g.ranking === d.general)).map((d) => (
                <li key={d.ranking} className="tile">
                  <Enlace href={href(d.community, d.ranking)} className="tile-link">
                    <span className="tile-title">{d.title ?? pretty(d.ranking)}</span>
                    <span className="tile-meta">{PORTADA.rankings.votos(d.votes)}</span>
                  </Enlace>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <p><Enlace href="/network" className="button-link">{PORTADA.rankings.red}</Enlace></p>
      </section>

      <section className="card" aria-labelledby="pulso-titulo">
        <h2 id="pulso-titulo">{PORTADA.pulso.titulo}</h2>
        <p className="summary">{PORTADA.pulso.resumen}</p>
        <TimelineChart votes={timeline.data} />
      </section>

      <section className="card" aria-labelledby="fiesta-titulo">
        <h2 id="fiesta-titulo">{PORTADA.fiesta.titulo}</h2>
        <p>{PORTADA.fiesta.texto}</p>
        <CelebrationDemo />
        <ParadigmNote paradigm={paradigm} />
      </section>
    </>
  );
}
