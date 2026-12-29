import Banderines from "@/components/Banderines";
import EstadoDeCuenta from "@/components/EstadoDeCuenta";
import MyVotes from "@/components/MyVotes";
import { PracticasEnTrove } from "@/components/Practica";
import MisRetos from "@/components/Retos";
import { alternativas, textos } from "@/lib/i18n";
import { TROVE } from "@/lib/rutas";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang);
  // Sin wallet la página no dice nada propio: no hace falta que salga en los buscadores.
  return {
    title: t.trove.nombre, description: t.permanencia.misVotos.descripcion, alternates: { languages: alternativas(TROVE) },
    robots: { index: false },
  };
}

// Los votos de cada quien (docs/PERMANENCIA.md): dónde están los vigentes de la
// wallet conectada, cómo van sus favoritos y qué cambió desde su última
// visita. La página no sabe de quién es hasta que la wallet se conecta en el
// navegador; por eso todo lo que cambia se pinta ahí. Es la primera pestaña de
// Trove; las otras son sus misiones, sus trofeos y sus comentarios.
export default async function MyVotesPage({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).permanencia.misVotos;
  return (
    <article className="guide">
      <Banderines />
      <h1 tabIndex={-1}>{t.titulo}</h1>
      <p className="lead">{t.entrada}</p>
      <EstadoDeCuenta />
      <MyVotes />
      <PracticasEnTrove />
      <MisRetos />
    </article>
  );
}
