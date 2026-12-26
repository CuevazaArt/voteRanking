"use client";
import { esLaUltima } from "@/lib/misiones/dibujos";
import type { Rama } from "@/lib/misiones";
import { duracionDePieza, notasDePieza } from "@/lib/misiones/sonidos";
import { audition } from "@/lib/sound";
import { useTextos } from "./Idioma";

// El arte del árbol de logros (docs/MISIONES.md, "El arte"; punto 37 de la
// revisión de la alpha): los peldaños que ya subió cada pieza, el emblema de cada rama,
// el tronco que las une y el botón que toca la tonada. Todo es adorno salvo el
// botón: lo que cuenta ya va escrito junto a cada pieza.

/**
 * Los peldaños bajo la pieza: uno por cada etapa que ya lleva. No se pintan los
 * que faltan, porque cuántos son es un secreto: mientras la pieza no termine,
 * al final va uno que late, y cuando termina, todos se vuelven de oro.
 */
export function Peldanos({ pieza, etapa }: { pieza: string; etapa: number }) {
  if (etapa <= 0) return null;
  return (
    <span className="mision-peldanos" aria-hidden="true">
      {Array.from({ length: etapa }, (_, i) => <i key={i} data-hecho="true" />)}
      {!esLaUltima(pieza, etapa) && <i data-misterio="true" />}
    </span>
  );
}

const EMBLEMAS: Record<Rama, string> = {
  // Un brote: de aquí sale todo.
  root: "M12 21V11M12 13C12 8 8 6 4 6C4 10 7 13 12 13ZM12 11C12 7 15 4 20 4C20 9 16 11 12 11Z",
  // Una brújula.
  explore: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18ZM15.5 8.5L13.6 13.6L8.5 15.5L10.4 10.4Z",
  // Un escudo con corazón: respaldar.
  back: "M12 3L20 6V11.5C20 16.5 16.5 19.6 12 21C7.5 19.6 4 16.5 4 11.5V6ZM12 15.6L8.6 12.2A2 2 0 0 1 12 10.2A2 2 0 0 1 15.4 12.2Z",
  // Dos globos de conversación.
  community: "M4 5H15V13H9L6 16V13H4ZM11 15.5V17H16L18.5 19.5V17H20V9.5H17.5",
  // Una flecha que vuelve.
  return: "M19.5 12A7.5 7.5 0 1 1 16.8 6.2M17.5 2.5V6.8H13.2",
  // Un libro abierto: el ledger.
  ledger: "M12 6.5C9.5 4.6 6 4.4 3 5.5V18.5C6 17.4 9.5 17.6 12 19.5C14.5 17.6 18 17.4 21 18.5V5.5C18 4.4 14.5 4.6 12 6.5ZM12 6.5V19.5M15 9.5H18M15 13H18M6 9.5H9M6 13H9",
};

/** El emblema de una rama, de su color. */
export function EmblemaDeRama({ rama }: { rama: Rama }) {
  return (
    <span className="rama-emblema" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="24" height="24" focusable="false">
        <path d={EMBLEMAS[rama]} fill="none" stroke="var(--rama)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

/** El tronco: baja de la raíz y se abre hacia las ramas. `vivo`: la raíz ya empezó. */
export function Tronco({ vivo }: { vivo: boolean }) {
  const apagado = vivo ? undefined : "4 8";
  return (
    <svg className="arbol-tronco" viewBox="0 0 100 46" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path className="tronco-angosto" d="M50 0V46" stroke={vivo ? "var(--turquesa)" : "var(--line-campo)"} strokeDasharray={apagado} />
      <path className="tronco-ancho" d="M50 0V12C50 30 25 20 25 46" stroke={vivo ? "var(--turquesa)" : "var(--line-campo)"} strokeDasharray={apagado} />
      <path className="tronco-ancho" d="M50 0V12C50 30 75 20 75 46" stroke={vivo ? "var(--rosa)" : "var(--line-campo)"} strokeDasharray={apagado} />
      <path className="tronco-ancho" d="M50 0V13" stroke={vivo ? "var(--cempasuchil)" : "var(--line-campo)"} strokeDasharray={apagado} />
    </svg>
  );
}

/**
 * Toca la tonada de la pieza en su etapa (lib/misiones/sonidos.ts). Suena
 * porque alguien tocó el botón, como en la página de la identidad: no mira si
 * el sonido del sitio está encendido.
 */
export function BotonDeTonada({ pieza, etapa, objeto, alSonar }: {
  pieza: string; etapa: number; objeto: string; alSonar?: (segundos: number) => void;
}) {
  const t = useTextos().misiones;
  return (
    <button type="button" className="secondary mision-sonar" aria-label={t.pieza.sonar(objeto)}
            onClick={() => { audition(notasDePieza(pieza, etapa)); alSonar?.(duracionDePieza(pieza, etapa)); }}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
        <path d="M9 18V6L19 4V16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx="6.5" cy="18" rx="3" ry="2.4" fill="currentColor" />
        <ellipse cx="16.5" cy="16" rx="3" ry="2.4" fill="currentColor" />
      </svg>
    </button>
  );
}
