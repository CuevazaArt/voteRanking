import { EleccionDeMedicion } from "@/components/Medicion";
import PaginaLegal, { conIds, Seccion } from "@/components/PaginaLegal";
import { alternativas } from "@/lib/i18n";
import { RUTAS_LEGALES, textosLegales } from "@/lib/legales";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textosLegales(lang).privacidad;
  return { title: t.titulo, description: t.descripcion, alternates: { languages: alternativas(RUTAS_LEGALES.privacidad) } };
}

// El aviso de privacidad (docs/LEGALES.md). Es la "Privacy Policy URL" de la
// app de Xaman. El texto es el BORRADOR de docs/legal/privacidad.md, sin
// revisión de un abogado: por eso la página lleva el aviso de versión provisional.
export default async function Privacidad({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textosLegales(lang).privacidad;
  const apartados = conIds("privacy", t.secciones);
  return (
    <PaginaLegal
      lang={lang} cual="privacidad" titulo={t.titulo} entrada={t.entrada} dibujo={t.dibujo} provisional fecha={t.fecha}
      indice={[{ apartados }]}
    >
      {apartados.map((a) => <Seccion key={a.id} apartado={a} lang={lang} />)}
      <EleccionDeMedicion />
    </PaginaLegal>
  );
}
