"use client";
import Banderines from "@/components/Banderines";
import Fiestas from "@/components/Fiestas";
import { useTextos } from "@/components/Idioma";
import SoloElAdmin from "@/components/SoloElAdmin";

// La página de prueba de las fiestas (/parties), solo para el admin (components/SoloElAdmin.tsx).
// Todas las fiestas del sitio con su botón, y la cuenta regresiva del cierre
// en cada una de sus etapas: para verlas en movimiento y decidir su intensidad.
export default function MuestraDeFiestas() {
  const t = useTextos().fiestasPrueba;
  return (
    <SoloElAdmin titulo={t.titulo}>
      <section className="hero" aria-labelledby="titulo">
        <Banderines />
        <h1 id="titulo">{t.titulo}</h1>
        <p className="lead">{t.entrada}</p>
      </section>
      <Fiestas />
    </SoloElAdmin>
  );
}
