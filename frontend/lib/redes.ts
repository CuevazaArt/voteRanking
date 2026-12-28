// Los botones para compartir en redes y mensajeros (docs/COMPARTIR.md).
// Sin React y sin dependencias: se prueban con `npm test` (redes.test.ts).
//
// Cuatro reglas, que la prueba vigila:
// 1. Un botón es un enlace normal a la página de compartir de la red. La web
//    no carga programas, imágenes ni widgets de ninguna red: nadie sabe que
//    alguien visitó voteRanking hasta que esa persona toca un botón.
// 2. Solo va "activa" una red cuyo enlace funciona hoy desde la web. Las
//    demás van como "Próximamente", con el estado escrito y en gris.
// 3. El nombre de la red va escrito, junto a su logotipo (lib/logosDeRedes.ts).
//    Las que esperan llevan el logotipo en gris por decisión del proyecto, aunque
//    casi todas las guías de marca piden no recolorearlo: queda para el
//    abogado antes de la red principal (docs/COMPARTIR.md).
// 4. El color es el de la red y la tinta que va encima se lee (contraste AA).

/** La marca de campaña: dice por qué botón salió un enlace, sin identificar a nadie. */
export const MARCA_DE_CAMPANA = "via";

export type EstadoDeRed = "activa" | "proximamente";

/** Por qué una red espera: le falta una imagen para guardar o aceptar sus condiciones (docs/COMPARTIR.md). */
export type MotivoDeEspera = "imagen" | "condiciones";

export type Red = {
  /** También es la marca de campaña del enlace: `?via=whatsapp`. */
  id: string;
  /** Nombre propio: no se traduce. */
  nombre: string;
  estado: EstadoDeRed;
  /** El color de la red, para el fondo del botón. Las próximas no lo llevan: van en gris. */
  color?: string;
  /** La tinta del nombre sobre ese color. */
  tinta?: string;
  /** Arma el enlace de compartir con un texto y una dirección. Solo las activas. */
  enlace?: (texto: string, url: string) => string;
  /** true: el enlace está en la documentación oficial de la red. false: es el de uso común y funciona, pero no lo encontramos documentado. */
  documentado?: boolean;
  /** Dónde se leyó el enlace o la regla (15 de diciembre de 2026). */
  fuente?: string;
  /** Solo las próximas: por qué esperan. */
  motivo?: MotivoDeEspera;
};

const TINTA_CLARA = "#ffffff";
/** La tinta de noche de la identidad (`--tinta` en globals.css). */
const TINTA_OSCURA = "#1a1430";

/** El gris de las redes que todavía no se pueden atender (`.red[data-estado="proximamente"]` en globals.css). */
export const GRIS_DE_ESPERA = "#aaa7b5";

const c = encodeURIComponent;

/** Bluesky admite 300 caracteres en total: el texto se recorta para que la dirección quepa entera. */
export const TOPE_DE_BLUESKY = 300;

/** Recorta un texto a `tope` caracteres, con puntos suspensivos si no cabía. */
export function recortar(texto: string, tope: number): string {
  const letras = Array.from(texto);
  if (letras.length <= tope) return texto;
  return `${letras.slice(0, Math.max(0, tope - 1)).join("").trimEnd()}…`;
}

/** Las redes, en el orden en que se muestran: primero las activas. */
export const REDES: readonly Red[] = [
  {
    id: "whatsapp",
    nombre: "WhatsApp",
    estado: "activa",
    color: "#25d366",
    tinta: TINTA_OSCURA,
    enlace: (texto, url) => `https://wa.me/?text=${c(`${texto} ${url}`)}`,
    documentado: true,
    fuente: "https://faq.whatsapp.com/5913398998672934",
  },
  {
    id: "x",
    nombre: "X",
    estado: "activa",
    color: "#000000",
    tinta: TINTA_CLARA,
    enlace: (texto, url) => `https://x.com/intent/tweet?text=${c(texto)}&url=${c(url)}`,
    documentado: true,
    fuente: "https://docs.x.com/x-for-websites/post-button/guides/web-intent",
  },
  {
    id: "telegram",
    nombre: "Telegram",
    estado: "activa",
    color: "#26a5e4",
    tinta: TINTA_OSCURA,
    enlace: (texto, url) => `https://t.me/share/url?url=${c(url)}&text=${c(texto)}`,
    documentado: true,
    fuente: "https://core.telegram.org/widgets/share",
  },
  {
    id: "facebook",
    nombre: "Facebook",
    estado: "activa",
    color: "#0866ff",
    tinta: TINTA_CLARA,
    // Facebook toma el texto y la imagen de la propia página (su vista previa).
    enlace: (_texto, url) => `https://www.facebook.com/sharer/sharer.php?u=${c(url)}`,
    documentado: false,
  },
  {
    id: "reddit",
    nombre: "Reddit",
    estado: "activa",
    color: "#ff4500",
    tinta: TINTA_OSCURA,
    enlace: (texto, url) => `https://www.reddit.com/submit?url=${c(url)}&title=${c(texto)}`,
    documentado: false,
  },
  {
    id: "threads",
    nombre: "Threads",
    estado: "activa",
    color: "#000000",
    tinta: TINTA_CLARA,
    enlace: (texto, url) => `https://www.threads.com/intent/post?text=${c(texto)}&url=${c(url)}`,
    documentado: true,
    fuente: "https://developers.facebook.com/docs/threads/threads-web-intents",
  },
  {
    id: "bluesky",
    nombre: "Bluesky",
    estado: "activa",
    color: "#0560ff",
    tinta: TINTA_CLARA,
    enlace: (texto, url) => {
      const sitio = Math.max(0, TOPE_DE_BLUESKY - Array.from(url).length - 1);
      return `https://bsky.app/intent/compose?text=${c(`${recortar(texto, sitio)} ${url}`.trim())}`;
    },
    documentado: true,
    fuente: "https://docs.bsky.app/docs/advanced-guides/intent-links",
  },
  // Instagram y TikTok no reciben enlaces desde la web: solo imágenes o video
  // desde sus aplicaciones. Llegarán con una tarjeta para guardar.
  { id: "instagram", nombre: "Instagram", estado: "proximamente", motivo: "imagen" },
  { id: "tiktok", nombre: "TikTok", estado: "proximamente", motivo: "imagen" },
  // LINE tiene enlace, pero usarlo es aceptar sus condiciones y poner su icono
  // oficial sin tocar: es una decisión pendiente.
  { id: "line", nombre: "LINE", estado: "proximamente", motivo: "condiciones" },
];

/** Una dirección con su marca de campaña (`?via=whatsapp`), sin perder lo que ya traía. */
export function conCampana(url: string, marca: string): string {
  const [sinAncla, ancla] = url.split("#", 2);
  const [base, consulta = ""] = sinAncla.split("?", 2);
  const partes = consulta.split("&").filter((p) => p && p.split("=")[0] !== MARCA_DE_CAMPANA);
  partes.push(`${MARCA_DE_CAMPANA}=${c(marca)}`);
  return `${base}?${partes.join("&")}${ancla === undefined ? "" : `#${ancla}`}`;
}

export type BotonDeRed = { id: string; nombre: string; href: string; color: string; tinta: string };

/** Los botones de las redes activas para compartir un texto y una dirección. */
export function botonesDeRedes(texto: string, url: string): BotonDeRed[] {
  return REDES.flatMap((r) =>
    r.estado === "activa" && r.enlace && r.color && r.tinta
      ? [{ id: r.id, nombre: r.nombre, href: r.enlace(texto, conCampana(url, r.id)), color: r.color, tinta: r.tinta }]
      : []);
}

/** Las redes que todavía no se pueden atender, para mostrarlas en gris. */
export function redesProximas(): Red[] {
  return REDES.filter((r) => r.estado === "proximamente");
}
