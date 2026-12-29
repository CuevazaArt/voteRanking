"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { cue } from "@/lib/sound";
import { useTextos } from "./Idioma";

const ID = "menu-del-sitio";

/** Lo cierra, si está abierto. */
export function cerrarMenu() {
  const hoja = document.getElementById(ID);
  // En un navegador sin popover la selección no existe y el menú está siempre a la vista.
  try { if (hoja?.matches(":popover-open")) hoja.hidePopover(); } catch { /* sin popover */ }
}

/**
 * El menú del celular (docs/PUERTAS.md): un botón que guarda los enlaces, el idioma, la
 * cuenta y lo demás del sitio. Es un popover del navegador: abre sin JavaScript, se cierra
 * con Escape o tocando fuera, y devuelve el foco. En pantallas anchas no hay botón y lo de
 * adentro se pinta en la cabecera, como siempre (app/globals.css).
 */
export default function Menu({ children }: { children: ReactNode }) {
  const t = useTextos().cabecera;
  const pagina = usePathname();
  // Solo al cambiar de página: abre sin JavaScript, y quien lo tocó antes de que la página terminara de
  // cargar veía que se cerraba solo.
  const vista = useRef(pagina);
  useEffect(() => {
    if (vista.current === pagina) return;
    vista.current = pagina;
    cerrarMenu();
  }, [pagina]);
  return (
    <>
      <button type="button" className="menu-boton" popoverTarget={ID} onClick={() => cue("tap")}>
        <svg viewBox="0 0 20 20" width={22} height={22} aria-hidden="true" focusable="false"><path d="M3 5.5h14M3 10h14M3 14.5h14" /></svg>
        <span className="sr-only">{t.menu}</span>
      </button>
      {/* Un enlace de la misma página (#topics) no cambia de dirección: se cierra al tocarlo. */}
      <div id={ID} className="menu-hoja" popover="auto"
           onClick={(e) => { if ((e.target as Element).closest("a") && !(e.target as Element).closest(".idioma")) cerrarMenu(); }}>
        {children}
      </div>
    </>
  );
}
