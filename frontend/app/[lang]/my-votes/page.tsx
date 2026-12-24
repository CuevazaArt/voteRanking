import Banderines from "@/components/Banderines";
import Estanteria from "@/components/Estanteria";
import MiLugarDeFan from "@/components/MiLugarDeFan";
import MyVotes from "@/components/MyVotes";
import { alternativas, textos } from "@/lib/i18n";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).permanencia.misVotos;
  // Sin wallet la página no dice nada propio: no hace falta que salga en los buscadores.
  return {
    title: t.titulo, description: t.descripcion, alternates: { languages: alternativas("/my-votes") },
    robots: { index: false },
  };
}

// "Mis votos" (docs/PERMANENCIA.md): dónde están los votos vigentes de la
// wallet conectada, cómo van sus favoritos y qué cambió desde su última
// visita. La página no sabe de quién es hasta que la wallet se conecta en el
// navegador; por eso todo lo que cambia se pinta ahí.
export default async function MyVotesPage({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).permanencia.misVotos;
  return (
    <article className="guide">
      <Banderines />
      <h1>{t.titulo}</h1>
      <p className="lead">{t.entrada}</p>
      <Estanteria />
      <MiLugarDeFan breve />
      <MyVotes />
    </article>
  );
}
