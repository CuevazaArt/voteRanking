import MiLugarDeFan from "@/components/MiLugarDeFan";
import Trofeos from "@/components/Trofeos";
import { alternativas, textos } from "@/lib/i18n";
import { TROFEOS } from "@/lib/rutas";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).misiones.trofeos;
  // Sin wallet no dice nada propio, como "Mis votos": no hace falta que salga en los buscadores.
  return {
    title: t.titulo, description: t.descripcion, alternates: { languages: alternativas(TROFEOS) }, robots: { index: false },
  };
}

// Lo que deja participar (docs/MISIONES.md, docs/RANKING_DE_FANS.md): los
// sellos de cada temporada, los de cada tema y su lugar en el Ranking de fans.
export default async function TrophiesPage({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).misiones.trofeos;
  return (
    <>
      <h1>{t.titulo}</h1>
      <p className="lead">{t.entrada}</p>
      <Trofeos />
      <MiLugarDeFan breve />
    </>
  );
}
