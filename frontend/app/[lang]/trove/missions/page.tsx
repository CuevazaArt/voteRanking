import Misiones from "@/components/Misiones";
import { alternativas, textos } from "@/lib/i18n";
import { REGLAS } from "@/lib/misiones";
import { MISIONES } from "@/lib/rutas";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).misiones;
  return { title: t.titulo, description: t.descripcion, alternates: { languages: alternativas(MISIONES) } };
}

// Las misiones coleccionistas (docs/MISIONES.md), una pestaña de Trove.
// "/missions" redirige aquí para siempre (next.config.mjs). El servidor solo pone el
// título y las reglas; de quién es la estantería lo sabe el navegador.
export default async function MissionsPage({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).misiones;
  return (
    <>
      <h1>{t.titulo}</h1>
      <p className="lead">{t.entrada}</p>
      <Misiones />
      <section className="card" aria-labelledby="reglas-titulo">
        <h2 id="reglas-titulo">{t.reglas.titulo}</h2>
        <ul>
          <li>{t.reglas.seguir(REGLAS.topics_per_week)}</li>
          <li>{t.reglas.ritmo(REGLAS.changes_per_week)}</li>
          <li>{t.reglas.empujones}</li>
          <li>{t.reglas.tope(REGLAS.steps_per_day)}</li>
          <li>{t.reglas.nunca}</li>
          <li>{t.reglas.jurado(REGLAS.post_wait_hours, REGLAS.post_supporters)}</li>
        </ul>
        <p className="note">{t.reglas.dibujos}</p>
      </section>
    </>
  );
}
