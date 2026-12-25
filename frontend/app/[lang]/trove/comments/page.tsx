import MisComentarios from "@/components/MisComentarios";
import { alternativas, textos } from "@/lib/i18n";
import { COMENTARIOS } from "@/lib/rutas";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).trove.comentarios;
  // Sin entrar no dice nada propio, como sus votos: no hace falta que salga en los buscadores.
  return {
    title: t.titulo, description: t.entrada, alternates: { languages: alternativas(COMENTARIOS) }, robots: { index: false },
  };
}

// Lo que cada quien dijo en la Sala del jurado y lo que le contestaron
// (docs/ACCESO_RAPIDO.md). De quién es lo sabe el navegador.
export default async function CommentsPage({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).trove.comentarios;
  return (
    <>
      <h1>{t.titulo}</h1>
      <p className="lead">{t.entrada}</p>
      <MisComentarios />
    </>
  );
}
