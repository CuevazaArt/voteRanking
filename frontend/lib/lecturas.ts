// La prueba de lectura (docs/MISIONES.md): el fan busca su voto en el explorador
// público y elige su número de ledger entre tres. Los números y la respuesta los
// da el lector. Aquí, lo que se puede probar sin navegador, y el aviso de que un
// voto quedó leído, para que la lista de Trove se vuelva a pedir.

/** Entre qué números elige (GET account/ledger-reads?tx=). `wait`: los segundos que
 * descansa la pregunta después de un fallo; mientras, no vienen números. */
export type Eleccion = { choices: number[]; wait: number };

/** Lo que contesta el lector al elegir un número (POST account/ledger-reads). */
export type Lectura =
  /** No es ese, o (null) la pregunta estaba descansando y ni se miró. */
  | { match: false | null; wait: number }
  | {
      match: true; read_at: string;
      /** Ya lo había leído: no suma otra vez. */
      again: boolean;
      /** La pieza cambió de forma con esta lectura. */
      grew: boolean;
      stage: number;
      /** Pasos que entran en los próximos días, por el tope diario. */
      waiting: number;
      /** La pieza ya ganó su siguiente forma y espera su semana. */
      ready?: boolean;
    };

/** Los minutos que se dicen de una espera: nunca cero mientras falte algo. */
export const minutos = (segundos: number): number => Math.max(1, Math.ceil(segundos / 60));

// Los números salen después de abrir el voto en el explorador. Al volver, el
// teléfono puede cargar la página otra vez: se recuerda en esta pestaña.
const ABIERTOS = "vr_ledger_abiertos";
type Almacen = Pick<Storage, "getItem" | "setItem">;
const almacen = (): Almacen | null => {
  try { return window.sessionStorage; } catch { return null; }
};
const abiertos = (en: Almacen | null): string[] => {
  try {
    const lista: unknown = JSON.parse(en?.getItem(ABIERTOS) ?? "[]");
    return Array.isArray(lista) ? lista.filter((tx) => typeof tx === "string") : [];
  } catch { return []; }
};
/** ¿Ya abrió este pago en el explorador, en esta pestaña? */
export const yaAbierto = (tx: string, en = almacen()): boolean => abiertos(en).includes(tx);
export function anotarAbierto(tx: string, en = almacen()) {
  try { en?.setItem(ABIERTOS, JSON.stringify([tx, ...abiertos(en).filter((x) => x !== tx)].slice(0, 20))); } catch { /* sin almacén, solo dura la hoja */ }
}

const AVISO = "vr-voto-leido";
/** Un voto quedó leído: quien enseñe la lista, que la vuelva a pedir. */
export function avisarLectura() {
  window.dispatchEvent(new Event(AVISO));
}
export function alLeerUnVoto(hacer: () => void): () => void {
  window.addEventListener(AVISO, hacer);
  return () => window.removeEventListener(AVISO, hacer);
}
