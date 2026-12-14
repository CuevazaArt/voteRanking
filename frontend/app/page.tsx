import Link from "next/link";
import type { CSSProperties } from "react";
import CelebrationDemo from "@/components/CelebrationDemo";
import DemoNotice from "@/components/DemoNotice";
import GrandRanking from "@/components/GrandRanking";
import ParadigmNote from "@/components/ParadigmNote";
import SearchBox from "@/components/SearchBox";
import TimelineChart from "@/components/TimelineChart";
import TrendCarousel from "@/components/TrendCarousel";
import { fetchConfig, fetchHome, fetchRankings, fetchTimeline, fetchTrends } from "@/lib/api";
import { daysLeft, lastDay, plural, pretty } from "@/lib/explorer";
import { colorFor } from "@/lib/palette";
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

export default async function Home() {
  const [home, trends, rankings, config, timeline] = await Promise.all([
    fetchHome(), fetchTrends(7, 6), fetchRankings(), fetchConfig(), fetchTimeline(),
  ]);
  const demo = home.demo || trends.demo || rankings.demo;
  // El ranking general tiene su lugar arriba; no se repite en la lista de abajo.
  const general = home.data;
  const listed = rankings.data.filter((r) => !(r.community === general.community && r.ranking === general.ranking));
  const paradigm = config.data.paradigm;
  const current = trends.data.rankings.find((t) => t.season && t.season_ends_at);
  const left = daysLeft(current?.season_ends_at);
  return (
    <>
      <section className="hero" aria-labelledby="titulo">
        <h1 id="titulo">Los Óscar de los fans</h1>
        <p className="lead">
          Públicos, abiertos y para siempre. Las comunidades votan el orden de lo que aman y cada voto queda
          en la cadena. Explora sin wallet; la wallet solo hace falta para votar.
        </p>
        <SearchBox big />
        {current?.season_ends_at && left !== null && (
          <p className="season-banner">
            <span aria-hidden="true">🎉</span> Temporada {current.season} en curso, hasta el{" "}
            {lastDay(current.season_ends_at)}. Quedan {plural(left, "día", "días")}.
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
        />
      )}

      <section id="tendencias" aria-labelledby="tendencias-titulo">
        <h2 id="tendencias-titulo">Lo que está en tendencia</h2>
        <p className="summary">Los rankings más vivos de los últimos días: cuentan más los votos recientes y los fans distintos.</p>
        <TrendCarousel trends={trends.data.rankings} />
      </section>

      <section id="rankings" aria-labelledby="rankings-titulo">
        <h2 id="rankings-titulo">Todos los rankings</h2>
        {byCommunity(listed).map(([slug, group]) => (
          <section key={slug} className="community" aria-labelledby={`comunidad-${slug}`}
                   style={{ "--accent": colorFor(slug) } as CSSProperties}>
            <h3 id={`comunidad-${slug}`}>{group.name}</h3>
            <ul className="tiles">
              {group.generals.map((r) => (
                <li key={r.ranking} className="tile">
                  <Link href={href(r.community, r.ranking)} className="tile-link">
                    <span className="tile-title">{r.title ?? pretty(r.ranking)}</span>
                    <span className="tile-meta">
                      {plural(r.votes, "voto", "votos")} hoy
                      {r.alltime_votes !== undefined && ` · ${plural(r.alltime_votes, "voto", "votos")} en total`}
                    </span>
                  </Link>
                  {group.dims.some((d) => d.general === r.ranking) && (
                    <ul className="chips" aria-label={`Dimensiones de ${r.title ?? pretty(r.ranking)}`}>
                      {group.dims.filter((d) => d.general === r.ranking).map((d) => (
                        <li key={d.ranking}>
                          <Link href={href(d.community, d.ranking)} className="chip">
                            {d.dimension_name ?? pretty(d.ranking)}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
              {group.dims.filter((d) => !group.generals.some((g) => g.ranking === d.general)).map((d) => (
                <li key={d.ranking} className="tile">
                  <Link href={href(d.community, d.ranking)} className="tile-link">
                    <span className="tile-title">{d.title ?? pretty(d.ranking)}</span>
                    <span className="tile-meta">{plural(d.votes, "voto", "votos")} hoy</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <p><Link href="/red" className="button-link">Explorar la red completa</Link></p>
      </section>

      <section className="card" aria-labelledby="pulso-titulo">
        <h2 id="pulso-titulo">El pulso de los votos</h2>
        <p className="summary">Cada punto es un voto vigente: una fila por ranking, un color por candidato.</p>
        <TimelineChart votes={timeline.data} />
      </section>

      <section className="card" aria-labelledby="fiesta-titulo">
        <h2 id="fiesta-titulo">Prueba la fiesta</h2>
        <p>Así se celebra un voto. Puedes apagar la fanfarria; si tu sistema pide reducir movimiento, no hay papel picado.</p>
        <CelebrationDemo />
        <ParadigmNote paradigm={paradigm} />
      </section>
    </>
  );
}
