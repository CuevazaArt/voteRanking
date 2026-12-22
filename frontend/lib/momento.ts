// El momento del fan después de votar (docs/MOMENTO_DEL_FAN.md; puntos 41 y 20
// de la revisión de la alpha). Palabras de Juan: "en la conclusion de la
// votacion en el escenario y o piñata debe salir la reprecentacion del usuario
// su avatar para que se integre a la fiesta, luego lo que gano si es que gano".
//
// Aquí solo va el reloj: a qué segundo entra el avatar y a cuál sale lo que
// ganó. Después viene el Ranking Ribbon, cuando la fiesta termina
// (components/CintaTrasVotar.tsx). Lógica pura.

export type Fase = "espera" | "entra" | "premio";

/** Lo que dura la fiesta del voto confirmado, en segundos (lo mismo que lib/fiesta/voto.ts; una prueba lo cuida). */
export function duraLaFiesta(fuerza: number): number {
  const grande = Math.max(0, Math.min(1, (fuerza - 1) / 5));
  return 5.2 + 3 * grande;
}

/** A qué segundo de la fiesta entra el avatar y a cuál sale su premio. */
export function tiemposDelMomento(fuerza: number, breve = false): { avatar: number; premio: number } {
  // La versión breve, para quien ya votó varias veces hoy: todo llega enseguida.
  if (breve) return { avatar: 0.25, premio: 1.1 };
  return { avatar: 1.6, premio: duraLaFiesta(fuerza) * 0.62 };
}

/** Desde qué voto del día, en este navegador, el momento va en su versión breve. */
export const VOTOS_PARA_LA_BREVE = 5;
export const CLAVE_DE_VOTOS_DE_HOY = "vr-votos-hoy";

/** Cuenta un voto más del día (hora local) y dice cuántos van. `guardado` es lo que había. */
export function otroVotoDeHoy(guardado: string | null, ahora = new Date()): { cuenta: number; guardar: string } {
  const hoy = `${ahora.getFullYear()}-${ahora.getMonth() + 1}-${ahora.getDate()}`;
  let antes = 0;
  try {
    const v: unknown = JSON.parse(guardado ?? "");
    if (v && typeof v === "object" && (v as { dia?: unknown }).dia === hoy) {
      const n = (v as { n?: unknown }).n;
      if (typeof n === "number" && Number.isInteger(n) && n > 0) antes = n;
    }
  } catch {
    // Nada guardado, o algo ilegible: empieza la cuenta.
  }
  return { cuenta: antes + 1, guardar: JSON.stringify({ dia: hoy, n: antes + 1 }) };
}

/** Lo más largo que puede ser la frase para el favorito: una línea, como un grito de apoyo. */
export const LARGO_DE_LA_FRASE = 140;
