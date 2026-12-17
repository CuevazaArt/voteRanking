import Banderines from "@/components/Banderines";
import Escenas from "@/components/Escenas";
import { alternativas, textos } from "@/lib/i18n";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).escenasPrueba;
  // Página de prueba con datos inventados: no se ofrece a los buscadores.
  return { title: t.titulo, robots: { index: false, follow: false }, alternates: { languages: alternativas("/animaciones") } };
}

// Las siete animaciones elaboradas del banco de contenido (lib/escenas), para
// verlas en el sitio antes de llevarlas a sus momentos de verdad.
export default async function AnimacionesDePrueba({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).escenasPrueba;
  return (
    <section className="hero escenas-pagina" aria-labelledby="titulo">
      <Banderines />
      <h1 id="titulo">{t.titulo}</h1>
      <p className="lead">{t.entrada}</p>
      <Escenas lengua={lang} />
    </section>
  );
}
