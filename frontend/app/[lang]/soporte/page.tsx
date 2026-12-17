import PaginaLegal, { conIds, Frase, Seccion } from "@/components/PaginaLegal";
import { alternativas } from "@/lib/i18n";
import { RUTAS_LEGALES, textosLegales } from "@/lib/legales";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textosLegales(lang).soporte;
  return { title: t.titulo, description: t.descripcion, alternates: { languages: alternativas(RUTAS_LEGALES.soporte) } };
}

// La página de soporte (docs/LEGALES.md): ayuda para conectar Xaman y votar
// en la Testnet, y a dónde escribir. Es la "Support URL" de la app de Xaman.
export default async function Soporte({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textosLegales(lang).soporte;
  const apartados = conIds("soporte", t.secciones);
  return (
    <PaginaLegal
      lang={lang} cual="soporte" titulo={t.titulo} entrada={t.entrada} dibujo={t.dibujo}
      provisional={false} indice={[{ apartados }]}
    >
      {apartados.map((a) => <Seccion key={a.id} apartado={a} lang={lang} />)}
      <p className="legal-relacionadas"><Frase frase={t.relacionadas} lang={lang} /></p>
    </PaginaLegal>
  );
}
