"use client";
import { useEffect } from "react";
import { alPintar, elBotonDelMenu, enfocarElPrimero } from "@/lib/foco";

/**
 * Al cerrarse una hoja, el foco vuelve a donde estaba antes de abrirla. El navegador ya lo hace,
 * salvo cuando una hoja se abrió desde otra: el botón que recuerda se fue con la primera, y el
 * teclado quedaba en ninguna parte. No mueve la página ni toca un foco que ya está puesto.
 */
export default function FocoDeVuelta() {
  useEffect(() => {
    let fuera: HTMLElement | null = null;
    const alEnfocar = (e: FocusEvent) => {
      const en = e.target;
      if (en instanceof HTMLElement && !en.closest("dialog")) fuera = en;
    };
    const alCerrar = (e: Event) => {
      if (!(e.target instanceof HTMLDialogElement)) return;
      alPintar(() => {
        if (document.activeElement !== document.body || document.querySelector("dialog[open]")) return;
        enfocarElPrimero(fuera, elBotonDelMenu());
      });
    };
    document.addEventListener("focusin", alEnfocar);
    document.addEventListener("close", alCerrar, true); // el cierre de una hoja no sube: se oye al bajar
    return () => {
      document.removeEventListener("focusin", alEnfocar);
      document.removeEventListener("close", alCerrar, true);
    };
  }, []);
  return null;
}
