// Lo que alguien escribió y todavía no publica (docs/FORO_Y_CICLO.md, sección
// 11): se escribe primero y se firma después. Vive solo en este navegador, se
// olvida a los siete días y nunca se publica solo: quien lo escribió vuelve a
// pulsar el botón. Al cerrar sesión se borra: quien use después este teléfono no
// debe verlo. Sin React. Se prueba en borradores.test.ts.

import { esEscritura, type Escritura } from "./escritura.ts";
import { esIdioma, type Idioma } from "./i18n/idiomas.ts";

export type Borrador = {
  texto: string;
  /** Solo al abrir un hilo. */
  titulo?: string;
  tipo?: "discussion" | "topic_proposal";
  /** El favorito que eligió defender, si eligió uno. */
  favorito?: string;
  /** Cómo dice que lo escribió, si lo dijo. */
  escritura?: Escritura;
  /** En qué idioma dice que está, si corrigió el que se reconoció (lib/idiomaDelTexto.ts). */
  idioma?: Idioma;
};
export type Guardado = Borrador & { at: number };
/** Por dónde se escribía: "hilo:7", "hilo:7:m12", "ranking:science/best-planet", "abrir". */
export type Borradores = Record<string, Guardado>;

export const CLAVE_DE_BORRADORES = "vr-borradores";
export const DIAS_DEL_BORRADOR = 7;
const MAXIMO = 12;

const vacio = (b: Borrador) => !b.texto.trim() && !b.titulo?.trim();
const cadena = (x: unknown): x is string => typeof x === "string";

/** Lee los borradores guardados. Lo viejo y lo que no se entiende se descartan. */
export function leerBorradores(guardado: string | null | undefined, ahora: number): Borradores {
  if (!guardado) return {};
  try {
    const dato: unknown = JSON.parse(guardado);
    if (!dato || typeof dato !== "object" || Array.isArray(dato)) return {};
    const salida: Borradores = {};
    for (const [clave, b] of Object.entries(dato as Record<string, Partial<Guardado> | null>)) {
      if (!b || !cadena(b.texto) || typeof b.at !== "number" || ahora - b.at > DIAS_DEL_BORRADOR * 86_400_000) continue;
      salida[clave] = {
        texto: b.texto, at: b.at,
        ...(cadena(b.titulo) && { titulo: b.titulo }),
        ...(b.tipo === "topic_proposal" && { tipo: b.tipo }),
        ...(cadena(b.favorito) && { favorito: b.favorito }),
        ...(esEscritura(b.escritura) && { escritura: b.escritura }),
        ...(esIdioma(b.idioma) && { idioma: b.idioma }),
      };
    }
    return salida;
  } catch {
    return {};
  }
}

/** Los borradores con este anotado. Sin título ni texto, se olvida. */
export function conBorrador(todos: Borradores, clave: string, b: Borrador | null, ahora: number): Borradores {
  const { [clave]: _antes, ...resto } = todos;
  if (!b || vacio(b)) return resto;
  const lista: [string, Guardado][] = [[clave, { ...b, at: ahora }], ...Object.entries(resto).sort(([, x], [, y]) => y.at - x.at)];
  return Object.fromEntries(lista.slice(0, MAXIMO));
}

/** El mensaje al que se le estaba contestando, para volver a abrir su campo. */
export function respuestaPendiente(todos: Borradores, donde: string): number | null {
  const [mas] = Object.entries(todos)
    .filter(([clave]) => clave.startsWith(`${donde}:m`))
    .sort(([, a], [, b]) => b.at - a.at);
  return mas ? Number(mas[0].slice(donde.length + 2)) || null : null;
}

// ---- Al cerrar sesión ----

/** Aviso a los formularios abiertos en esta misma pestaña. */
const BORRADOS = "vr-borradores-fuera";
type Ventana = Pick<Window, "localStorage" | "addEventListener" | "removeEventListener" | "dispatchEvent">;

/** Quita todo lo escrito sin publicar, también de los formularios que se están viendo. */
export function borrarBorradores(ventana: Ventana = window) {
  try {
    ventana.localStorage.removeItem(CLAVE_DE_BORRADORES);
  } catch { /* sin almacenamiento no había nada guardado */ }
  ventana.dispatchEvent(new Event(BORRADOS));
}

/** Avisa cuando se borró todo, aquí o en otra pestaña. Devuelve cómo dejar de oír. */
export function alBorrarBorradores(hacer: () => void, ventana: Ventana = window): () => void {
  const otra = (e: StorageEvent) => {
    if (e.key === null || (e.key === CLAVE_DE_BORRADORES && e.newValue === null)) hacer();
  };
  ventana.addEventListener(BORRADOS, hacer);
  ventana.addEventListener("storage", otra);
  return () => {
    ventana.removeEventListener(BORRADOS, hacer);
    ventana.removeEventListener("storage", otra);
  };
}
