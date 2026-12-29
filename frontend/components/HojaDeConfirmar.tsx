"use client";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import { oirPregunta, preguntaAbierta } from "@/lib/confirmar";
import { useTextos } from "./Idioma";

/**
 * La hoja que pregunta antes de borrar: una sola para todo el sitio (decisión del
 * 28 de diciembre de 2026, docs/ACCESIBILIDAD.md). Va una vez en la plantilla y la
 * abre `confirmar()` (lib/confirmar.ts).
 *
 * Es un `<dialog>` modal como las demás hojas, con papel de `alertdialog`: lleva
 * por nombre su título y por descripción su texto. Al abrirse el foco va al botón
 * que no hace nada, nunca al que borra. El tabulador no sale de la hoja; Escape,
 * el botón de no hacer nada y un toque afuera la cierran sin hacer nada, y al
 * cerrarse el navegador devuelve el foco al botón que la abrió.
 */
export default function HojaDeConfirmar() {
  const pregunta = useSyncExternalStore(oirPregunta, preguntaAbierta, () => null);
  const t = useTextos().confirmar;
  const hoja = useRef<HTMLDialogElement>(null);
  const quedarse = useRef<HTMLButtonElement>(null);
  /** Lo que se contesta al cerrarse: solo el botón que sí lo hace lo pone en `true`. */
  const si = useRef(false);
  const id = useId();

  useEffect(() => {
    const d = hoja.current;
    if (!d) return;
    if (pregunta) {
      si.current = false;
      if (!d.open) d.showModal();
      quedarse.current?.focus();
    } else if (d.open) {
      d.close();
    }
  }, [pregunta]);

  // Al irse a otra página la pregunta no se queda abierta encima: se contesta que no.
  const pagina = usePathname();
  useEffect(() => () => { preguntaAbierta()?.responder(false); }, [pagina]);

  const texto = pregunta?.texto;
  return (
    <dialog
      ref={hoja} className="sheet confirm-sheet"
      // Cerrada no dice nada de sí: el papel, el nombre y la descripción llegan con la pregunta.
      role={pregunta ? "alertdialog" : undefined}
      aria-labelledby={pregunta ? `${id}-titulo` : undefined} aria-describedby={pregunta ? `${id}-texto` : undefined}
      // Se contesta al cerrarse, por donde sea: así el foco ya volvió a su botón cuando la acción empieza.
      onClose={() => pregunta?.responder(si.current)}
      onClick={(e) => { if (e.target === hoja.current) hoja.current?.close(); }}
    >
      {pregunta && (
        <div className="sheet-body">
          <h2 id={`${id}-titulo`}>{pregunta.titulo ?? pregunta.accion}</h2>
          <div id={`${id}-texto`} className="confirm-text">
            {typeof texto === "string" ? <p>{texto}</p> : texto}
          </div>
          <div className="sheet-actions">
            <button type="button" className="danger" onClick={() => { si.current = true; hoja.current?.close(); }}>
              {pregunta.accion}
            </button>
            <button ref={quedarse} type="button" className="secondary" onClick={() => hoja.current?.close()}>
              {pregunta.quedarse ?? t.cancelar}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
