import ForumHome, { type Sobre } from "@/components/ForumHome";
import { fetchRankingInfo } from "@/lib/api";
import { SLUG } from "@/lib/forum";
import { alternativas, idiomaDe, textos } from "@/lib/i18n";

type Props = {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ comunidad?: string | string[]; ranking?: string | string[] }>;
};

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  return { title: textos(idiomaDe(lang)).foro.titulo, alternates: { languages: alternativas("/foro") } };
}

// Con `?comunidad=…&ranking=…` (el enlace de cada ranking a su conversación) el
// foro muestra solo los hilos de ese ranking. Si el ranking no existe, el foro entero.
async function sobreDe(comunidad: unknown, ranking: unknown): Promise<Sobre | undefined> {
  if (typeof comunidad !== "string" || typeof ranking !== "string") return undefined;
  if (!SLUG.test(comunidad) || !SLUG.test(ranking)) return undefined;
  const info = await fetchRankingInfo(comunidad, ranking);
  if (!info.data || info.demo) return undefined;
  return { community: comunidad, ranking, title: info.data.title };
}

export default async function ForoPage({ searchParams }: Props) {
  const { comunidad, ranking } = await searchParams;
  return <ForumHome sobre={await sobreDe(comunidad, ranking)} />;
}
