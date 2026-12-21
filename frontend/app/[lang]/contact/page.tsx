import Banderines from "@/components/Banderines";
import ContactForm from "@/components/ContactForm";
import { alternativas, textos } from "@/lib/i18n";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).contacto.pagina;
  return { title: t.titulo, description: t.descripcion, alternates: { languages: alternativas("/contact") } };
}

// La página de contacto (docs/CONTACTO.md): un formulario en vez de un correo
// público. Al enviar, la persona recibe un folio en pantalla. Se usa sin wallet.
export default async function ContactPage({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).contacto.pagina;
  return (
    <article className="guide">
      <Banderines />
      <h1>{t.titulo}</h1>
      <p className="lead">{t.entrada}</p>
      <p className="sin-wallet"><strong>{t.sinWallet}</strong></p>
      <ContactForm />
    </article>
  );
}
