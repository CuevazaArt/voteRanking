import { notFound } from "next/navigation";
import MiAgente from "@/components/MiAgente";
import { Enlace } from "@/components/Idioma";
import { fetchLiga } from "@/lib/api";
import { alternativas, textos } from "@/lib/i18n";
import { LectorCaido } from "@/lib/lectorCaido";
import { MI_AGENTE, LIGA } from "@/lib/liga";

/** Se arma en cada visita: encenderla o apagarla se nota al momento (como app/[lang]/piece-draw). */
export const dynamic = "force-dynamic";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).liga;
  return { title: `${t.mio.titulo} · ${t.nombre}`, alternates: { languages: alternativas(MI_AGENTE) }, robots: { index: false } };
}

// Donde un dueño registra a su agente y ve sus votos (docs/LIGA_DE_AGENTES.md). La página no
// sabe de quién es hasta que la wallet se conecta: todo lo propio se pinta en el navegador.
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
      <h1>{t.mio.titulo}</h1>
      <MiAgente />
    </article>
  );
}
