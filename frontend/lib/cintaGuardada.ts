// La cinta de quien no ha abierto su cuenta: vive solo en este navegador
// (docs/CINTA.md). Al entrar pasa a la cuenta y se quita de aquí.
const CLAVE = "vr-cintas";

type Guardadas = Record<string, string[]>;

/** Lee lo guardado; cualquier cosa rara cuenta como "no hay". */
export function leerCintas(texto: string | null): Guardadas {
  try {
    const dato: unknown = JSON.parse(texto ?? "{}");
    if (!dato || typeof dato !== "object" || Array.isArray(dato)) return {};
    return Object.fromEntries(Object.entries(dato).filter(
      (par): par is [string, string[]] => Array.isArray(par[1]) && par[1].length > 0 && par[1].every((s) => typeof s === "string"),
    ));
  } catch {
    return {};
  }
}

const todas = (): Guardadas => {
  try {
    return leerCintas(localStorage.getItem(CLAVE));
  } catch {
    return {};
  }
};

const id = (galaxy: string, topic: string) => `${galaxy}/${topic}`;

export function cintaDelNavegador(galaxy: string, topic: string): string[] | null {
  const guardadas = todas();
  const clave = id(galaxy, topic);
  return Object.hasOwn(guardadas, clave) ? guardadas[clave] : null;
}

/** Guarda (o, con null, borra) la cinta de un ranking. false: este navegador no deja guardar. */
export function guardarEnNavegador(galaxy: string, topic: string, orden: string[] | null): boolean {
  try {
    const { [id(galaxy, topic)]: _antes, ...resto } = todas();
    localStorage.setItem(CLAVE, JSON.stringify(orden ? { ...resto, [id(galaxy, topic)]: orden } : resto));
    return true;
  } catch {
    return false; // sin almacenamiento (modo privado estricto): dura lo que dure la página
  }
}
