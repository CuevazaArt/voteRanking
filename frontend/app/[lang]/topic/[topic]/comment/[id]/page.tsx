import { notFound } from "next/navigation";
import BotonCompartir from "@/components/Compartir";
import { MarcaDeEscritura } from "@/components/ComoSeEscribio";
import Identidad from "@/components/Identidad";
import { Enlace } from "@/components/Idioma";
import Rico from "@/components/Rico";
import { fetchComment } from "@/lib/api";
import { alternativas, conIdioma, idiomaDe, textos } from "@/lib/i18n";
import { rutaDeComentario, rutaDelTema } from "@/lib/rutas";

type Params = Promise<{ lang: string; topic: string; id: string }>;

// El comentario solo existe aquí si es público y pertenece al tema de la
// ruta: un número cambiado a mano no muestra el comentario de otro tema.
async function load(params: Params) {
  const { lang, topic, id } = await params;
  const numero = Number(id);
  const idioma = idiomaDe(lang);
  if (!Number.isInteger(numero) || numero <= 0) return { idioma, topic, numero, c: null };
  const { data } = await fetchComment(numero, idioma);
  const c = data && data.topic.slug === topic ? data : null;
  return { idioma, topic, numero, c };
}

export async function generateMetadata({ params }: { params: Params }) {
  const { idioma, topic, numero, c } = await load(params);
  const t = textos(idioma).comentarios.pagina;
  if (!c) return { title: t.tituloDeRespaldo };
  const title = t.titulo(c.topic.title);
  const description = c.body.length > 160 ? `${c.body.slice(0, 159)}…` : c.body;
  const pagina = rutaDeComentario(topic, numero);
  const image = { url: conIdioma(idioma, `${pagina}/image`), width: 1200, height: 630, alt: t.alt(c.topic.title) };
  return {
    title,
    description,
    alternates: { languages: alternativas(pagina) },
    openGraph: { title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

// La página que se comparte desde un comentario: el comentario, de qué ranking
// es, un botón para ir a comentar y votar, y la tarjeta en imagen para bajarla.
export default async function ComentarioCompartido({ params }: { params: Params }) {
  const { idioma, topic, numero, c } = await load(params);
  if (!c) notFound();
  const todos = textos(idioma);
  const t = todos.comentarios;
  const pagina = rutaDeComentario(topic, numero);
  const image = conIdioma(idioma, `${pagina}/image`);
  return (
    <article className="share-card comment-card">
      <p>{t.pagina.dijo}</p>
      <blockquote className="comment-quote" lang={c.lang}>
        {c.body.split(/\n{2,}/).map((parrafo, i) => <p key={i}>{parrafo}</p>)}
        <footer><Identidad address={c.author} enlaza /> <MarcaDeEscritura de={c.written} /></footer>
      </blockquote>
      <p className="lead">{c.topic.title}</p>
      <Enlace href={`${rutaDelTema(topic)}#comments`} className="button-link">
        {t.pagina.ver}
      </Enlace>
      <BotonCompartir destino={pagina} texto={t.textoCompartido(c.topic.title)} sobre={t.sobre(c.topic.title)} />
      <p className="note">
        <Rico
          frase={t.pagina.imagen}
          con={{ descargar: (texto) => <a href={image} download={`comment-${numero}.png`}>{texto}</a> }}
        />
      </p>
      <img src={image} width={1200} height={630} alt={t.pagina.alt(c.topic.title)} loading="lazy" />
    </article>
  );
}
