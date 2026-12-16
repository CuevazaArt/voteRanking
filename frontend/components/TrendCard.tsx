"use client";
import type { CSSProperties } from "react";
import { colorFor } from "@/lib/palette";
import { displayName } from "@/lib/explorer";
import { withPlaces } from "@/lib/places";
import type { Trend } from "@/lib/types";
import { Enlace, useTextos } from "./Idioma";


// Una tendencia de la portada: el ranking, su podio actual y quién sube.
export default function TrendCard({ trend, rank }: { trend: Trend; rank: number }) {
  const t = useTextos();
  const T = t.portada.tendencias;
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
        <Enlace href={href} className="stretched">{trend.title}</Enlace>
      </h3>
      <ol className="podium" aria-label={T.podio}>
        {withPlaces(trend.podium).map((p) => (
          <li key={p.candidate}>
            <span className="podium-place">{t.comun.lugar(p.rank)}</span>
            <span className="podium-name">{displayName(p)}</span>
            <span className="podium-bar" aria-hidden="true">
              <span style={{ width: `${(100 * p.votes) / top}%`, background: colorFor(p.candidate) }} />
            </span>
            <span className="podium-votes">{t.comun.votos(p.votes)}</span>
          </li>
        ))}
      </ol>
      <p className="trend-foot">
        {trend.recent_votes > 0
          ? T.conVotos(trend.recent_votes, trend.recent_fans)
          : T.sinVotos(trend.votes)}
        {trend.mover && (
          <span className="mover">
            <span aria-hidden="true">▲</span> {T.subio(displayName(trend.mover), trend.mover.from, trend.mover.to)}
          </span>
        )}
      </p>
    </article>
  );
}
