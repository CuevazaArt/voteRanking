import ForumHome, { type Sobre } from "@/components/ForumHome";
import { fetchRanking, fetchTopicInfo } from "@/lib/api";
import { conPalabrasDeHoy } from "@/lib/deAntes";
import { SLUG } from "@/lib/forum";
import { alternativas, idiomaDe, textos } from "@/lib/i18n";

type Props = {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  const t = textos(idiomaDe(lang)).foro;
  return { title: t.titulo, description: t.entrada, alternates: { languages: alternativas("/jury-room") } };
}

// Con `?topic=…` (el enlace de cada tema a su conversación) el
// foro muestra solo los hilos de ese tema. Si el tema no existe, el foro entero.
async function sobreDe(topic: unknown, lang: string): Promise<Sobre | undefined> {
  if (typeof topic !== "string" || !SLUG.test(topic)) return undefined;
  const [info, filas] = await Promise.all([
    fetchTopicInfo(topic, lang), fetchRanking(topic, "today", undefined, lang),
  ]);
  if (!info.data || info.demo) return undefined;
  return { galaxy: info.data.galaxy, topic, title: info.data.title,
    // De quiénes se puede ser favorito al abrir un hilo sobre este tema.
    candidates: filas.demo ? [] : filas.data.map(({ candidate, name }) => ({ candidate, name })),
  };
}

export default async function ForoPage({ params, searchParams }: Props) {
  const { lang } = await params;
  const { topic } = conPalabrasDeHoy(await searchParams);
  return <ForumHome sobre={await sobreDe(topic, idiomaDe(lang))} />;
}
