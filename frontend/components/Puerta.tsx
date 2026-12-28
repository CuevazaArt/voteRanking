"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cue } from "@/lib/sound";
import { laPuertaDe } from "@/lib/puertas";

type Props = {
  /** La dirección de la puerta (#my-ribbon). Llegar con ella, o con la de algo que está adentro, la abre. */
  id: string;
  titulo: ReactNode;
  /** Qué hay adentro, en pocas palabras, para decidir sin abrir. */
  nota?: ReactNode;
  abierta?: boolean;
  /** Lo de adentro se monta hasta que alguien abre. `antes` es lo que hay mientras tanto. */
  perezosa?: boolean;
  antes?: ReactNode;
  /** El dedo o el foco se acercan: buen momento para pedir lo de adentro. */
  alAcercarse?(): void;
  className?: string;
  children: ReactNode;
};

/**
 * Una puerta (docs/PUERTAS.md): una parte de la página que se guarda detrás de su
 * nombre. Decisión del 28 de diciembre de 2026: se pliega para todos. Nada se borra: es un
 * <details> del navegador, así que funciona con teclado, con lector de pantalla y sin
 * JavaScript, y lo que guarda viaja en la página para los buscadores.
 */
export default function Puerta({ id, titulo, nota, abierta: alEmpezar = false, perezosa, antes, alAcercarse, className, children }: Props) {
  const seccion = useRef<HTMLElement>(null);
  const hoja = useRef<HTMLDetailsElement>(null);
  const [abierta, setAbierta] = useState(alEmpezar);
  const [vista, setVista] = useState(alEmpezar);

  useEffect(() => {
    const abre = (ancla: string) => {
      const destino = laPuertaDe(ancla, seccion.current);
      if (!destino || !hoja.current) return null;
      hoja.current.open = true;
      setAbierta(true);
      setVista(true);
      return destino;
    };
    // Quien la abrió antes de que la página respondiera ya la ve abierta.
    if (hoja.current?.open) { setAbierta(true); setVista(true); }
    // Al llegar con la dirección de algo guardado, el navegador no pudo bajar hasta ahí: estaba cerrado.
    const llega = () => { abre(window.location.hash)?.scrollIntoView({ block: "start" }); };
    llega();
    // Un enlace de la misma página se atiende antes de que el navegador lo siga: así baja al lugar correcto.
    const toca = (e: MouseEvent) => {
      const enlace = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href*='#']");
      if (enlace && enlace.pathname === window.location.pathname) abre(enlace.hash);
    };
    document.addEventListener("click", toca, true);
    window.addEventListener("hashchange", llega);
    return () => { document.removeEventListener("click", toca, true); window.removeEventListener("hashchange", llega); };
  }, []);

  const acercarse = alAcercarse && { onPointerEnter: alAcercarse, onTouchStart: alAcercarse, onFocus: alAcercarse };
  return (
    <section ref={seccion} id={id} className={className ? `puerta ${className}` : "puerta"} aria-labelledby={`${id}-puerta`}>
      <details ref={hoja} open={abierta}
               onToggle={(e) => {
                 if (e.target !== hoja.current) return; // la de adentro avisa por su cuenta
                 setAbierta(hoja.current.open);
                 if (hoja.current.open) setVista(true);
               }}>
        <summary onClick={() => cue("tap")} {...acercarse}>
          <h2 id={`${id}-puerta`}>{titulo}</h2>
          {nota && <span className="puerta-nota">{nota}</span>}
        </summary>
        <div className="puerta-adentro">{perezosa && !vista ? antes : children}</div>
      </details>
    </section>
  );
}
