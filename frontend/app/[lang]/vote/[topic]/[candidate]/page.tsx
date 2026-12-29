import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { fetchRanking, fetchTopicInfo } from "@/lib/api";
import { displayName } from "@/lib/explorer";
import { alternativas, conIdioma, idiomaDe, textos } from "@/lib/i18n";
import { Enlace } from "@/components/Idioma";
import Rico from "@/components/Rico";
import Tocado from "@/components/Tocado";
import PostuladoImagen from "@/components/PostuladoImagen";
import { temporadaAbierta } from "@/lib/misVotos";
import { colorFor } from "@/lib/palette";
import { withPlaces } from "@/lib/places";
import { rutaDelTema, rutaDelVoto } from "@/lib/rutas";

type Params = Promise<{ lang: string; topic: string; candidate: string }>;

async function load(params: Params) {
  const { lang, topic, candidate } = await params;
  const [info, rows] = await Promise.all([
    fetchTopicInfo(topic, lang), fetchRanking(topic, "today", undefined, lang),
  ]);
  // El lugar que se muestra es el compartido: con los mismos votos, el mismo.
  const row = withPlaces(rows.data).find((r) => r.candidate === candidate);
  return { lang: idiomaDe(lang), topic, candidate, info: info.data, row };
}

export async function generateMetadata({ params }: { params: Params }) {
  const { lang, topic, candidate, info, row } = await load(params);
  const t = textos(lang).compartido;
  if (!info || !row) return { title: t.tituloDeRespaldo };
  const title = t.titulo(displayName(row));
  const description = t.descripcion(info.title);
  const pagina = rutaDelVoto(topic, candidate);
  const image = { url: conIdioma(lang, `${pagina}/image`), width: 1200, height: 630, alt: title };
  return {
    title,
    description,
    alternates: { languages: alternativas(pagina) },
    openGraph: { title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

// La página que se comparte después de votar: "Voté por X". Quien la abre ve
// por quién votó su amigo, cómo va, y un botón para ir a votar.
export default async function SharedVote({ params }: { params: Params }) {
  const { lang, topic, candidate, info, row } = await load(params);
  if (!info || !row) notFound();
  const todos = textos(lang);
  const t = todos.compartido;
  const name = displayName(row);
  const image = conIdioma(lang, `${rutaDelVoto(topic, candidate)}/image`);
  const seVota = info.status !== "archived" && !info.is_group && temporadaAbierta(info.seasons, Date.now()) !== null;
  return (
    <article className="share-card" style={{ "--accent": colorFor(candidate) } as CSSProperties}>
      {seVota && <Tocado temas={[{ galaxy: info.galaxy, topic, title: info.title }]} candidate={candidate} name={name} />}
      <PostuladoImagen slug={candidate} size={168} decorativa={false} />
      <p>{t.votePor}</p>
      <h1 className="share-name">{name}</h1>
      <p className="lead">{info.title}</p>
      <p>
        {row.votes > 0 ? (
          <Rico
            frase={t.vaEn(row.votes)}
            con={{ lugar: <strong>{row.rank}</strong>, votos: <strong>{todos.comun.numero(row.votes)}</strong> }}
          />
        ) : todos.comun.sinVotos}
      </p>
      <Enlace href={rutaDelTema(topic)} className="button-link">{t.ver}</Enlace>
      <p className="note">
        <Rico
          frase={t.imagen}
          con={{ descargar: (texto) => <a href={image} download={`vote-${candidate}.png`}>{texto}</a> }}
        />
      </p>
      <img src={image} width={1200} height={630} alt={t.alt(name, info.title)} loading="lazy" />
    </article>
  );
}
