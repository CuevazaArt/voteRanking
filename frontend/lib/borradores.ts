// Lo que alguien escribió y todavía no publica (docs/FORO_Y_CICLO.md, sección
// 11): se escribe primero y se firma después. Vive solo en este navegador, se
// olvida a los siete días y nunca se publica solo: quien lo escribió vuelve a
// pulsar el botón. Lógica pura, sin React. Se prueba en borradores.test.ts.

export type Borrador = {
  texto: string;
  /** Solo al abrir un hilo. */
  titulo?: string;
  tipo?: "discussion" | "ranking_proposal";
  /** El favorito que eligió defender, si eligió uno. */
  favorito?: string;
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
        ...(b.tipo === "ranking_proposal" && { tipo: b.tipo }),
        ...(cadena(b.favorito) && { favorito: b.favorito }),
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
