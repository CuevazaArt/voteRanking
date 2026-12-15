import ForumHome from "@/components/ForumHome";
import { alternativas, idiomaDe, textos } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  return { title: textos(idiomaDe(lang)).foro.titulo, alternates: { languages: alternativas("/foro") } };
}

export default function ForoPage() {
  return <ForumHome />;
}
