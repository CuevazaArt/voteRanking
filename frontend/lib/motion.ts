"use client";
import { useEffect, useState } from "react";
import { alCambiarAnimaciones, animacionesEnPausa } from "./animaciones";

/**
 * Si las animaciones están en pausa: `null` mientras la página todavía no lo
 * sabe (en el servidor y en el primer cuadro), después `true` o `false`.
 */
export function useAnimacionesEnPausa(): boolean | null {
  const [pausa, setPausa] = useState<boolean | null>(null);
  useEffect(() => {
    const leer = () => setPausa(animacionesEnPausa());
    leer();
    return alCambiarAnimaciones(leer);
  }, []);
  return pausa;
}

/**
 * Verdadero si no hay que animar: la persona pausó las animaciones con el
 * botón de la cabecera, o pidió "reducir movimiento" en su sistema y no las
 * reanudó aquí (lib/animaciones.ts).
 */
export function useReducedMotion(): boolean {
  return useAnimacionesEnPausa() === true;
}
