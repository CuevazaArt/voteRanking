// Cuándo el sitio se niega a enseñar el catálogo de ejemplo.
//
// lib/demo.ts existe para ver la interfaz mientras se desarrolla, sin lector:
// trae magos, monstruos y aurigas de leyenda, que no son el contenido del sitio. En el sitio
// publicado eso no se enseña nunca (render.yaml dice lo mismo del lado del
// lector). Si ahí el lector no contesta y no hay nada guardado, la página falla
// a propósito: Next sigue entregando la última copia buena y, si no la hay,
// sale app/[lang]/error.tsx, que lo dice y deja reintentar. Lógica pura.

/** El lector no contestó y no hay nada guardado que enseñar. */
export class LectorCaido extends Error {
  constructor(ruta: string) {
    super(`El lector no contestó: ${ruta}`);
    this.name = "LectorCaido";
  }
}

type Entorno = { VERCEL?: string; NEXT_PHASE?: string };

/**
 * Verdadero en el servidor del sitio publicado. Vercel pone VERCEL=1 en todo lo
 * que publica; las pruebas y la computadora de quien desarrolla no lo llevan.
 * Mientras Vercel compila no se falla: una caída de segundos tumbaría la
 * publicación, y la página se rehace sola a los 15 segundos.
 */
export function sinEjemplos(entorno: Entorno, enNavegador: boolean): boolean {
  return !enNavegador && entorno.VERCEL === "1" && entorno.NEXT_PHASE !== "phase-production-build";
}

/** Marca un respaldo como "de ejemplo": el que no se enseña en el sitio publicado. */
export function ejemplo<T>(respaldo: () => T): () => T {
  return Object.assign(respaldo, { deEjemplo: true as const });
}

export const esDeEjemplo = (respaldo: unknown): boolean =>
  typeof respaldo === "function" && (respaldo as { deEjemplo?: boolean }).deEjemplo === true;
