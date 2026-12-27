// Cómo se escriben las fechas y las horas en todo el sitio. Lógica pura: sin
// React, sin red y sin dependencias. Se prueba con `npm test` (fechas.test.ts).
//
// La hora oficial del sitio es UTC: las temporadas y las rondas empiezan y
// terminan a una hora UTC, y así se escriben siempre, con la etiqueta "UTC".
// Al lado va la equivalencia en la hora de quien visita, pero solo cuando
// dice algo nuevo: si la fecha lleva hora, o si en su zona ya es otro día.
//
// La zona de quien visita solo se conoce en el navegador, después de montar
// la página (useZonaLocal, en components/Fecha.tsx). En el servidor la zona
// llega como null y se escribe solo la fecha UTC: así el servidor y el
// primer pintado del navegador dicen exactamente lo mismo.

/** La zona de la hora oficial del sitio. */
export const HORA_OFICIAL = "UTC";

/** "largo": "1 de marzo de 2027"; "corto": "1 mar 2027". */
export type Estilo = "largo" | "corto";

/** Lo que estas cuentas necesitan del diccionario de un idioma (lib/i18n). */
export type TextosDeFecha = {
  localidad: string;
  tiempo: { utc: (fecha: string, local: string | null) => string };
};

export type OpcionesDeFecha = {
  /** La zona de quien visita (p. ej. "America/Mexico_City"), o null en el servidor. */
  zona?: string | null;
  /** Escribir la hora. "auto": solo si no es medianoche UTC. */
  hora?: boolean | "auto";
  estilo?: Estilo;
};

const MESES = { largo: "long", corto: "short" } as const;

function formato(localidad: string, timeZone: string, estilo: Estilo, conHora: boolean): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(localidad, {
    day: "numeric", month: MESES[estilo], year: "numeric", timeZone,
    ...(conHora ? { hour: "numeric", minute: "2-digit" } : {}),
  });
}

/** El día, sin hora: "1 de marzo de 2027". En UTC si no se indica otra zona. */
export function escribirDia(iso: string, localidad: string, timeZone = HORA_OFICIAL, estilo: Estilo = "largo"): string {
  return formato(localidad, timeZone, estilo, false).format(new Date(iso));
}

/** Unos navegadores separan "12:00 AM" con un espacio angosto y otros no: si no coincide con el servidor, React rehace la página entera. */
const conEspacios = (fecha: string) => fecha.replace(/[\u00a0\u202f]/g, " ");

/** El día y la hora: "1 de marzo de 2027, 0:00". En UTC si no se indica otra zona. */
export function escribirDiaYHora(iso: string, localidad: string, timeZone = HORA_OFICIAL, estilo: Estilo = "largo"): string {
  return conEspacios(formato(localidad, timeZone, estilo, true).format(new Date(iso)));
}

/** Si el momento no cae justo a medianoche UTC (entonces vale la pena decir la hora). */
export function tieneHora(iso: string): boolean {
  return Date.parse(iso) % 86_400_000 !== 0;
}

/** Si el navegador conoce esa zona horaria. */
export function zonaValida(zona: string | null | undefined): zona is string {
  if (!zona) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: zona });
    return true;
  } catch {
    return false;
  }
}

/** El día del calendario en una zona, como "2027-03-01", para comparar. */
function diaDeCalendario(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone })
    .format(new Date(iso));
}

/**
 * La misma fecha en la hora de quien visita, o null si no dice nada nuevo:
 * sin zona, con una zona que va igual que UTC en ese momento, o (para una
 * fecha sin hora) cuando en su zona es el mismo día.
 */
export function equivalenciaLocal(
  iso: string, localidad: string, zona: string | null | undefined, conHora: boolean, estilo: Estilo = "largo",
): string | null {
  if (!zonaValida(zona)) return null;
  const local = escribirDiaYHora(iso, localidad, zona, estilo);
  if (local === escribirDiaYHora(iso, localidad, HORA_OFICIAL, estilo)) return null;
  if (!conHora && diaDeCalendario(iso, zona) === diaDeCalendario(iso, HORA_OFICIAL)) return null;
  return local;
}

/**
 * Una fecha como la dice el sitio: la oficial en UTC, con su etiqueta, y al
 * lado la de quien visita cuando hace falta.
 * "1 de marzo de 2027 (UTC; en tu hora: 28 de febrero de 2027, 18:00)".
 */
export function fechaOficial(iso: string, t: TextosDeFecha, opciones: OpcionesDeFecha = {}): string {
  const { zona = null, hora = "auto", estilo = "largo" } = opciones;
  const conHora = hora === "auto" ? tieneHora(iso) : hora;
  const oficial = conHora
    ? escribirDiaYHora(iso, t.localidad, HORA_OFICIAL, estilo)
    : escribirDia(iso, t.localidad, HORA_OFICIAL, estilo);
  return t.tiempo.utc(oficial, equivalenciaLocal(iso, t.localidad, zona, conHora, estilo));
}
