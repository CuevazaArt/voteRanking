"use client";
import Banderines from "@/components/Banderines";
import { Enlace, useTextos } from "@/components/Idioma";
import SoloElAdmin from "@/components/SoloElAdmin";
import Teatro from "@/components/Teatro";
import { IMAGENES } from "@/lib/imagenes";
import { colorFor } from "@/lib/palette";
import { contiendaEn, conMuchos, disputaDeMuestra, VISTAS_DE_PRUEBA, type VistaDePrueba } from "@/lib/teatro/disputa";
import T from "@/lib/teatro/escenario";
import { pruebaDe } from "@/lib/todos";

type Valor = string | string[] | undefined;
type Props = { view?: Valor; ver?: Valor; pieces?: Valor };

// La página de prueba del teatro (/theater), solo para el admin (components/SoloElAdmin.tsx).
// La muestra se arma aquí, en el navegador, y no en la página: así la contienda
// inventada no viaja en el HTML que recibe quien no es admin.
export default function MuestraDeTeatro(props: Props) {
  return <SoloElAdmin titulo={useTextos().teatroPrueba.titulo}><TeatroDePrueba {...props} /></SoloElAdmin>;
}

// El teatro de la portada con una contienda inventada (la de la muestra), para
// ver cada una de sus escenas sin esperar a que haya votos así. Usa el mismo
// componente y el mismo criterio que la portada (lib/teatro/disputa.ts).
function TeatroDePrueba({ view, ver, pieces }: Props) {
  const todos = useTextos();
  const t = todos.teatroPrueba;
  // `?ver=calma` is the old Spanish address of the calm view: it still works.
  const vista: VistaDePrueba = ver === "calma" ? "calm" : VISTAS_DE_PRUEBA.find((v) => v === view) ?? "close";
  const corta = disputaDeMuestra(contiendaEn(vista, T.CONTIENDA));
  const vistas: Record<VistaDePrueba, string> = {
    close: t.fiesta, calm: t.calma, none: todos.teatro.ceja(0), one: todos.teatro.ceja(1), tie: todos.teatro.lienzo.empate,
  };
  // `?pieces=1000`: la cinta con muchos candidatos inventados (docs/CINTA_DE_TODOS.md).
  const muchos = pruebaDe(pieces);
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
