"use client";
import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { useTextos } from "./Idioma";

/**
 * Una hoja que sube desde abajo, como la del voto (`dialog.sheet`). Está abierta
 * mientras esté puesta: quien la usa la quita al recibir `onClose`. Al irse
 * devuelve el foco a donde estaba.
 */
export default function Hoja({ titulo, bajo, onClose, children }: {
  titulo: ReactNode;
  /** El renglón bajo el título: de qué tema se trata. */
  bajo?: ReactNode;
  onClose(): void;
  children: ReactNode;
}) {
  const cerrar = useTextos().voto.hoja.cerrar;
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const id = useId();
  useEffect(() => {
    const d = dialog.current;
    if (!d || d.open) return;
    d.showModal();
    heading.current?.focus();
  }, []);
  // Antes de salir del documento: si no se cierra, el navegador no devuelve el foco.
  useLayoutEffect(() => {
    const d = dialog.current;
    return () => { if (d?.open) d.close(); };
  }, []);
  return (
    <dialog
      ref={dialog} className="sheet" aria-labelledby={id}
      // Una hoja abierta encima de esta (la de compartir) sube su cierre hasta aquí: no es el de esta.
      onClose={(e) => { if (e.target === dialog.current) onClose(); }}
      onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}
    >
      <div className="sheet-body">
        <button type="button" className="sheet-close" onClick={() => dialog.current?.close()}>
          <span aria-hidden="true">✕</span><span className="sr-only">{cerrar}</span>
        </button>
        <h2 id={id} ref={heading} tabIndex={-1}>{titulo}</h2>
        {bajo && <p className="sheet-ranking">{bajo}</p>}
        {children}
      </div>
    </dialog>
  );
}
