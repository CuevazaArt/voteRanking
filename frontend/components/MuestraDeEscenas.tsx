"use client";
import Banderines from "@/components/Banderines";
import Escenas from "@/components/Escenas";
import { useIdioma, useTextos } from "@/components/Idioma";
import SoloElAdmin from "@/components/SoloElAdmin";

// La página de prueba de las animaciones (/animations), solo para el admin (components/SoloElAdmin.tsx).
// Las siete animaciones elaboradas del banco de contenido (lib/escenas), para
// verlas en el sitio antes de llevarlas a sus momentos de verdad.
export default function MuestraDeEscenas() {
  const t = useTextos().escenasPrueba;
  const idioma = useIdioma();
  return (
    <SoloElAdmin titulo={t.titulo}>
      <section className="hero escenas-pagina" aria-labelledby="titulo">
        <Banderines />
        <h1 id="titulo">{t.titulo}</h1>
        <p className="lead">{t.entrada}</p>
        <Escenas lengua={idioma} />
      </section>
    </SoloElAdmin>
  );
}
