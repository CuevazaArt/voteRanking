import { notFound } from "next/navigation";
import SorteosAbiertos, { ActasDelSorteo, ResultadosDelSorteo } from "@/components/Sorteo";
import { ReglasDelSorteoEnBreve } from "@/components/SorteoDetalle";
import { fetchSorteos } from "@/lib/api";
import { alternativas, textos } from "@/lib/i18n";
import { RUTA_DEL_SORTEO } from "@/lib/sorteo";

type Params = Promise<{ lang: string }>;

// Se arma en cada visita, con la lectura del lector guardada 15 segundos (lib/api.ts). Como
// página guardada, al encender el sorteo la primera visita de cada idioma veía un 404 viejo.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).sorteo;
  // Salen wallets de fans: la página se comparte, pero los buscadores no la guardan.
  return { title: t.titulo, description: t.descripcion, alternates: { languages: alternativas(RUTA_DEL_SORTEO) }, robots: { index: false } };
}

// El Lucky Draw (docs/SORTEO.md): los sorteos de piezas únicas. La página solo existe si
// el lector dice que el sorteo está encendido (VR_SORTEO=1); apagado, es un 404 más.
export default async function LuckyDrawPage({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).sorteo;
  const sorteos = await fetchSorteos(lang);
  if (!sorteos?.enabled) notFound();
  return (
    <>
      <h1>{t.titulo}</h1>
      <p className="lead">{t.entrada}</p>
      <SorteosAbiertos sorteos={sorteos} />
      <ResultadosDelSorteo sorteos={sorteos} />
      <ReglasDelSorteoEnBreve reglas={sorteos.rules} />
      <ActasDelSorteo actas={sorteos.records} cadena={sorteos.chain} />
    </>
  );
}
