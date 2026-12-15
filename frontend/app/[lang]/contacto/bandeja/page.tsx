import ContactInbox from "@/components/ContactInbox";
import { alternativas, idiomaDe, textos } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  return {
    title: textos(idiomaDe(lang)).contacto.bandeja.tituloDePagina,
    alternates: { languages: alternativas("/contacto/bandeja") },
    // Es una página de trabajo del admin: no hace falta en los buscadores.
    robots: { index: false },
  };
}

export default function ContactInboxPage() {
  return <ContactInbox />;
}
