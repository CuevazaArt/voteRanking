// Las letras de las imágenes para compartir (docs/COMPARTIR.md). La imagen se
// dibuja en el servidor (next/og), que no conoce las letras de la página: sin
// esto sale con una letra genérica, sin negritas de verdad. Aquí se piden a
// Google Fonts solo las letras que lleva cada imagen (parámetro `text`), en
// el momento de dibujarla. Quien ve la imagen no hace ninguna petición a
// Google: la imagen le llega ya dibujada.
//
// Bricolage Grotesque es la letra de los títulos del sitio (docs/IDENTIDAD.md).
// Como no tiene japonés ni coreano, para esos textos se suman Noto Sans JP y
// Noto Sans KR. Las tres tienen licencia libre (OFL). Si Google no responde a
// tiempo, la imagen sale igual con la letra genérica.
import { escriturasDe } from "./vistaPrevia.ts";

export type Peso = 500 | 800;

/** Lo que pide ImageResponse en `fonts`. */
export type LetraDeImagen = { name: string; data: ArrayBuffer; weight: Peso; style: "normal" };

/** Un texto que sale en la imagen y el peso con que sale. */
export type Pieza = { texto: string; peso: Peso };

type Traer = (url: string, init?: RequestInit & { next?: { revalidate?: number } }) => Promise<Response>;

export const FAMILIA_DE_TITULOS = "Bricolage Grotesque";
export const FAMILIA_JAPONESA = "Noto Sans JP";
export const FAMILIA_COREANA = "Noto Sans KR";

/** El orden de búsqueda de letras para el estilo `fontFamily` de la imagen. */
export const PILA_DE_LETRAS = `"${FAMILIA_DE_TITULOS}", "${FAMILIA_JAPONESA}", "${FAMILIA_COREANA}", sans-serif`;

/**
 * Cada letra distinta una sola vez: así la dirección de la petición queda corta. Los diez números van
 * siempre: si no, cada voto nuevo cambiaba la petición y la imagen volvía a esperar a Google.
 */
export function letrasUnicas(texto: string): string {
  return [...new Set([...`${texto.replace(/\s/g, "")}0123456789`])].sort().join("");
}

/** La dirección de Google Fonts que entrega solo esas letras de esa familia y ese peso. */
export function urlDeHoja(familia: string, peso: Peso, letras: string): string {
  return `https://fonts.googleapis.com/css2?family=${familia.replace(/ /g, "+")}:wght@${peso}`
    + `&text=${encodeURIComponent(letras)}`;
}

/**
 * La dirección del archivo de letra dentro de la hoja de estilos que entrega
 * Google. Solo se acepta TrueType u OpenType (next/og no lee WOFF2) y solo de
 * fonts.gstatic.com.
 */
export function urlDeLetra(hoja: string): string | null {
  const m = hoja.match(/src:\s*url\((https:\/\/fonts\.gstatic\.com\/[^)\s]+)\)\s*format\('(?:truetype|opentype)'\)/);
  return m ? m[1] : null;
}

/** Qué familias hacen falta, con qué peso y para qué letras. */
export function pedidos(piezas: Pieza[]): Array<{ familia: string; peso: Peso; letras: string }> {
  const salida: Array<{ familia: string; peso: Peso; letras: string }> = [];
  for (const peso of [800, 500] as const) {
    const texto = piezas.filter((p) => p.peso === peso).map((p) => p.texto).join("");
    if (!texto.trim()) continue;
    const letras = letrasUnicas(texto);
    salida.push({ familia: FAMILIA_DE_TITULOS, peso, letras });
    const { japones, coreano } = escriturasDe(texto);
    if (japones) salida.push({ familia: FAMILIA_JAPONESA, peso, letras });
    if (coreano) salida.push({ familia: FAMILIA_COREANA, peso, letras });
  }
  return salida;
}

/** Lo que espera una imagen por sus letras o su dibujo: el teléfono la quiere en 2.5 segundos (lib/compartirRapido.ts). */
const ESPERA_MS = 1500;
const UN_DIA = 86_400;

async function traerUna(traer: Traer, familia: string, peso: Peso, letras: string): Promise<LetraDeImagen | null> {
  const signal = AbortSignal.timeout(ESPERA_MS); // una sola espera para la hoja y su archivo
  const hoja = await traer(urlDeHoja(familia, peso, letras), { signal, next: { revalidate: UN_DIA } });
  if (!hoja.ok) return null;
  const url = urlDeLetra(await hoja.text());
  if (!url) return null;
  const archivo = await traer(url, { signal, next: { revalidate: UN_DIA } });
  if (!archivo.ok) return null;
  return { name: familia, data: await archivo.arrayBuffer(), weight: peso, style: "normal" };
}

/**
 * Las letras para los textos de una imagen. Nunca falla: lo que no llegue se
 * queda fuera y next/og usa su letra genérica para eso. Si no llega ninguna,
 * `undefined` y no una lista vacía: con ella next/og no pone la suya, no puede
 * dibujar y corta la conexión sin mandar nada.
 */
export async function cargarLetras(piezas: Pieza[], traer: Traer = fetch): Promise<LetraDeImagen[] | undefined> {
  const resultados = await Promise.allSettled(
    pedidos(piezas).map(({ familia, peso, letras }) => traerUna(traer, familia, peso, letras)),
  );
  const letras = resultados.flatMap((r) => (r.status === "fulfilled" && r.value ? [r.value] : []));
  return letras.length ? letras : undefined;
}

/**
 * Un dibujo propio como dirección `data:` para meterlo en la imagen. Solo
 * acepta SVG; cualquier otra cosa, o un fallo, deja el escalón sin dibujo.
 */
export async function dibujoComoDatos(url: URL, traer: Traer = fetch): Promise<string | null> {
  try {
    const r = await traer(url.toString(), { signal: AbortSignal.timeout(ESPERA_MS), next: { revalidate: UN_DIA } });
    if (!r.ok) return null;
    const svg = await r.text();
    if (!svg.trimStart().startsWith("<svg")) return null;
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  } catch {
    return null;
  }
}
