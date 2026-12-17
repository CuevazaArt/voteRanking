import Banderines from "@/components/Banderines";
import { Enlace } from "@/components/Idioma";
import Teatro from "@/components/Teatro";
import { alternativas, textos } from "@/lib/i18n";
import { contiendaTranquila, disputaDeMuestra } from "@/lib/teatro/disputa";
import T from "@/lib/teatro/escenario";

type Params = Promise<{ lang: string }>;
type SearchParams = Promise<{ view?: string | string[]; ver?: string | string[] }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).teatroPrueba;
  // Es una página de prueba con datos inventados: no se ofrece a los buscadores.
  return { title: t.titulo, robots: { index: false, follow: false }, alternates: { languages: alternativas("/theater") } };
}

// El teatro de la portada con una contienda inventada (la de la muestra), para
// verlo antes de que haya votos reales. Usa el mismo componente y el mismo
// criterio que la portada (lib/teatro/disputa.ts).
export default async function TeatroDePrueba({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { lang } = await params;
  const t = textos(lang).teatroPrueba;
  // `?ver=calma` is the old Spanish address of the calm view: it still works.
  const sp = await searchParams;
  const calma = sp.view === "calm" || sp.ver === "calma";
  const disputa = disputaDeMuestra(calma ? contiendaTranquila(T.CONTIENDA) : T.CONTIENDA);
  return (
    <section className="hero" aria-labelledby="titulo">
      <Banderines />
      <h1 id="titulo">{t.titulo}</h1>
      <p className="lead">{t.entrada}</p>
      <ul className="chips" aria-label={t.verComo}>
        <li><Enlace href="/theater" className="chip" aria-current={calma ? undefined : "page"}>{t.fiesta}</Enlace></li>
        <li><Enlace href="/theater?view=calm" className="chip" aria-current={calma ? "page" : undefined}>{t.calma}</Enlace></li>
      </ul>
      <Teatro key={disputa.estado} disputa={disputa} muestra />
    </section>
  );
}
