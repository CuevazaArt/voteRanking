// El voto que ya se firmó y todavía no se sabe en qué termina. Lo comparten la
// hoja del voto y la barra de abajo, que lo sigue al cerrarla, también si la
// persona se va a otra página del sitio (docs/FASES_DEL_VOTO.md). Vive en la
// memoria de la página: al recargar, la hoja retoma el voto por su cuenta.
import { useSyncExternalStore } from "react";
import { borrarNotas, type Camino } from "./fases.ts";

export type Final = "exito" | "no_entro" | "no_conto" | "sin_saber";
export type VotoEnCurso = {
  id: number;
  topic: string;
  candidate: string;
  nombre: string;
  /** La página de su tema. */
  href: string;
  camino: Camino;
  final?: Final;
};
type Foto = { voto: VotoEnCurso | null; hojaAbierta: boolean };

const VACIA: Foto = { voto: null, hojaAbierta: false };
let foto: Foto = VACIA;
let siguiente = 0;
const oyentes = new Set<() => void>();
const poner = (nueva: Foto) => { foto = nueva; oyentes.forEach((f) => f()); };

/** Empieza a seguir un voto recién firmado y devuelve su número. */
export function seguirVoto(de: Pick<VotoEnCurso, "topic" | "candidate" | "nombre" | "href">): number {
  const id = ++siguiente;
  poner({ ...foto, voto: { id, ...de, camino: {} } });
  return id;
}
/** Suma lo que se supo. Si ya se sigue otro voto, o la persona salió, no hace nada. */
export function sumarAlVoto(id: number, camino: Camino): void {
  if (foto.voto?.id !== id || foto.voto.final) return;
  poner({ ...foto, voto: { ...foto.voto, camino: { ...foto.voto.camino, ...camino } } });
}
/** Ya se sabe en qué terminó. `visto`: la hoja lo está diciendo, así que la barra no lo repite. */
export function terminarVoto(id: number, final: Final, visto: boolean): void {
  if (foto.voto?.id !== id) return;
  poner({ ...foto, voto: visto ? null : { ...foto.voto, final } });
}
export function soltarVoto(): void { if (foto.voto) poner({ ...foto, voto: null }); }
const hojas = new Set<string>();
/** Una hoja del voto se abrió o se cerró. Puede haber dos: la de la página y la de la barra. */
export function avisarHoja(cual: string, abierta: boolean): void {
  if (abierta) hojas.add(cual);
  else hojas.delete(cual);
  if (foto.hojaAbierta !== hojas.size > 0) poner({ ...foto, hojaAbierta: hojas.size > 0 });
}

/** Al salir de la cuenta no queda nada del voto en la página. */
export function olvidarRecorrido(): void {
  borrarNotas();
  soltarVoto();
}

const oir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
export const verVoto = (): Foto => foto;
export const useVotoEnCurso = (): Foto => useSyncExternalStore(oir, verVoto, () => VACIA);

const oirRed = (f: () => void) => {
  window.addEventListener("online", f);
  window.addEventListener("offline", f);
  return () => { window.removeEventListener("online", f); window.removeEventListener("offline", f); };
};
/** ¿Hay internet? El navegador solo es de fiar cuando dice que no. */
export const useEnLinea = (): boolean => useSyncExternalStore(oirRed, () => navigator.onLine !== false, () => true);
