// Esperar sin quedarse atrapado: lo que depende de otra app (Xaman), de otra
// pestaña o de la red siempre tiene un tope y una salida. Se prueba en
// espera.test.ts.

/** Lo que se lanza cuando la persona cancela una espera. */
export class Cancelada extends Error {
  constructor() {
    super("cancelada");
    this.name = "Cancelada";
  }
}

/** Espera a `promesa`, pero no más de `ms` ni después de que la persona cancele.
 * La promesa sigue su camino: quien llama decide qué hacer si termina tarde. */
export function conTope<T>(promesa: Promise<T>, ms: number, alVencer: () => Error, corte?: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const soltar = () => {
      clearTimeout(reloj);
      corte?.removeEventListener("abort", cancelar);
    };
    const cancelar = () => { soltar(); reject(new Cancelada()); };
    const reloj = setTimeout(() => { soltar(); reject(alVencer()); }, ms);
    promesa.then((v) => { soltar(); resolve(v); }, (e) => { soltar(); reject(e); });
    if (corte?.aborted) cancelar();
    else corte?.addEventListener("abort", cancelar, { once: true });
  });
}

/** Llama a `mira` cuando la persona vuelve a la página (`volvio`) y, con `cada`, también
 * cada tantos milisegundos mientras la página se ve. En el celular la pestaña se
 * duerme al pasar a Xaman y los mensajes de ese rato se pierden: hay que volver
 * a preguntar. Devuelve cómo dejar de mirar. */
export function alVolver(mira: (volvio: boolean) => void, cada = 0): () => void {
  const visible = () => document.visibilityState !== "hidden";
  const siSeVe = () => { if (visible()) mira(true); };
  window.addEventListener("focus", siSeVe);
  window.addEventListener("pageshow", siSeVe);
  window.addEventListener("online", siSeVe);
  document.addEventListener("visibilitychange", siSeVe);
  document.addEventListener("resume", siSeVe); // el celular la descongeló
  const reloj = cada ? setInterval(() => { if (visible()) mira(false); }, cada) : undefined;
  return () => {
    window.removeEventListener("focus", siSeVe);
    window.removeEventListener("pageshow", siSeVe);
    window.removeEventListener("online", siSeVe);
    document.removeEventListener("visibilitychange", siSeVe);
    document.removeEventListener("resume", siSeVe);
    clearInterval(reloj);
  };
}
