import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { fetchRanking, fetchRankingInfo } from "@/lib/api";
import { displayName } from "@/lib/explorer";
import PostuladoImagen from "@/components/PostuladoImagen";
import { colorFor } from "@/lib/palette";

type Params = Promise<{ community: string; ranking: string; candidate: string }>;

const path = (...parts: string[]) => parts.map(encodeURIComponent).join("/");

async function load(params: Params) {
  const { community, ranking, candidate } = await params;
  const [info, rows] = await Promise.all([fetchRankingInfo(community, ranking), fetchRanking(community, ranking)]);
  const row = rows.data.find((r) => r.candidate === candidate);
  return { community, ranking, candidate, info: info.data, row };
}

export async function generateMetadata({ params }: { params: Params }) {
  const { community, ranking, candidate, info, row } = await load(params);
  if (!info || !row) return { title: "Voto" };
  const title = `Voté por ${displayName(row)}`;
  const description = `${info.title} Mira cómo va y vota tú también en voteRanking.`;
  const image = { url: `/voto/${path(community, ranking, candidate)}/imagen`, width: 1200, height: 630, alt: title };
  return {
    title,
    description,
    openGraph: { title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

// La página que se comparte después de votar: "Voté por X". Quien la abre ve
// por quién votó su amigo, cómo va, y un botón para ir a votar.
export default async function SharedVote({ params }: { params: Params }) {
  const { community, ranking, candidate, info, row } = await load(params);
  if (!info || !row) notFound();
  const name = displayName(row);
  const image = `/voto/${path(community, ranking, candidate)}/imagen`;
  return (
    <article className="share-card" style={{ "--accent": colorFor(candidate) } as CSSProperties}>
      <PostuladoImagen slug={candidate} size={168} decorativa={false} />
      <p>Voté por</p>
      <h1 className="share-name">{name}</h1>
      <p className="lead">{info.title}</p>
      <p>
        Hoy va en el lugar <strong>{row.position}</strong> con{" "}
        <strong>{row.votes.toLocaleString("es-MX")}</strong> {row.votes === 1 ? "voto" : "votos"} en esta temporada.
      </p>
      <Link href={`/r/${path(community, ranking)}`} className="button-link">Ver el ranking y votar</Link>
      <p className="note">
        La imagen para compartir: <a href={image} download={`vote-${candidate}.png`}>descargarla</a>.
      </p>
      <img src={image} width={1200} height={630} alt={`Tarjeta: voté por ${name} en ${info.title}`} loading="lazy" />
    </article>
  );
}
