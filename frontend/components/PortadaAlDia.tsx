"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

// La portada se vuelve a pedir cada 15 segundos (igual que su caché), solo mientras la pestaña está a la vista.
const REFRESH_MS = 15_000;
/** Un toque reciente sobre una lista: quien acaba de tocarla suele ir por otro. */
const TOQUE_RECIENTE_MS = 5_000;
/** Vueltas que se deja pasar a quien está sobre la lista. Después se pone al día aunque siga ahí. */
const ESPERAS = 3;

/** Las listas que se reordenan (components/VoteArena.tsx). */
const LISTA = "[data-toques]";

export default function PortadaAlDia() {
  const router = useRouter();
  useEffect(() => {
    let toque = 0;
    let esperas = 0;
    const tocar = (e: Event) => { if ((e.target as Element | null)?.closest?.(LISTA)) toque = Date.now(); };
    // Con el dedo, el ratón o el foco sobre la lista, reordenarla cambia de lugar el botón que se iba a tocar.
    const ocupada = () => Date.now() - toque < TOQUE_RECIENTE_MS
      || (matchMedia("(hover: hover)").matches && document.querySelector(`${LISTA}:hover`) !== null)
      || document.querySelector(`${LISTA} :focus-visible`) !== null;
    const reloj = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (ocupada() && esperas < ESPERAS) { esperas += 1; return; }
      esperas = 0;
      router.refresh();
    }, REFRESH_MS);
    document.addEventListener("pointerdown", tocar, { passive: true });
    return () => { clearInterval(reloj); document.removeEventListener("pointerdown", tocar); };
  }, [router]);
  return null;
}
