// Lo que se les ofrece a los buscadores y a los asistentes (docs/AGENTES.md):
// las páginas para todos y cada tema, en los seis idiomas. Quedan fuera las que
// ya piden no salir en buscadores (Trove, los hilos, el ranking de fans, la
// invitación, las de prueba). Lógica pura.
import type { MetadataRoute } from "next";
import { alternativas, conIdioma, CODIGOS } from "./i18n/idiomas.ts";
import { RUTAS_LEGALES } from "./legales/index.ts";
import { AGENTES, GRAN_CINTA, rutaDelTema, SALA } from "./rutas.ts";

export const PAGINAS_PARA_TODOS: readonly string[] = [
  "/", "/galaxy", GRAN_CINTA, SALA, "/guide/wallet", AGENTES, "/archive", "/contribute", "/identity", "/contact",
  RUTAS_LEGALES.soporte, RUTAS_LEGALES.terminos, RUTAS_LEGALES.privacidad,
];

const sinDiagonal = (sitio: string) => sitio.replace(/\/+$/, "");

/** Cada página una vez por idioma, y cada una dice dónde están las otras. */
export function mapaDelSitio(sitio: string, temas: readonly string[]): MetadataRoute.Sitemap {
  const base = sinDiagonal(sitio);
  const entero = (ruta: string) => `${base}${ruta}`;
  return [...PAGINAS_PARA_TODOS, ...temas.map(rutaDelTema)].flatMap((ruta) => {
    const languages = Object.fromEntries(Object.entries(alternativas(ruta)).map(([idioma, a]) => [idioma, entero(a)]));
    return CODIGOS.map((idioma) => ({ url: entero(conIdioma(idioma, ruta)), alternates: { languages } }));
  });
}

// Vistas de una página que ya se puede leer sin ellas: el mapa centrado en cada cosa (unas
// 2,270 direcciones en los seis idiomas), una búsqueda y un filtro del histórico. Los robots
// las recorrían a toda hora, cada una con su lectura de la base (30 de diciembre de 2026,
// docs/AGENTES.md). La página sin preguntas, cada tema y cada voto se siguen leyendo.
const VISTAS_REPETIDAS = ["/*/galaxy?", "/*/search?", "/*/archive?"];
// Quien arma la tarjeta de un enlace compartido sí las abre: pide solo la que alguien compartió.
const ARMAN_TARJETAS = [
  "Twitterbot", "facebookexternalhit", "LinkedInBot", "Slackbot-LinkExpanding", "Discordbot", "TelegramBot", "WhatsApp", "Line", "redditbot",
];

/** Todo el sitio se puede leer; el puente del foro no es una página, y las vistas repetidas no hacen falta. */
export const permisosDeLectura = (sitio: string): MetadataRoute.Robots => ({
  rules: [
    { userAgent: "*", allow: "/", disallow: ["/api/", ...VISTAS_REPETIDAS] },
    { userAgent: ARMAN_TARJETAS, allow: "/", disallow: "/api/" },
  ],
  sitemap: `${sinDiagonal(sitio)}/sitemap.xml`,
});
