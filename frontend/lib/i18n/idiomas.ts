// Los idiomas de la web y las rutas con idioma. Lógica pura: sin React, sin
// red y sin dependencias. Se prueba con `npm test` (idiomas.test.ts).
//
// Cada idioma tiene su propia ruta: /en, /es, /ja, /ko, /pt y /de. Una
// dirección sin idioma (un enlace viejo, o escribir solo el dominio) se manda
// a la misma página en el idioma que la persona eligió con el botón. Si no ha
// elegido ninguno, en el primero de los suyos, según su navegador, que esté en
// la lista; y si ninguno está, en inglés. No se mira la región ni la dirección
// de internet, y lo que diga el navegador no se guarda.
//
// Para sumar un idioma: una línea en IDIOMAS, su diccionario en este
// directorio (copiando es.ts), su entrada en index.ts y su proveedor para el
// navegador en components/idiomas/. Nada más.

/** Los idiomas, en el orden en que salen en el botón. El primero es el de partida. */
export const IDIOMAS = [
  { codigo: "en", nombre: "English", localidad: "en-US" },
  { codigo: "es", nombre: "Español", localidad: "es-MX" },
  { codigo: "ja", nombre: "日本語", localidad: "ja-JP" },
  { codigo: "ko", nombre: "한국어", localidad: "ko-KR" },
  { codigo: "pt", nombre: "Português", localidad: "pt-BR" },
  { codigo: "de", nombre: "Deutsch", localidad: "de-DE" },
] as const;

export type Idioma = (typeof IDIOMAS)[number]["codigo"];

export const CODIGOS: readonly Idioma[] = IDIOMAS.map((i) => i.codigo);

export const IDIOMA_POR_DEFECTO: Idioma = "en";

/** La cookie donde se recuerda el idioma elegido con el botón. No guarda nada más. */
export const GALLETA_DE_IDIOMA = "vr-idioma";
/** Un año, en segundos. */
export const VIDA_DE_LA_GALLETA = 365 * 86400;

export function esIdioma(valor: unknown): valor is Idioma {
  return typeof valor === "string" && (CODIGOS as readonly string[]).includes(valor);
}

/** El idioma pedido si existe; si no, el de partida. */
export function idiomaDe(valor: unknown): Idioma {
  return esIdioma(valor) ? valor : IDIOMA_POR_DEFECTO;
}

/**
 * El idioma preferido de la persona según su navegador (la cabecera
 * `Accept-Language`, como "es-MX,es;q=0.9,en;q=0.8"), o null si no dice
 * ninguno de los nuestros. Manda el orden de preferencia (`q`; en un empate,
 * el que va antes) y de cada variante solo cuenta el idioma: es-MX es español
 * y pt-BR es portugués. Lo que venga mal escrito se salta.
 */
export function idiomaDelNavegador(cabecera: string | null | undefined): Idioma | null {
  let mejor: Idioma | null = null;
  let preferencia = 0; // q=0 quiere decir "este no": nunca gana.
  for (const parte of (cabecera ?? "").split(",")) {
    const [etiqueta, ...parametros] = parte.split(";").map((x) => x.trim().toLowerCase());
    const codigo = etiqueta.split("-")[0];
    if (!esIdioma(codigo)) continue;
    const peso = parametros.find((x) => x.startsWith("q="));
    if (peso && !/^q=(0(\.\d*)?|1(\.0*)?)$/.test(peso)) continue;
    const q = peso ? Number(peso.slice(2)) : 1;
    if (q > preferencia) [mejor, preferencia] = [codigo, q];
  }
  return mejor;
}

/**
 * En qué idioma abrir una dirección que no lo trae: el elegido con el botón
 * (la cookie) manda siempre; sin él, el del navegador; y si no, inglés.
 */
export function idiomaDeLlegada(elegido: unknown, cabecera: string | null | undefined): Idioma {
  return esIdioma(elegido) ? elegido : idiomaDelNavegador(cabecera) ?? IDIOMA_POR_DEFECTO;
}

/** El idioma con el que empieza una ruta ("/ja/jury-room" -> "ja"), o null si no trae. */
export function idiomaDeRuta(ruta: string): Idioma | null {
  const primero = ruta.split(/[/?#]/)[1] ?? "";
  return esIdioma(primero) ? primero : null;
}

/** La ruta sin su idioma: "/ja/jury-room" -> "/jury-room", "/ja" -> "/". */
export function sinIdioma(ruta: string): string {
  const idioma = idiomaDeRuta(ruta);
  if (!idioma) return ruta || "/";
  const resto = ruta.slice(idioma.length + 1);
  return resto.startsWith("/") ? resto : `/${resto}`;
}

/**
 * Un enlace interno con su idioma delante: ("ja", "/jury-room") -> "/ja/jury-room",
 * ("ja", "/#topics") -> "/ja#topics". Lo que no es una ruta del sitio
 * (otra web, un ancla suelta, un correo) se deja igual.
 */
export function conIdioma(idioma: Idioma, destino: string): string {
  if (!destino.startsWith("/") || destino.startsWith("//")) return destino;
  const limpio = sinIdioma(destino);
  if (limpio === "/") return `/${idioma}`;
  if (limpio.startsWith("/#") || limpio.startsWith("/?")) return `/${idioma}${limpio.slice(1)}`;
  return `/${idioma}${limpio}`;
}

/** La misma página en otro idioma: ("/es/jury-room?x=1", "de") -> "/de/jury-room?x=1". */
export function enOtroIdioma(ruta: string, idioma: Idioma): string {
  return conIdioma(idioma, sinIdioma(ruta));
}

// Lo que no lleva idioma: el puente del foro, lo interno de Next y los
// archivos sueltos (dibujos de postulados, logotipos de los indicativos, el
// icono, robots.txt, el manifiesto que lee el teléfono). Cada carpeta de
// `public/` tiene que estar aquí y en el `matcher` de middleware.ts: si falta,
// sus archivos se mandan a una página con idioma que no existe y no cargan. La
// prueba lo vigila.
const SIN_IDIOMA = /^\/(api|_next|candidates|categories|brands|icons|scenes|music|postulados|marcas|iconos|escenas)(\/|$)|^\/(favicon\.ico|robots\.txt|sitemap\.xml|llms\.txt|manifest\.webmanifest)$/;

/**
 * A dónde mandar una dirección que llegó sin idioma, o null si ya lo trae o
 * no lo necesita. `idioma` es el de `idiomaDeLlegada`.
 */
export function rutaConIdioma(ruta: string, idioma: Idioma = IDIOMA_POR_DEFECTO): string | null {
  if (SIN_IDIOMA.test(ruta) || idiomaDeRuta(ruta)) return null;
  return ruta === "/" || ruta === "" ? `/${idioma}` : `/${idioma}${ruta}`;
}

/** Las direcciones de una página en cada idioma, para decirle a los buscadores que son la misma. */
export function alternativas(ruta: string): Record<string, string> {
  const limpio = sinIdioma(ruta);
  const todas: Record<string, string> = {};
  for (const { codigo } of IDIOMAS) todas[codigo] = conIdioma(codigo, limpio);
  todas["x-default"] = conIdioma(IDIOMA_POR_DEFECTO, limpio);
  return todas;
}

/** Marcas de otros que los textos propios del sitio no usan, en ningún idioma. Las pruebas lo vigilan. */
export const MARCAS_AJENAS = ["Óscar", "Oscar", "Oscars", "Grammy", "Emmy", "Nobel", "オスカー", "グラミー", "오스카", "그래미"];
