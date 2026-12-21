// Compartir en un toque (docs/COMPARTIR.md). En el teléfono abre el menú de
// compartir del sistema con la imagen, el texto y el enlace ya puestos; en la
// computadora copia el enlace. Lógica pura: el navegador llega como
// parámetro, así las pruebas la recorren entera sin uno.
import { conCampana } from "./redes.ts";

/** La imagen no se manda si pesa más que esto (las tarjetas pesan unos 100 a 300 KB). */
export const PESO_MAXIMO = 4_000_000;
/** Lo que se espera a la imagen después del toque: el permiso del navegador para abrir el menú dura pocos segundos. */
export const ESPERA_DE_IMAGEN = 2_500;

type Menu = {
  share?: (datos: ShareData) => Promise<void>;
  canShare?: (datos: ShareData) => boolean;
};

/** Si este navegador puede mandar una imagen PNG por el menú de compartir. */
export function puedeConImagen(nav: Menu, crear: () => File = () => new File([new Uint8Array(1)], "a.png", { type: "image/png" })): boolean {
  if (typeof nav.share !== "function" || typeof nav.canShare !== "function") return false;
  try {
    return nav.canShare({ files: [crear()] });
  } catch {
    return false;
  }
}

/**
 * Qué hace el botón rápido: abrir el menú del sistema donde se comparte con
 * el dedo, o copiar el enlace. Varias computadoras también tienen ese menú,
 * pero ahí es más corto pegar el enlace; el menú sigue en la hoja.
 */
export function modoRapido(nav: Menu, tactil: boolean): "menu" | "enlace" {
  return tactil && typeof nav.share === "function" ? "menu" : "enlace";
}

/** Un nombre de archivo limpio para la tarjeta: "voteranking-tea.png". */
export function nombreDeImagen(destino: string): string {
  const ultima = destino.split("?")[0].split("/").filter(Boolean).at(-1) ?? "";
  const limpia = ultima.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  return limpia ? `voteranking-${limpia}.png` : "voteranking.png";
}

/** Descarga la tarjeta. null si no llegó, no es PNG o pesa de más: se comparte sin ella. */
export async function traerImagen(url: string, nombre: string, pedir: typeof fetch = fetch): Promise<File | null> {
  try {
    const res = await pedir(url);
    if (!res.ok) return null;
    const datos = await res.blob();
    if (datos.type.split(";")[0] !== "image/png" || datos.size === 0 || datos.size > PESO_MAXIMO) return null;
    return new File([datos], nombre, { type: "image/png" });
  } catch {
    return null;
  }
}

/** Espera una promesa, pero no más de `ms`: después sigue con null. */
export async function aLoMas<T>(promesa: Promise<T | null>, ms = ESPERA_DE_IMAGEN): Promise<T | null> {
  let reloj: ReturnType<typeof setTimeout> | undefined;
  const tope = new Promise<null>((listo) => { reloj = setTimeout(() => listo(null), ms); });
  try {
    return await Promise.race([promesa, tope]);
  } finally {
    clearTimeout(reloj);
  }
}

/**
 * Lo que se le entrega al menú. Con imagen, el enlace va dentro del texto:
 * varias aplicaciones ignoran el campo `url` cuando llega un archivo, y sin
 * enlace nadie vuelve. Sin imagen va en su campo, como siempre.
 */
export function datosDelMenu(texto: string, url: string, imagen: File | null): ShareData {
  const enlace = conCampana(url, "menu");
  return imagen
    ? { files: [imagen], text: `${texto} ${enlace}` }
    : { title: "voteRanking", text: texto, url: enlace };
}

/**
 * - "hecho": la persona eligió una aplicación.
 * - "cerrado": cerró el menú; no se le insiste.
 * - "repetir": el navegador ya no acepta el toque (la imagen tardó): hace falta otro.
 * - "falla": este navegador no pudo; toca ofrecer las redes.
 */
export type Resultado = "hecho" | "cerrado" | "repetir" | "falla";

const nombreDelError = (err: unknown) => (err as { name?: string } | null)?.name;

/** Abre el menú del sistema. Si el navegador rechaza la imagen, prueba sin ella. */
export async function abrirMenu(nav: Menu, texto: string, url: string, imagen: File | null): Promise<Resultado> {
  if (typeof nav.share !== "function") return "falla";
  const conImagen = imagen !== null && (nav.canShare?.({ files: [imagen] }) ?? false);
  try {
    await nav.share(datosDelMenu(texto, url, conImagen ? imagen : null));
    return "hecho";
  } catch (err) {
    const nombre = nombreDelError(err);
    if (nombre === "AbortError") return "cerrado";
    if (nombre === "NotAllowedError") return "repetir";
    return conImagen ? abrirMenu(nav, texto, url, null) : "falla";
  }
}
