"use client";
import { useEffect, useState } from "react";
import { rangoOficial } from "@/lib/explorer";
import { fechaOficial, zonaValida, type OpcionesDeFecha } from "@/lib/fechas";
import { useTextos } from "./Idioma";

// Las fechas en pantalla (lib/fechas.ts): la oficial en UTC y, ya en el
// navegador, la equivalencia en la hora de quien visita.

/**
 * La zona horaria de quien visita, o null hasta que la página monta. El
 * servidor no la conoce: si se calculara antes, el primer pintado del
 * navegador no coincidiría con el HTML del servidor.
 */
export function useZonaLocal(): string | null {
  const [zona, setZona] = useState<string | null>(null);
  useEffect(() => {
    try {
      const deAqui = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (zonaValida(deAqui)) setZona(deAqui);
    } catch {
      // Sin zona conocida se queda solo la fecha UTC.
    }
  }, []);
  return zona;
}

/** Una fecha como la dice el sitio, para usarla desde páginas del servidor. */
export function Fecha({ iso, hora, estilo }: { iso: string } & Pick<OpcionesDeFecha, "hora" | "estilo">) {
  const t = useTextos();
  const zona = useZonaLocal();
  return <time dateTime={iso}>{fechaOficial(iso, t, { zona, hora, estilo })}</time>;
}

/** Las fechas de una temporada; con `numero`, dentro de "Temporada 2: …". */
export function RangoDeTemporada({ inicio, fin, numero }: { inicio: string; fin: string | null; numero?: number }) {
  const t = useTextos();
  const zona = useZonaLocal();
  const rango = rangoOficial(inicio, fin, t, zona);
  return <>{numero === undefined ? rango : t.ranking.datos.temporada(numero, rango)}</>;
}
