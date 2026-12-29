// Leer del lector con caché, sin enseñar datos viejos a la primera visita.
//
// Con `revalidate`, Next guarda cada lectura y, cuando vence, todavía entrega la
// guardada una vez más mientras pide la nueva por detrás. En un tema tranquilo
// esa "una vez más" podía ser de horas: el 24 de diciembre de 2026 un tema salió
// con 0 votos 47 minutos después de recibir el suyo. Aquí se mira la hora de lo
// guardado: si ya venció, se pide otra vez y se espera la respuesta.
//
// La segunda lectura también va a la caché, con la vuelta del reloj en la
// dirección, y las visitas que llegan mientras viene en camino esperan la misma:
// por muchas que sean, suman una sola lectura de la base. Si el lector no
// contesta, queda lo guardado: un dato de hace rato es mejor que ninguno.

import { conTope } from "./espera.ts";

export type Traer = (url: string, init?: RequestInit & { next?: { revalidate: number } }) => Promise<Response>;

/** Lo que se espera la lectura nueva antes de conformarse con la guardada. */
export const ESPERA_AL_DIA_MS = 5_000;

/** Lo que se espera la primera lectura. Pasado esto, el lector cuenta como caído y la página lo dice. */
export const ESPERA_DEL_LECTOR_MS = 10_000;

/**
 * Lo que tarda en ser seguro que una lectura nueva trae un voto recién contado:
 * lo que dura lo guardado, más la gracia.
 */
export const VOTO_A_LA_VISTA_MS = 17_000;

/** Las lecturas nuevas que vienen en camino, por dirección. */
const enCamino = new Map<string, Promise<Response>>();

/** Cuántos segundos tiene una respuesta, según la hora que le puso el lector. Sin hora, `null`. */
export function edadDe(res: Pick<Response, "headers">, ahora: number): number | null {
  const puesta = Date.parse(res.headers.get("date") ?? "");
  return Number.isNaN(puesta) ? null : (ahora - puesta) / 1000;
}

export async function traerAlDia(
  url: string, init: RequestInit, segundos: number,
  { traer = fetch as Traer, reloj = Date.now, espera = ESPERA_DEL_LECTOR_MS }: { traer?: Traer; reloj?: () => number; espera?: number } = {},
): Promise<Response> {
  // Sin señal en el pedido: Next junta las lecturas iguales de una página solo si no la llevan.
  const guardada = await conTope(traer(url, { ...init, next: { revalidate: segundos } }), espera, () => new Error("El lector tarda demasiado"));
  const ahora = reloj();
  const edad = edadDe(guardada, ahora);
  // Un segundo de gracia: la hora del lector viene sin fracciones.
  if (edad === null || edad <= segundos + 1) return guardada;
  const vuelta = Math.floor(ahora / (segundos * 1000));
  const direccion = `${url}${url.includes("?") ? "&" : "?"}vuelta=${vuelta}`;
  try {
    let lectura = enCamino.get(direccion);
    if (!lectura) {
      lectura = traer(direccion, { ...init, next: { revalidate: segundos }, signal: AbortSignal.timeout(ESPERA_AL_DIA_MS) });
      enCamino.set(direccion, lectura);
      const llego = () => { enCamino.delete(direccion); };
      lectura.then(llego, llego);
    }
    const nueva = (await lectura).clone(); // el cuerpo de una respuesta se lee una vez: cada quien, su copia
    // Un 404 también es una respuesta: el tema ya no está.
    return nueva.ok || nueva.status === 404 ? nueva : guardada;
  } catch {
    return guardada;
  }
}
