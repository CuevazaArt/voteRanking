import { cache } from "react";
import { notFound } from "next/navigation";
import ForumThread from "@/components/ForumThread";
import { fetchThreadCard } from "@/lib/api";
import { conIdioma, idiomaDe, textos } from "@/lib/i18n";
import { rutaDelHilo } from "@/lib/rutas";

type Props = { params: Promise<{ lang: string; id: string }> };

const numeroDe = (id: string) => {
  const n = Number(id);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
};
const tarjeta = cache((id: number, lang: string) => fetchThreadCard(id, lang));

// El enlace de una conversación lleva su título y su propia imagen. No se pide
// a los buscadores que la guarden: abrirles el Jury Room es una decisión aparte
// que Juan todavía no toma (docs/FORO_Y_CICLO.md, sección 11).
export async function generateMetadata({ params }: Props) {
  const { lang, id } = await params;
  const idioma = idiomaDe(lang);
  const foro = textos(idioma).foro;
  const numero = numeroDe(id);
  const hilo = numero ? (await tarjeta(numero, idioma)).data : null;
  const robots = { index: false };
  if (!hilo) return { title: foro.tituloHilo, robots };
  const description = foro.compartir.descripcion(hilo.topic?.title ?? "");
  const image = {
    url: conIdioma(idioma, `${rutaDelHilo(hilo.id)}/image`), width: 1200, height: 630, alt: foro.compartir.alt(hilo.title),
  };
  return {
    title: hilo.title, description, robots,
    openGraph: { title: hilo.title, description, images: [image] },
    twitter: { card: "summary_large_image", title: hilo.title, description, images: [image.url] },
  };
}

export default async function HiloPage({ params }: Props) {
  const numero = numeroDe((await params).id);
  if (!numero) notFound();
  return <ForumThread id={numero} />;
}
