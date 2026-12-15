// Lo que el puente del foro le dice al lector en cada escritura.
//
// Decidido por el fundador (15 de diciembre de 2026, revisión general): el
// lector solo acepta escrituras del foro y del contacto que llegan por este
// puente. El puente se identifica con una llave compartida (VR_BRIDGE_KEY,
// solo en el servidor de la web y en Render; nunca NEXT_PUBLIC_) y le pasa
// desde dónde escribe la persona, para que el lector limite por visitante.
import { visitante } from "./contacto.ts";

/** Tamaño máximo del cuerpo de una escritura. */
export const MAX_CUERPO = 64 * 1024;

type Cabeceras = { get(nombre: string): string | null };

/** Las cabeceras de identificación para una escritura que va al lector. */
export function cabecerasDelPuente(llave: string | undefined, cabeceras: Cabeceras): Record<string, string> {
  const salida: Record<string, string> = {};
  const limpia = (llave ?? "").trim();
  if (limpia) salida["X-VR-Puente"] = limpia;
  const quien = visitante(cabeceras);
  if (quien) salida["X-VR-Visitante"] = quien;
  return salida;
}

/** Si la escritura anuncia un cuerpo demasiado grande, se rechaza antes de leerlo. */
export function cuerpoAnunciadoDemasiadoGrande(cabeceras: Cabeceras): boolean {
  const largo = Number(cabeceras.get("content-length") ?? "");
  return Number.isFinite(largo) && largo > MAX_CUERPO;
}
