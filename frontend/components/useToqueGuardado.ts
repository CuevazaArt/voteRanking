"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { responderToque, yaResponde } from "@/lib/toqueGuardado";

/**
 * Responde el toque que llegó antes de que esta parte terminara de cargar
 * (lib/toqueGuardado.ts). `listo`: ya se sabe lo necesario para responderlo bien;
 * con `tope`, no se espera más que eso. `vale`: el toque todavía tiene sentido.
 */
export function useToqueGuardado(zona: RefObject<HTMLElement | null>, listo: boolean, { vale = true, tope }: { vale?: boolean; tope?: number } = {}) {
  const [vencio, setVencio] = useState(false);
  const sirve = useRef(vale);
  sirve.current = vale;
  useEffect(() => {
    yaResponde(zona.current);
    if (tope === undefined) return;
    const reloj = setTimeout(() => setVencio(true), tope);
    return () => clearTimeout(reloj);
  }, [zona, tope]);
  useEffect(() => {
    if (!listo && !vencio) return;
    // Un paso después: lo que se abre solo al saberse quién entró va primero.
    const reloj = setTimeout(() => responderToque(zona.current, sirve.current), 0);
    return () => clearTimeout(reloj);
  }, [zona, listo, vencio]);
}
