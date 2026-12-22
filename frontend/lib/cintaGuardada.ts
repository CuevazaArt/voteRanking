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

const id = (community: string, ranking: string) => `${community}/${ranking}`;

export function cintaDelNavegador(community: string, ranking: string): string[] | null {
  const guardadas = todas();
  const clave = id(community, ranking);
  return Object.hasOwn(guardadas, clave) ? guardadas[clave] : null;
}

/** Guarda (o, con null, borra) la cinta de un ranking. false: este navegador no deja guardar. */
export function guardarEnNavegador(community: string, ranking: string, orden: string[] | null): boolean {
  try {
    const { [id(community, ranking)]: _antes, ...resto } = todas();
    localStorage.setItem(CLAVE, JSON.stringify(orden ? { ...resto, [id(community, ranking)]: orden } : resto));
    return true;
  } catch {
    return false; // sin almacenamiento (modo privado estricto): dura lo que dure la página
  }
}
