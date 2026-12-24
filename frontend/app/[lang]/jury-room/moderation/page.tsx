import ForumModeration from "@/components/ForumModeration";
import { alternativas, idiomaDe, textos } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  return {
    title: textos(idiomaDe(lang)).moderacion.tituloDePagina,
    alternates: { languages: alternativas("/jury-room/moderation") },
  };
}

export default function ModeracionPage() {
  return <ForumModeration />;
}
