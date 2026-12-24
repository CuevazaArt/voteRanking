import type { CSSProperties } from "react";
import Frases, { SinPartir } from "@/components/Frases";
import Banderines from "@/components/Banderines";
import Bienvenida from "@/components/Bienvenida";
import CelebrationDemo from "@/components/CelebrationDemo";
import CierreDeTemporada from "@/components/CierreDeTemporada";
import DemoNotice from "@/components/DemoNotice";
import GrandRanking from "@/components/GrandRanking";
import { Enlace } from "@/components/Idioma";
import ParadigmNote from "@/components/ParadigmNote";
import PorGustos from "@/components/PorGustos";
import SearchBox from "@/components/SearchBox";
import Teatro from "@/components/Teatro";
import TimelineChart from "@/components/TimelineChart";
import TrendCarousel from "@/components/TrendCarousel";
import { fetchConfig, fetchHome, fetchRankings, fetchTimeline, fetchTrends } from "@/lib/api";
import { pretty } from "@/lib/explorer";
import { textos } from "@/lib/i18n";
import { colorFor } from "@/lib/palette";
import { deTendencias } from "@/lib/siguiente";
import { disputaParaEscenario } from "@/lib/teatro/escenarioDePortada";
import type { RankingSummary } from "@/lib/types";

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
  const { disputa, enlazaEjemplo } = await disputaParaEscenario(trends, rankings, lang);
  return (
    <>
      <section className="hero" aria-labelledby="titulo">
        <Banderines />
        <h1 id="titulo"><Frases texto={PORTADA.inicio.titulo} /></h1>
        <Teatro disputa={disputa} grande enlazaEjemplo={enlazaEjemplo} />
        {/* Pegada al teatro: es donde se mira primero, y el último día manda. */}
        {current?.season && <CierreDeTemporada endsAt={current.season_ends_at} season={current.season} conFecha className="season-banner" />}
        <p className="lead"><SinPartir texto={PORTADA.inicio.entrada} /></p>
        <SearchBox big />
      </section>

      <DemoNotice show={demo} />

      {/* Por qué votar, cómo se entra y qué es esto, antes de la mesa de votación (docs/BIENVENIDA.md). */}
      <Bienvenida t={t} destino={general.ranking ? "#votar-titulo" : "#rankings"} />

      {general.ranking && (
        <GrandRanking
          home={general}
          projectAccount={config.data.project_account}
          costUnit={config.data.cost_unit_drops}
          priceScale={config.data.paradigm?.candidate_price_scale}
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
        <PorGustos partes={byCommunity(listed).map(([slug, group]) => ({ tema: slug, nodo: (
          <section className="community" aria-labelledby={`comunidad-${slug}`}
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
        ) }))} />
        <p><Enlace href="/galaxy" className="button-link">{PORTADA.rankings.red}</Enlace> <Enlace href="/ribbon" className="button-link">{t.todos.enlace}</Enlace></p>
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
