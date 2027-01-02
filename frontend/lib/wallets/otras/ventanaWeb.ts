// Las wallets que viven en su propia página web: no hay nada que instalar. Se abre su página en una
// ventana aparte y las dos páginas se pasan mensajes (docs/OTHER_WALLETS.md, sección 3).
//
// Solo se escucha a esa ventana y a ese origen: un mensaje de cualquier otra parte no cuenta.
import { NoFirmo } from "./tipos.ts";

type Dicho = Record<string, unknown>;

export type Solicitud<T> = {
  /** La página que se abre. */
  url: string;
  /** Lo que se le contesta cuando avisa que ya cargó, si este mensaje es ese aviso. */
  saludo(dicho: Dicho): unknown;
  /** Lo que contestó a esta solicitud, o undefined si el mensaje no es la respuesta. Lanza NoFirmo si dijo que no. */
  leer(dicho: Dicho): T | undefined;
  /** La página la deja abierta un momento para la siguiente solicitud, estos milisegundos. */
  sigue?: number;
};

/** Cada cuánto se mira si la persona la cerró, y cuánto puede tardar su página en avisar que cargó. */
export const RITMO = { mirar: 400, cargar: 25_000 };

type Abierta = { ventana: Window; origen: string; hasta: number };
/** La que contestó y todavía sirve para otra solicitud. */
let lista: Abierta | null = null;
/** La solicitud en curso, para soltarla. */
let cerrar: (() => void) | null = null;

/** ¿La de antes sigue ahí para pedirle otra cosa sin abrir otra? */
export const sigueLista = (url: string): boolean =>
  lista !== null && !lista.ventana.closed && lista.hasta > Date.now() && lista.origen === new URL(url).origin;

/** Deja la solicitud en curso y cierra su ventana. */
export function soltarVentana(): void {
  cerrar?.();
  cerrar = null;
  if (lista && !lista.ventana.closed) lista.ventana.close();
  lista = null;
}

const ANCHO = 420, ALTO = 720;
function abrir(url: string): Window {
  const left = Math.max(0, Math.round((window.screenX || 0) + ((window.outerWidth || ANCHO) - ANCHO) / 2));
  const top = Math.max(0, Math.round((window.screenY || 0) + ((window.outerHeight || ALTO) - ALTO) / 2));
  // El nombre cambia cada vez: con uno fijo, otra página podría quedarse con esta ventana.
  const nombre = `vr-wallet-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  const ventana = window.open(url, nombre, `popup=yes,width=${ANCHO},height=${ALTO},left=${left},top=${top},resizable=yes,scrollbars=yes`);
  if (!ventana || ventana.closed) throw new NoFirmo("sin_ventana");
  return ventana;
}

/** Le pide algo a la wallet en su ventana y espera lo que conteste. Hay que llamarla justo después
 * de un toque, salvo que la de antes siga lista. */
export async function pedirEnVentana<T>({ url, saludo, leer, sigue = 0 }: Solicitud<T>): Promise<T> {
  const origen = new URL(url).origin;
  const reusa = sigueLista(url);
  const ventana = reusa ? lista!.ventana : (soltarVentana(), abrir(url));
  lista = null;
  const decirle = (que: unknown) => { if (que !== undefined) ventana.postMessage(que, origen); };
  return new Promise<T>((resolve, reject) => {
    let hablo = reusa; // su página ya dijo algo
    const termina = (fin: () => void, cierra: boolean) => {
      clearInterval(reloj);
      clearTimeout(carga);
      window.removeEventListener("message", oir);
      if (cerrar === suelta) cerrar = null;
      if (cierra && !ventana.closed) ventana.close();
      fin();
    };
    const oir = (e: MessageEvent) => {
      if (e.source !== ventana || e.origin !== origen || typeof e.data !== "object" || e.data === null) return;
      hablo = true;
      try {
        decirle(saludo(e.data as Dicho));
        const dicho = leer(e.data as Dicho);
        if (dicho === undefined) return;
        if (sigue) lista = { ventana, origen, hasta: Date.now() + sigue };
        termina(() => resolve(dicho), !sigue);
      } catch (err) {
        // Si fue la wallet la que no pudo, su ventana se queda: ahí dice por qué.
        termina(() => reject(err), err instanceof NoFirmo && err.motivo === "cancelada");
      }
    };
    const suelta = () => termina(() => reject(new NoFirmo("cancelada")), true);
    window.addEventListener("message", oir);
    const reloj = setInterval(() => { if (ventana.closed) termina(() => reject(new NoFirmo("cancelada")), false); }, RITMO.mirar);
    const carga = setTimeout(() => { if (!hablo) termina(() => reject(new NoFirmo("falla", "the wallet page never answered")), true); }, RITMO.cargar);
    cerrar = suelta;
    // La que ya estaba lista no vuelve a avisar que cargó: se le pide de una vez.
    if (reusa) decirle(saludo({}));
  });
}
