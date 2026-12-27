import Banderines from "@/components/Banderines";
import { Enlace } from "@/components/Idioma";
import Teatro from "@/components/Teatro";
import { alternativas, textos } from "@/lib/i18n";
import { IMAGENES } from "@/lib/imagenes";
import { colorFor } from "@/lib/palette";
import { contiendaEn, conMuchos, disputaDeMuestra, VISTAS_DE_PRUEBA, type VistaDePrueba } from "@/lib/teatro/disputa";
import T from "@/lib/teatro/escenario";
import { pruebaDe } from "@/lib/todos";

type Params = Promise<{ lang: string }>;
type SearchParams = Promise<{ view?: string | string[]; ver?: string | string[]; pieces?: string | string[] }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).teatroPrueba;
  // Es una página de prueba con datos inventados: no se ofrece a los buscadores.
  return { title: t.titulo, robots: { index: false, follow: false }, alternates: { languages: alternativas("/theater") } };
}

// El teatro de la portada con una contienda inventada (la de la muestra), para
// ver cada una de sus escenas sin esperar a que haya votos así. Usa el mismo
// componente y el mismo criterio que la portada (lib/teatro/disputa.ts).
export default async function TeatroDePrueba({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { lang } = await params;
  const todos = textos(lang);
  const t = todos.teatroPrueba;
  const sp = await searchParams;
  // `?ver=calma` is the old Spanish address of the calm view: it still works.
  const vista: VistaDePrueba = sp.ver === "calma" ? "calm" : VISTAS_DE_PRUEBA.find((v) => v === sp.view) ?? "close";
  const corta = disputaDeMuestra(contiendaEn(vista, T.CONTIENDA));
  const vistas: Record<VistaDePrueba, string> = {
    close: t.fiesta, calm: t.calma, none: todos.teatro.ceja(0), one: todos.teatro.ceja(1), tie: todos.teatro.lienzo.empate,
  };
  // `?pieces=1000`: la cinta con muchos candidatos inventados (docs/CINTA_DE_TODOS.md).
  const muchos = pruebaDe(sp.pieces);
  const disputa = muchos ? conMuchos(corta, muchos, Object.keys(IMAGENES), todos.todos.candidatoDePrueba, colorFor) : corta;
  return (
    <section className="hero" aria-labelledby="titulo">
      <Banderines />
      <h1 id="titulo">{t.titulo}</h1>
      <p className="lead">{t.entrada}</p>
      {muchos && <p className="demo" role="note">{todos.todos.muestraGrande(muchos)}</p>}
      <ul className="chips" aria-label={t.verComo}>
        {VISTAS_DE_PRUEBA.map((v) => (
          <li key={v}><Enlace href={v === "close" ? "/theater" : `/theater?view=${v}`} className="chip" aria-current={v === vista ? "page" : undefined}>{vistas[v]}</Enlace></li>
        ))}
      </ul>
      <Teatro key={vista} disputa={disputa} muestra />
    </section>
  );
}
