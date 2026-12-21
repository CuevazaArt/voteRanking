import ForumHome, { type Sobre } from "@/components/ForumHome";
import { fetchRanking, fetchRankingInfo } from "@/lib/api";
import { SLUG } from "@/lib/forum";
import { alternativas, idiomaDe, textos } from "@/lib/i18n";

type Props = {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ community?: string | string[]; comunidad?: string | string[]; ranking?: string | string[] }>;
};

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  return { title: textos(idiomaDe(lang)).foro.titulo, alternates: { languages: alternativas("/forum") } };
}

// Con `?community=…&ranking=…` (el enlace de cada ranking a su conversación) el
// foro muestra solo los hilos de ese ranking. Si el ranking no existe, el foro entero.
async function sobreDe(comunidad: unknown, ranking: unknown, lang: string): Promise<Sobre | undefined> {
  if (typeof comunidad !== "string" || typeof ranking !== "string") return undefined;
  if (!SLUG.test(comunidad) || !SLUG.test(ranking)) return undefined;
  const [info, filas] = await Promise.all([
    fetchRankingInfo(comunidad, ranking, lang), fetchRanking(comunidad, ranking, "today", undefined, lang),
  ]);
  if (!info.data || info.demo) return undefined;
  return { community: comunidad, ranking, title: info.data.title,
    // De quiénes se puede ser favorito al abrir un hilo sobre este ranking.
    candidates: filas.demo ? [] : filas.data.map(({ candidate, name }) => ({ candidate, name })),
  };
}

export default async function ForoPage({ params, searchParams }: Props) {
  const { lang } = await params;
  // `?comunidad=` is the old Spanish name of the same filter: links already shared keep working.
  const { community, comunidad, ranking } = await searchParams;
  return <ForumHome sobre={await sobreDe(community ?? comunidad, ranking, idiomaDe(lang))} />;
}
