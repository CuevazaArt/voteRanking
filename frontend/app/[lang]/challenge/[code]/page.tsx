import { notFound } from "next/navigation";
import RetoAbierto from "@/components/RetoAbierto";
import { fetchReto } from "@/lib/api";
import { conIdioma, idiomaDe, textos } from "@/lib/i18n";
import { rutaDelVoto } from "@/lib/rutas";

type Params = Promise<{ lang: string; code: string }>;

// Se arma en cada visita: si quien retó lo cancela o cumple sus 30 días, se nota al instante.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Params }) {
  const { lang, code } = await params;
  const t = textos(lang).social;
  const robots = { index: false, follow: false };
  const reto = await fetchReto(code, lang);
  if (!reto) return { title: t.nombres.reto, robots };
  // La vista previa dice el favorito y el tema, no el apodo de quien reta.
  const title = t.nombres.reto;
  const description = t.enlace.descripcion(reto.name, reto.title);
  const image = { url: conIdioma(idiomaDe(lang), `${rutaDelVoto(reto.topic, reto.candidate)}/image`), width: 1200, height: 630, alt: description };
  return {
    title, description, robots,
    openGraph: { title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

// El enlace de un reto (docs/RETOS_Y_PERFIL.md). Vencido, cancelado, de una cuenta
// sancionada o con la función apagada es el mismo 404.
export default async function ChallengePage({ params }: { params: Params }) {
  const { lang, code } = await params;
  const reto = await fetchReto(code, lang);
  if (!reto) notFound();
  return <RetoAbierto inicial={reto} />;
}
