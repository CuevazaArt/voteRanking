// Abrir al toque (docs/ABRIR_AL_TOQUE.md): lo que se ve entre tocar un enlace y
// que llegue la página, y el tema siguiente que se deja listo tras votar. Aquí
// va la parte sin pantalla; se prueba en abrir.test.ts.

export const APERTURA = {
  /** Una página que ya estaba lista llega antes de esto: sin silueta no hay parpadeo. */
  asoma: 120,
  /** Pasado esto la silueta se quita y deja usar la página de antes: nadie se queda atrapado. */
  rinde: 8_000,
  /** Tras contar el voto la página se refresca, y eso vacía lo que Next tenía listo: se pide después. */
  trasElVoto: 2_500,
  /** Se vuelve a mirar por si otro refresco lo vació; si sigue listo, no se pide nada. */
  repaso: 5_000,
  hasta: 45_000,
  /** Una copia más vieja que esto se vuelve a pedir en silencio al llegar. */
  fresca: 15_000,
};

export type Forma = "tema" | "pagina";

const soloRuta = (destino: string) => destino.replace(/[?#].*$/, "").replace(/(.)\/$/, "$1") || "/";

/** Qué silueta toca al ir a `destino`. null: es la misma página (otra vista, una
 * temporada o un ancla) y lo que ya se ve se queda puesto. */
export function formaDe(aqui: string, destino: string): Forma | null {
  const hacia = soloRuta(destino);
  if (!destino.startsWith("/") || hacia === soloRuta(aqui)) return null;
  return /^\/[^/]+\/topic\/[^/]+$/.test(hacia) ? "tema" : "pagina";
}

/** El enlace que se tocó y todavía no llega. Lo escribe cada enlace y lo lee la silueta. */
export function crearApertura() {
  let actual: { destino: string } | null = null;
  const oyentes = new Set<() => void>();
  const pone = (v: typeof actual) => { actual = v; oyentes.forEach((o) => o()); };
  return {
    lee: () => actual?.destino ?? null,
    suscribe: (o: () => void) => { oyentes.add(o); return () => { oyentes.delete(o); }; },
    /** Devuelve cómo terminarla. Si mientras tanto se tocó otro enlace, manda ese. */
    empieza(destino: string) {
      const esta = { destino };
      pone(esta);
      return () => { if (actual === esta) pone(null); };
    },
  };
}
export const apertura = crearApertura();

/** Lo que se pidió por adelantado, para no enseñar un conteo viejo al llegar. */
export function crearPrecargas(ahora: () => number = Date.now) {
  const pedidas = new Map<string, number>();
  return {
    /** Cuenta la primera vez: Next no la vuelve a pedir mientras la tenga guardada. */
    anota(destino: string) { if (!pedidas.has(destino)) pedidas.set(destino, ahora()); },
    /** ¿Se llegó con una copia que ya no es de ahora? Contesta una vez por llegada. */
    vieja(aqui: string): boolean {
      const cuando = pedidas.get(aqui);
      return pedidas.delete(aqui) && ahora() - cuando! > APERTURA.fresca;
    },
  };
}
export const precargas = crearPrecargas();

/** Con ahorro de datos o una red muy lenta no se pide nada por adelantado. */
export function conviene(red?: { saveData?: boolean; effectiveType?: string } | null): boolean {
  return !red?.saveData && !/2g$/.test(red?.effectiveType ?? "");
}
