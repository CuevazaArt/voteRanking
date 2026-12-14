import Link from "next/link";
import type { CSSProperties } from "react";
import { colorFor } from "@/lib/palette";
import { displayName, plural } from "@/lib/explorer";
import type { Trend } from "@/lib/types";

const PLACES = ["1º", "2º", "3º"];

// Una tendencia de la portada: el ranking, su podio de hoy y quién sube.
export default function TrendCard({ trend, rank }: { trend: Trend; rank: number }) {
  const href = `/r/${encodeURIComponent(trend.community)}/${encodeURIComponent(trend.ranking)}`;
  const top = Math.max(1, ...trend.podium.map((p) => p.votes));
  return (
    <article className="trend" style={{ "--accent": colorFor(trend.community) } as CSSProperties}>
      <p className="eyebrow">
        <span aria-hidden="true">#{rank} </span>
        {trend.community_name ?? trend.community}
        {trend.dimension_name ? ` · ${trend.dimension_name}` : ""}
      </p>
      <h3>
        <Link href={href} className="stretched">{trend.title}</Link>
      </h3>
      <ol className="podium" aria-label="Podio de hoy">
        {trend.podium.map((p) => (
          <li key={p.candidate}>
            <span className="podium-place">{PLACES[p.position - 1] ?? `${p.position}º`}</span>
            <span className="podium-name">{displayName(p)}</span>
            <span className="podium-bar" aria-hidden="true">
              <span style={{ width: `${(100 * p.votes) / top}%`, background: colorFor(p.candidate) }} />
            </span>
            <span className="podium-votes">{plural(p.votes, "voto", "votos")}</span>
          </li>
        ))}
      </ol>
      <p className="trend-foot">
        {trend.recent_votes > 0
          ? <>{plural(trend.recent_votes, "voto", "votos")} esta semana, de {plural(trend.recent_fans, "fan", "fans")}</>
          : <>Sin votos esta semana · {plural(trend.votes, "voto", "votos")} en la temporada</>}
        {trend.mover && (
          <span className="mover">
            <span aria-hidden="true">▲</span> {displayName(trend.mover)} subió del {trend.mover.from}º al {trend.mover.to}º
          </span>
        )}
      </p>
    </article>
  );
}
