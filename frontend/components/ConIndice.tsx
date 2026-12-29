"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTextos } from "./Idioma";

export type Seccion = { /** El id de su título. */ id: string; titulo: string };

/**
 * Una guía larga con su índice al lado (docs/BIENVENIDA.md): en una computadora el
 * tercio que quedaba vacío a la derecha lleva los títulos de la página, para saltar de uno a
 * otro y saber en cuál se va. En pantallas angostas no sale: ahí la guía ocupa todo el ancho.
 * Los enlaces funcionan sin JavaScript; lo único que hace el guion es marcar la sección a la vista.
 */
export default function ConIndice({ secciones, caja, children }: { secciones: readonly Seccion[]; /** Va debajo del índice. */ caja?: ReactNode; children: ReactNode }) {
  const t = useTextos().guia.indice;
  const [actual, setActual] = useState(secciones[0]?.id ?? "");
  const lado = useRef<HTMLDivElement>(null);
  const ids = secciones.map((s) => s.id).join("|");
  useEffect(() => {
    let cuadro = 0;
    const mira = () => {
      cuadro = 0;
      if (!lado.current?.offsetParent) return; // no se ve: no hay qué marcar
      const lista = ids.split("|");
      const alFinal = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const pasados = lista.filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < 160);
      setActual((alFinal && window.scrollY > 0 ? lista.at(-1) : pasados.at(-1) ?? lista[0]) ?? "");
    };
    const pide = () => { cuadro ||= requestAnimationFrame(mira); };
    mira();
    window.addEventListener("scroll", pide, { passive: true });
    window.addEventListener("resize", pide);
    return () => { cancelAnimationFrame(cuadro); window.removeEventListener("scroll", pide); window.removeEventListener("resize", pide); };
  }, [ids]);
  return (
    <div className="con-indice">
      {children}
      <div className="indice-lado" ref={lado}>
        <nav className="card" aria-labelledby="indice-titulo">
          <h2 id="indice-titulo">{t.titulo}</h2>
          <ul>
            {secciones.map((s) => (
              <li key={s.id}><a href={`#${s.id}`} aria-current={s.id === actual ? "location" : undefined}>{s.titulo}</a></li>
            ))}
          </ul>
        </nav>
        {caja}
      </div>
    </div>
  );
}
