// El cierre de una temporada: cuánto falta para que se acabe de votar
// (docs/PORTADA.md). La hora de cierre la manda el lector; aquí no se inventa
// ni se reinicia. Lógica pura, sin React ni red: se prueba con `npm test`.
import { loQueFalta, type Falta } from "./despedida.ts";

const HORA = 3_600;
const DIA = 24 * HORA;

/**
 * Qué tan cerca está el cierre, para el tono de la cuenta:
 * "lejos" es discreta; "semana" toma color; "dia" cuenta horas y minutos;
 * "final" son los últimos segundos; "cerrada" ya no hay nada que contar.
 */
export type Etapa = "lejos" | "semana" | "dia" | "final" | "cerrada";

export const ULTIMO_MINUTO = 60;

export function etapa(total: number): Etapa {
  if (total <= 0) return "cerrada";
  if (total <= ULTIMO_MINUTO) return "final";
  if (total <= DIA) return "dia";
  if (total <= 7 * DIA) return "semana";
  return "lejos";
}

/** El momento del cierre en segundos Unix, o null si el ranking no tiene fecha (o no se entiende). */
export function momentoDeCierre(endsAt: string | null | undefined): number | null {
  if (!endsAt) return null;
  const ms = Date.parse(endsAt);
  return Number.isFinite(ms) ? Math.floor(ms / 1000) : null;
}

export type Medida = "dias" | "horas" | "minutos" | "segundos";

/**
 * Lo que se dice, sin redondear hacia arriba: solo días cuando falta mucho;
 * días y horas en la última semana; horas y minutos el último día; minutos y
 * segundos en la última hora. Las medidas en cero no se dicen.
 */
export function medidas(total: number): [number, Medida][] {
  const f: Falta = loQueFalta(total, 0);
  const todas: [number, Medida][] = [[f.dias, "dias"], [f.horas, "horas"], [f.minutos, "minutos"], [f.segundos, "segundos"]];
  const desde = todas.findIndex(([n]) => n > 0);
  if (desde < 0) return [];
  const cuantas = f.total > 7 * DIA ? 1 : 2;
  return todas.slice(desde, desde + cuantas).filter(([n]) => n > 0);
}

/**
 * Milisegundos hasta que la frase cambie: así la cuenta nunca va atrasada y
 * tampoco se redibuja de más. Con las animaciones en pausa los segundos no
 * corren en pantalla: se avanza de diez en diez, y al final llega a cero en punto.
 */
export function hastaElCambio(total: number, ahoraMs: number, quieta = false): number {
  if (total <= 0) return Infinity;
  // "3 horas" se dice hasta el segundo exacto; la frase cambia en el siguiente.
  const paso = total > 7 * DIA ? DIA : total > DIA ? HORA : 60;
  const resta = total > HORA ? (total % paso) + 1 : quieta ? total % 10 || 10 : 1;
  // Se despierta justo después del segundo en que cambia.
  const ms = resta * 1000 - (ahoraMs % 1000) + 20;
  // Un temporizador de más de un día se pierde si el equipo duerme: se revisa cada diez minutos.
  return Math.min(ms, 600_000);
}

/** Los avisos que se dicen en voz alta al lector de pantalla, de lejos a cerca. Entre uno y otro, silencio. */
export const AVISOS = [DIA, HORA, 600, 60, 0] as const;

/** El aviso que se cruzó al pasar de `antes` a `total`, o null. Quien llega a media cuenta no oye los que ya pasaron. */
export function avisoCruzado(antes: number | null, total: number): number | null {
  if (antes === null) return null;
  const cruzados = AVISOS.filter((a) => antes > a && total <= a);
  return cruzados.length ? cruzados[cruzados.length - 1] : null;
}

/** Menos de esto antes del cierre y conviene avisar que lo que cuenta es la hora en que la red confirma. */
export const MARGEN = HORA;

/** Cuándo preguntar la hora al servidor: solo cuando un reloj descompuesto ya haría perder un voto. */
export const convieneAjustar = (total: number) => total <= 2 * DIA;

/**
 * Cuánto corregir el reloj del equipo, en milisegundos. `servidor` es la hora
 * que contestó el sitio; se le suma la mitad del viaje. Menos de dos segundos
 * no se corrige: es el error de la propia medición.
 */
export function desfase(servidor: number, salida: number, llegada: number): number {
  if (!Number.isFinite(servidor)) return 0;
  const d = servidor + (llegada - salida) / 2 - llegada;
  return Math.abs(d) < 2_000 ? 0 : Math.round(d);
}

/** Entre 4 y 14 segundos: para que no todos pidan la página en el mismo instante del cierre. */
export const esperaTrasElCierre = (azar = Math.random()) => 4_000 + Math.round(azar * 10_000);

type RankingAbierto = { community: string; ranking: string; season?: number | null; is_group?: boolean; status?: string };
type RankingConVoto = { community: string; ranking: string; gratis: unknown };

/**
 * En cuántos rankings abiertos todavía espera el voto gratis de esta persona.
 * Los que agrupan a sus hermanos por región no se cuentan: ahí no se vota.
 */
export function votosQueEsperan(abiertos: RankingAbierto[], mios: RankingConVoto[]): number {
  const usados = new Set(mios.filter((m) => m.gratis).map((m) => `${m.community}/${m.ranking}`));
  return abiertos.filter((r) => r.season != null && !r.is_group && !usados.has(`${r.community}/${r.ranking}`)).length;
}
