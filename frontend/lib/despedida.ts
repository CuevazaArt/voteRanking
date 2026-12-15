// La despedida de un tema del ranking general (docs/PORTADA.md y
// docs/IDENTIDAD.md): la cuenta atrás mientras se va y la fiesta de
// despedida cuando ya salió. Lógica pura, sin React ni red: se prueba con
// `npm test`. Los tiempos van en segundos Unix, como los manda el lector.

export type Falta = {
  /** Segundos que faltan en total; nunca menos de 0. */
  total: number;
  dias: number;
  horas: number;
  minutos: number;
  segundos: number;
};

/** Cuánto falta para que el tema salga, partido en días, horas, minutos y segundos. */
export function loQueFalta(leavesAt: number, now: number): Falta {
  const total = Math.max(0, Math.floor(leavesAt - now));
  return {
    total,
    dias: Math.floor(total / 86_400),
    horas: Math.floor((total % 86_400) / 3_600),
    minutos: Math.floor((total % 3_600) / 60),
    segundos: total % 60,
  };
}

/** Qué tan cerca está la salida: decide el color de la cuenta atrás. */
export type Urgencia = "lejos" | "cerca" | "ya";

/** "cerca" en el último día y "ya" en la última hora. */
export function urgencia(total: number): Urgencia {
  if (total <= 3_600) return "ya";
  if (total <= 86_400) return "cerca";
  return "lejos";
}

/** Cada cuántos milisegundos se refresca la cuenta: cada segundo solo al final. */
export function cadaCuanto(total: number): number {
  if (total <= 120) return 1_000;
  if (total <= 3_600) return 10_000;
  return 30_000;
}

/** En los últimos segundos, la cuenta atrás suena. */
export const ULTIMOS_SEGUNDOS = 10;

/** Qué golpe toca con `total` segundos por delante: uno por paso y otro distinto al llegar a cero. */
export function golpe(total: number): "paso" | "ultimo" | null {
  if (total === 0) return "ultimo";
  return total <= ULTIMOS_SEGUNDOS ? "paso" : null;
}

export type Salida = { candidate: string; left_at: number };

/** Cuánto tiempo se recuerda a un tema que salió, para despedirlo. */
export const RECUERDO_SEGUNDOS = 24 * 3_600;

/** Con qué nombre se anota una despedida ya vista: si el tema vuelve y sale otra vez, es otra. */
export const claveDe = (salida: Salida) => `${salida.candidate}:${salida.left_at}`;

/** Las salidas que todavía se recuerdan, de la más reciente a la más vieja. */
export function recientes<T extends Salida>(salidas: T[], now: number): T[] {
  return salidas
    .filter((s) => s.left_at <= now && now - s.left_at < RECUERDO_SEGUNDOS)
    .sort((a, b) => b.left_at - a.left_at);
}

/** De las salidas recientes, las que este navegador no ha despedido: esas merecen fiesta. */
export function porDespedir<T extends Salida>(salidas: T[], vistas: readonly string[], now: number): T[] {
  const ya = new Set(vistas);
  return recientes(salidas, now).filter((s) => !ya.has(claveDe(s)));
}

/** Anota despedidas como vistas, sin repetir y sin crecer sin fin. */
export function anotar(vistas: readonly string[], salidas: Salida[], limite = 60): string[] {
  const todas = [...new Set([...vistas, ...salidas.map(claveDe)])];
  return todas.slice(Math.max(0, todas.length - limite));
}

/** Lee la lista guardada en el navegador; cualquier cosa rara cuenta como lista vacía. */
export function leerVistas(guardado: string | null): string[] {
  if (!guardado) return [];
  try {
    const lista: unknown = JSON.parse(guardado);
    return Array.isArray(lista) ? lista.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}
