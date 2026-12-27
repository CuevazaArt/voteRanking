import { notFound } from "next/navigation";
import PerfilPublico from "@/components/PerfilPublico";
import { fetchPerfil } from "@/lib/api";
import { textos } from "@/lib/i18n";

type Params = Promise<{ lang: string; code: string }>;

// Se arma en cada visita: si su dueño la cierra, se nota al instante.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).social;
  // La vista previa del enlace no dice de quién es: el apodo solo se lee dentro. Los buscadores no la guardan.
  return { title: t.nombres.perfil, description: t.pagina.descripcion, robots: { index: false, follow: false } };
}

// La página pública de un fan (docs/RETOS_Y_PERFIL.md). Un código que no existe, una página
// cerrada, una cuenta sancionada y la función apagada (sin VR_SOCIAL) son el mismo 404.
export default async function FanPage({ params }: { params: Params }) {
  const { lang, code } = await params;
  const perfil = await fetchPerfil(code, lang);
  if (!perfil) notFound();
  return <PerfilPublico inicial={perfil} />;
}
