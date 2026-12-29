import { notFound } from "next/navigation";
import EquipoDeLaLiga from "@/components/EquipoDeLaLiga";
import { Enlace } from "@/components/Idioma";
import { fetchLiga } from "@/lib/api";
import { alternativas, textos } from "@/lib/i18n";
import { LectorCaido } from "@/lib/lectorCaido";
import { EQUIPO_DE_LIGA, LIGA } from "@/lib/liga";

/** Se arma en cada visita: encenderla o apagarla se nota al momento (como app/[lang]/piece-draw). */
export const dynamic = "force-dynamic";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).liga;
  return { title: `${t.equipo.titulo} · ${t.nombre}`, alternates: { languages: alternativas(EQUIPO_DE_LIGA) }, robots: { index: false } };
}

// El panel del fundador (docs/LIGA_DE_AGENTES.md): invitaciones, agentes y las señales para
// seguir o parar. El servidor solo le contesta a un admin.
export default async function Page({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).liga;
  const liga = await fetchLiga(lang);
  if (liga === "apagado") notFound();
  // Sin respuesta nadie sabe si está encendida: se dice que la página no cargó, sin contar qué hay aquí.
  if (!liga) throw new LectorCaido("/league");
  return (
    <article className="guide liga">
      <p><Enlace href={LIGA}>{t.volver}</Enlace></p>
      <h1>{t.equipo.titulo}</h1>
      <EquipoDeLaLiga />
    </article>
  );
}
