import CatalogTranslations from "@/components/CatalogTranslations";
import { alternativas, idiomaDe, textos } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  return {
    title: textos(idiomaDe(lang)).moderacion.traducciones.tituloDePagina,
    alternates: { languages: alternativas("/jury-room/translations") },
    robots: { index: false },
  };
}

export default function TraduccionesPage() {
  return <CatalogTranslations />;
}
