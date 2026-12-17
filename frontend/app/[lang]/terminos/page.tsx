import PaginaLegal, { conIds, Seccion } from "@/components/PaginaLegal";
import { alternativas } from "@/lib/i18n";
import { ANCLA_DE_CONTENIDO, RUTAS_LEGALES, textosLegales } from "@/lib/legales";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textosLegales(lang).terminos;
  return { title: t.titulo, description: t.descripcion, alternates: { languages: alternativas(RUTAS_LEGALES.terminos) } };
}

// Los términos de uso y la política de contenido y retiro (docs/LEGALES.md).
// Es la "Terms of Service URL" de la app de Xaman. El texto es el BORRADOR de
// docs/legal/terminos-de-uso.md y docs/legal/contenido-y-retiro.md, sin
// revisión de un abogado: por eso la página lleva el aviso de versión provisional.
export default async function Terminos({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textosLegales(lang).terminos;
  const terminos = conIds("terminos", t.secciones);
  const contenido = conIds("contenido", t.contenido.secciones);
  return (
    <PaginaLegal
      lang={lang} cual="terminos" titulo={t.titulo} entrada={t.entrada} dibujo={t.dibujo} provisional
      indice={[{ apartados: terminos }, { titulo: t.contenido.titulo, id: ANCLA_DE_CONTENIDO, apartados: contenido }]}
    >
      {terminos.map((a) => <Seccion key={a.id} apartado={a} lang={lang} />)}
      <h2 id={ANCLA_DE_CONTENIDO} className="legal-parte">{t.contenido.titulo}</h2>
      <p className="lead">{t.contenido.entrada}</p>
      {contenido.map((a) => <Seccion key={a.id} apartado={a} lang={lang} />)}
    </PaginaLegal>
  );
}
