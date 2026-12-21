import Banderines from "@/components/Banderines";
import Fiestas from "@/components/Fiestas";
import { alternativas, textos } from "@/lib/i18n";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).fiestasPrueba;
  // Página de prueba con números de ejemplo: no se ofrece a los buscadores.
  return { title: t.titulo, robots: { index: false, follow: false }, alternates: { languages: alternativas("/parties") } };
}

// Todas las fiestas del sitio con su botón, y la cuenta regresiva del cierre
// en cada una de sus etapas: para verlas en movimiento y decidir su intensidad.
export default async function FiestasDePrueba({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).fiestasPrueba;
  return (
    <>
      <section className="hero" aria-labelledby="titulo">
        <Banderines />
        <h1 id="titulo">{t.titulo}</h1>
        <p className="lead">{t.entrada}</p>
      </section>
      <Fiestas />
    </>
  );
}
