import { notFound } from "next/navigation";
import SorteoDetalle from "@/components/SorteoDetalle";
import { fetchSorteo } from "@/lib/api";
import { DEFAULT_CHAIN } from "@/lib/chains";
import { alternativas, textos } from "@/lib/i18n";
import { rutaDelSorteo } from "@/lib/sorteo";

type Params = Promise<{ lang: string; draw: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang, draw } = await params;
  const t = textos(lang).sorteo;
  return { title: t.titulo, description: t.descripcion, alternates: { languages: alternativas(rutaDelSorteo(draw)) }, robots: { index: false } };
}

// Un sorteo con su lista, para repetir la cuenta (docs/SORTEO.md). Con el sorteo
// apagado, el lector no conoce ninguno y esta página no existe.
export default async function DrawPage({ params }: { params: Params }) {
  const { lang, draw } = await params;
  const sorteo = /^[a-z0-9][a-z0-9-]{0,95}$/.test(draw) ? await fetchSorteo(draw, lang) : null;
  if (!sorteo) notFound();
  return <SorteoDetalle sorteo={sorteo} cadena={DEFAULT_CHAIN} />;
}
