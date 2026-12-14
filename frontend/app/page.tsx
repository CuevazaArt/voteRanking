import Link from "next/link";
import type { CSSProperties } from "react";
import CelebrationDemo from "@/components/CelebrationDemo";
import DemoNotice from "@/components/DemoNotice";
import ParadigmNote from "@/components/ParadigmNote";
import SearchBox from "@/components/SearchBox";
import TimelineChart from "@/components/TimelineChart";
import TrendCard from "@/components/TrendCard";
import { fetchConfig, fetchRankings, fetchTimeline, fetchTrends } from "@/lib/api";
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
  const [trends, rankings, config, timeline] = await Promise.all([
    fetchTrends(7, 6), fetchRankings(), fetchConfig(), fetchTimeline(),
  ]);
  const demo = trends.demo || rankings.demo;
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

      <section id="tendencias" aria-labelledby="tendencias-titulo">
        <h2 id="tendencias-titulo">Tendencias de la semana</h2>
        <p className="summary">Los rankings con más votos en los últimos 7 días, su podio de hoy y quién va subiendo.</p>
        <div className="trends">
          {trends.data.rankings.map((t, i) => <TrendCard key={`${t.community}/${t.ranking}`} trend={t} rank={i + 1} />)}
        </div>
      </section>

      <section id="rankings" aria-labelledby="rankings-titulo">
        <h2 id="rankings-titulo">Todos los rankings</h2>
        {byCommunity(rankings.data).map(([slug, group]) => (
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
