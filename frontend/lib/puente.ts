// Lo que el puente del foro le dice al lector en cada llamada.
//
// Decidido por el fundador (15 de diciembre de 2026, revisión general): el
// lector solo acepta escrituras del foro y del contacto que llegan por este
// puente. El puente se identifica con una llave compartida (VR_BRIDGE_KEY,
// solo en el servidor de la web y en Render; nunca NEXT_PUBLIC_) y le pasa
// desde dónde escribe la persona, para que el lector limite por visitante.
import { visitante } from "./contacto.ts";

/** Tamaño máximo del cuerpo de una escritura. */
export const MAX_CUERPO = 64 * 1024;

/** Tamaño máximo de una imagen de fan (docs/IMAGENES.md). Vercel no deja pasar más de 4.5 MB. */
export const MAX_IMAGEN = 4 * 1024 * 1024;

/** ¿Esta ruta recibe un archivo de imagen en lugar de texto? */
export const recibeImagen = (ruta: string) => ruta === "account/photo" || /^posts\/\d+\/image$/.test(ruta);

/** ¿Esta ruta contesta con un archivo de imagen? */
export const entregaImagen = (ruta: string) => /^images\/\d+\/file$/.test(ruta);

type Cabeceras = { get(nombre: string): string | null };

/** El dominio donde está la persona. Es el mismo contra el que el puente compara
 * el origen de cada escritura. El lector lo nombra en lo que firma la wallet,
 * solo si está en su lista (docs/DOMINIO.md). */
export const sitioPedido = (cabeceras: Cabeceras): string =>
  (cabeceras.get("x-forwarded-host") ?? cabeceras.get("host") ?? "").trim().toLowerCase();

/** Las cabeceras de identificación para una escritura que va al lector. */
export function cabecerasDelPuente(llave: string | undefined, cabeceras: Cabeceras): Record<string, string> {
  const salida: Record<string, string> = {};
  const limpia = (llave ?? "").trim();
  if (limpia) salida["X-VR-Puente"] = limpia;
  const quien = visitante(cabeceras);
  if (quien) salida["X-VR-Visitante"] = quien;
  const sitio = sitioPedido(cabeceras);
  if (sitio) salida["X-VR-Sitio"] = sitio;
  return salida;
}

/** Si la escritura anuncia un cuerpo demasiado grande, se rechaza antes de leerlo. */
export function cuerpoAnunciadoDemasiadoGrande(cabeceras: Cabeceras, tope = MAX_CUERPO): boolean {
  const largo = Number(cabeceras.get("content-length") ?? "");
  return Number.isFinite(largo) && largo > tope;
}

/** Pide al lector y, si es una lectura y la conexión se cayó, la pide otra vez, una sola. Una conexión
 * guardada puede cerrarse justo cuando se vuelve a usar, y la persona veía un error o una imagen rota
 * por eso. Una escritura nunca se repite: pudo haber llegado. Lo que tardó de más tampoco. */
export async function conOtroIntento<T>(leer: boolean, pedir: () => Promise<T>): Promise<T> {
  try {
    return await pedir();
  } catch (error) {
    if (!leer || (error as Error | null)?.name === "TimeoutError") throw error;
    return pedir();
  }
}
