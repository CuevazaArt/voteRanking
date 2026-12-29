"use client";
import type { CSSProperties } from "react";
import { colorFor } from "@/lib/palette";
import { displayName } from "@/lib/explorer";
import { withPlaces } from "@/lib/places";
import type { Trend } from "@/lib/types";
import { Enlace, useTextos } from "./Idioma";
import { rutaDelTema } from "@/lib/rutas";


// Una tendencia de la portada: el tema, su podio actual y quién sube.
export default function TrendCard({ trend, rank }: { trend: Trend; rank: number }) {
  const t = useTextos();
  const T = t.portada.tendencias;
  const href = rutaDelTema(trend.topic);
  const top = Math.max(1, ...trend.podium.map((p) => p.votes));
  return (
    <article className="trend" style={{ "--accent": colorFor(trend.galaxy) } as CSSProperties}>
      <p className="eyebrow">
        <span aria-hidden="true">#{rank} </span>
        {trend.galaxy_name ?? trend.galaxy}
        {trend.dimension_name ? ` · ${trend.dimension_name}` : ""}
      </p>
      <h3>
        <Enlace href={href} className="stretched">{trend.title}</Enlace>
      </h3>
      <ol className="podium" aria-label={T.podio}>
        {withPlaces(trend.podium).map((p) => (
          <li key={p.candidate}>
            <span className="podium-place">{p.votes > 0 ? t.comun.lugar(p.rank) : null}</span>
            <span className="podium-name">{displayName(p)}</span>
            <span className="podium-bar" aria-hidden="true">
              <span style={{ width: `${(100 * p.votes) / top}%`, background: colorFor(p.candidate) }} />
            </span>
            <span className="podium-votes">{p.votes > 0 ? t.comun.votos(p.votes) : t.comun.sinVotos}</span>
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
