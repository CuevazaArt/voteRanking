import { notFound } from "next/navigation";
import ForumThread from "@/components/ForumThread";
import { idiomaDe, textos } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string; id: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  return { title: textos(idiomaDe(lang)).foro.tituloHilo };
}

export default async function HiloPage({ params }: Props) {
  const { id } = await params;
  const number = Number(id);
  if (!Number.isSafeInteger(number) || number < 1) notFound();
  return <ForumThread id={number} />;
}
