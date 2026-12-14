import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import ChartFigure from "@/components/ChartFigure";
import DemoNotice from "@/components/DemoNotice";
import ParadigmNote from "@/components/ParadigmNote";
import PositionsChart from "@/components/PositionsChart";
import RadarChart from "@/components/RadarChart";
import RankingBars from "@/components/RankingBars";
import ViewTabs from "@/components/ViewTabs";
import VoteButton from "@/components/VoteButton";
import {
  fetchConfig, fetchHistory, fetchRadar, fetchRanking, fetchRankingInfo, voteCostDrops,
} from "@/lib/api";
import {
  daysLeft, describeRanking, displayName, formatDay, movement, parseSeason, parseView, plural,
  pretty, seasonRange,
} from "@/lib/explorer";
import { colorFor } from "@/lib/palette";
import type { RankingInfo, SeasonInfo } from "@/lib/types";

type Params = Promise<{ community: string; ranking: string }>;
type SearchParams = Promise<{ vista?: string | string[]; temporada?: string | string[] }>;

const STATUS: Record<string, string> = {
  nomination: "En postulación", curation: "En curado", voting: "En votación",
  consolidated: "Consolidado", archived: "Archivado",
};

function seasonState(s: SeasonInfo, now: number): "en curso" | "por empezar" | "cerrada" {
  if (Date.parse(s.starts_at) > now) return "por empezar";
  if (!s.ends_at || Date.parse(s.ends_at) > now) return "en curso";
  return "cerrada";
}

const href = (community: string, ranking: string) =>
  `/r/${encodeURIComponent(community)}/${encodeURIComponent(ranking)}`;

export async function generateMetadata({ params }: { params: Params }) {
  const { community, ranking } = await params;
  const { data } = await fetchRankingInfo(community, ranking);
  return { title: data?.title ?? pretty(ranking) };
}

/** El ranking general y sus dimensiones, para saltar entre hermanos. */
function Family({ info }: { info: RankingInfo }) {
  const general = info.general ?? info.ranking;
  if (!info.general && !info.dimensions.length) return null;
  const items = [
    { ranking: general, label: "General" },
    ...info.dimensions
      .filter((d) => d.ranking !== info.ranking)
      .map((d) => ({ ranking: d.ranking, label: d.dimension_name ?? pretty(d.ranking) })),
  ];
  if (info.general) items.push({ ranking: info.ranking, label: info.dimension_name ?? pretty(info.ranking) });
  items.sort((a, b) => Number(b.label === "General") - Number(a.label === "General") || a.label.localeCompare(b.label, "es"));
  return (
    <nav aria-label="Dimensiones de este ranking" className="family">
      <span>Míralo por dimensión:</span>
      <ul className="chips">
        {items.map((i) => (
          <li key={i.ranking}>
            <Link href={href(info.community, i.ranking)} className="chip"
                  aria-current={i.ranking === info.ranking ? "page" : undefined}>{i.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default async function RankingPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { community, ranking } = await params;
  const query = await searchParams;
  const view = parseView(query.vista);
  const infoLoaded = await fetchRankingInfo(community, ranking);
  const info = infoLoaded.data;
  if (!info) notFound();

  const now = Date.now();
  const started = info.seasons.filter((s) => Date.parse(s.starts_at) <= now);
  const current = started.find((s) => seasonState(s, now) === "en curso") ?? started[started.length - 1];
  const asked = parseSeason(query.temporada);
  const season = (view === "today" && asked && started.find((s) => s.number === asked)) || current;
  const seasonNumber = season && season.number !== current?.number ? season.number : undefined;

  const [rows, history, radar, config] = await Promise.all([
    fetchRanking(community, ranking, view, seasonNumber),
    fetchHistory(community, ranking, season?.number),
    fetchRadar(community, ranking, view),
    fetchConfig(),
  ]);
  const demo = infoLoaded.demo || rows.demo;
  const base = href(community, ranking);
  const total = rows.data.reduce((sum, r) => sum + r.votes, 0);
  const moved = movement(history.data);
  const until = Math.floor(Math.min(now, season?.ends_at ? Date.parse(season.ends_at) : now) / 1000);
  const left = season && seasonState(season, now) === "en curso" ? daysLeft(season.ends_at, now) : null;
  const viewWords = view === "alltime" ? "histórico, de todas las temporadas" : `de la temporada ${season?.number ?? ""}`;
  const unit = info.cost_unit ?? config.data.cost_unit_drops;

  return (
    <>
      <nav aria-label="Estás en" className="breadcrumb">
        <ol>
          <li><Link href="/">Inicio</Link></li>
          <li><Link href={`/buscar?q=${encodeURIComponent(info.community_name ?? community)}`}>{info.community_name ?? pretty(community)}</Link></li>
          <li aria-current="page">{info.dimension_name ?? "General"}</li>
        </ol>
      </nav>

      <header className="ranking-head" style={{ "--accent": colorFor(community) } as CSSProperties}>
        <h1>{info.title}</h1>
        {info.description && <p className="lead">{info.description}</p>}
        <ul className="facts">
          <li>{STATUS[info.status] ?? info.status}</li>
          {season && <li>Temporada {season.number}: {seasonRange(season.starts_at, season.ends_at)}</li>}
          {left !== null && <li>Quedan {plural(left, "día", "días")}</li>}
          <li>{plural(total, "voto", "votos")} {view === "alltime" ? "en total" : "en esta temporada"}</li>
        </ul>
        <Family info={info} />
      </header>

      <DemoNotice show={demo} />
      <ViewTabs base={base} view={view} />

      {view === "today" && started.length > 1 && (
        <nav aria-label="Temporadas" className="seasons-nav">
          <span>Temporada:</span>
          <ul className="chips">
            {started.map((s) => (
              <li key={s.number}>
                <Link className="chip" href={s.number === current?.number ? base : `${base}?temporada=${s.number}`}
                      aria-current={s.number === season?.number ? "page" : undefined}>{s.number}</Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {rows.data.length > 0 && total > 0 && (
        <ol className="podium-big" aria-label="Podio">
          {rows.data.slice(0, 3).map((r) => (
            <li key={r.candidate} className={`place-${r.position}`}
                style={{ "--accent": colorFor(r.candidate) } as CSSProperties}>
              <span className="place-number">{r.position}º</span>
              <span className="place-name">{displayName(r)}</span>
              <span className="place-votes">{plural(r.votes, "voto", "votos")}</span>
              {view === "today" && (moved.get(r.candidate) ?? 0) > 0 && (
                <span className="mover">▲ subió {plural(moved.get(r.candidate)!, "lugar", "lugares")}</span>
              )}
            </li>
          ))}
        </ol>
      )}

      <ChartFigure
        id="posiciones-hoy"
        title={view === "alltime" ? "Ranking histórico" : "Ranking de hoy"}
        summary={describeRanking(rows.data, view)}
        table={{
          caption: `Posiciones ${viewWords}`,
          headers: view === "alltime"
            ? ["Candidato", "Lugar", "Votos", "Fans", "Temporadas con votos"]
            : ["Candidato", "Lugar", "Votos", "Gratis", "Pagados", "Fans"],
          rows: rows.data.map((r) => view === "alltime"
            ? [displayName(r), r.position, r.votes, r.fans, r.seasons ?? 0]
            : [displayName(r), r.position, r.votes, r.free_votes ?? "", r.paid_votes ?? "", r.fans]),
        }}
      >
        <RankingBars rows={rows.data} />
      </ChartFigure>

      {view === "today" && history.data.changes.length > 0 && (
        <ChartFigure
          id="historia"
          title="Cómo se ha movido"
          summary={`Lugar de cada candidato a lo largo de la temporada ${history.data.season}. El primer lugar va arriba.`}
          table={{
            caption: `Cambios de posición en la temporada ${history.data.season}`,
            headers: ["Candidato", "Fecha", "Lugar", "Votos"],
            rows: history.data.changes.map((c) => {
              const row = rows.data.find((r) => r.candidate === c.candidate);
              return [row ? displayName(row) : pretty(c.candidate), formatDay(c.at), c.position, c.votes];
            }),
          }}
        >
          <PositionsChart history={history.data} rows={rows.data} until={until} />
        </ChartFigure>
      )}
      {view === "alltime" && (
        <p className="note">La historia de posiciones se guarda por temporada: la ves en la vista <Link href={base}>Hoy</Link>.</p>
      )}

      {radar.data && radar.data.axes.length >= 2 && (
        <ChartFigure
          id="dimensiones"
          title="Por dimensión"
          summary={`Qué parte de los votos tiene cada candidato en el ranking general y en sus dimensiones (${radar.data.axes.map((a) => a.label).join(", ")}). Cada dimensión es su propia votación.`}
          table={{
            caption: "Porcentaje de votos por dimensión",
            headers: ["Candidato", ...radar.data.axes.map((a) => a.label)],
            rows: radar.data.candidates.map((c) => [displayName(c), ...c.values.map((v) => `${v}%`)]),
          }}
        >
          <RadarChart radar={radar.data} />
        </ChartFigure>
      )}

      <section className="card" aria-labelledby="temporadas-titulo">
        <h2 id="temporadas-titulo">Temporadas</h2>
        <p className="summary">Al cerrar, cada temporada guarda una foto con su huella: cualquiera puede recalcularla leyendo la cadena.</p>
        <div className="table-scroll">
          <table>
            <caption className="sr-only">Temporadas de este ranking</caption>
            <thead><tr><th scope="col">Temporada</th><th scope="col">Fechas</th><th scope="col">Estado</th><th scope="col">Huella de la foto</th></tr></thead>
            <tbody>
              {info.seasons.map((s) => (
                <tr key={s.number}>
                  <th scope="row">{s.number}</th>
                  <td>{seasonRange(s.starts_at, s.ends_at)}</td>
                  <td>{seasonState(s, now)}</td>
                  <td>{s.snapshot_hash ? <code title={s.snapshot_hash}>{s.snapshot_hash.slice(0, 12)}…</code> : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card" aria-labelledby="votar-titulo">
        <h2 id="votar-titulo">Votar</h2>
        <p>
          Necesitas una wallet de Testnet (Xaman). Tu primer voto de la temporada es gratis y lo puedes mover;
          los siguientes cuestan cada vez más:{" "}
          {[2, 3, 4].map((n) => `voto ${n}: ${voteCostDrops(n, unit)} drops`).join(" · ")}.
        </p>
        <ParadigmNote paradigm={config.data.paradigm} />
        <ul className="vote-list">
          {rows.data.map((r) => (
            <li key={r.candidate}>
              <span>{r.position}º {displayName(r)}</span>
              <VoteButton community={community} ranking={ranking} candidate={r.candidate}
                          label={displayName(r)} projectAccount={config.data.project_account} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
