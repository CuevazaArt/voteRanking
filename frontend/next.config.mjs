// Cabeceras de seguridad que acompañan a todas las páginas y respuestas.
// Son las básicas y no cambian nada de lo que se ve:
// - nosniff: el navegador no adivina tipos de archivo.
// - X-Frame-Options / frame-ancestors: nadie puede meter el sitio dentro de
//   un marco en otra página para engañar con clics (aquí se firma con wallet).
// - Referrer-Policy: a otros sitios solo se les dice de qué dominio vienes.
// - Permissions-Policy: el sitio no usa cámara, micrófono ni ubicación.
// HTTPS forzado (HSTS) lo pone Vercel por su cuenta.
export const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

// Todo lo que el sitio muestra al mundo va en inglés, direcciones incluidas
// (docs/IDIOMAS.md). Varias páginas nacieron en español (/soporte, /foro,
// /voto…) y se mudaron. Las direcciones viejas siguen funcionando: redirigen
// para siempre (308) a las nuevas, con o sin idioma delante, para no romper
// enlaces que ya se compartieron. El orden importa: lo más largo va primero.
//
// Desde el 24 de diciembre de 2026 las direcciones usan las palabras del
// glosario (docs/GLOSARIO.md): un tema se nombra solo con su nombre corto, sin
// la galaxia; el foro es la Sala del jurado y la cinta de todos, The Grand
// Ribbon. /category/<nombre> queda reservada para la página de cada categoría.
const NO_ES_LA_IMAGEN = "((?!image(?:/|$))[^/]+)"; // /vote/<tema>/<candidato>/image es una dirección de hoy
export const PAGINAS_MUDADAS = [
  // La Ayuda vivía en /support, que se confundía con el botón "Support" de apoyar al
  // proyecto (/contribute). Se mudó el 27 de diciembre de 2026.
  ["soporte", "help"],
  ["support", "help"],
  ["terminos", "terms"],
  ["privacidad", "privacy"],
  ["animaciones", "animations"],
  ["apoyar", "contribute"],
  ["buscar", "search"],
  ["contacto/bandeja", "contact/inbox"],
  ["contacto", "contact"],
  ["foro/hilo/:id", "jury-room/thread/:id"],
  ["foro/moderacion", "jury-room/moderation"],
  ["foro/traducciones", "jury-room/translations"],
  ["foro", "jury-room"],
  ["forum/thread/:id/image", "jury-room/thread/:id/image"],
  ["forum/thread/:id", "jury-room/thread/:id"],
  ["forum/moderation", "jury-room/moderation"],
  ["forum/translations", "jury-room/translations"],
  ["forum", "jury-room"],
  ["ribbon", "grand-ribbon"],
  // La guía tiene una sola página: quien llega a /guia o recorta la dirección a
  // /guide cae en ella, no en un 404.
  ["guia/wallet", "guide/wallet"],
  ["guia", "guide/wallet"],
  ["guide", "guide/wallet"],
  ["identidad", "identity"],
  ["imagen", "image"],
  // La página de cada quien nació como "Mis votos" y desde el 24 de diciembre de
  // 2026 se llama Trove. Las misiones son una de sus pestañas.
  ["mis-votos", "trove"],
  ["my-votes/missions", "trove/missions"],
  ["my-votes/trophies", "trove/trophies"],
  ["my-votes", "trove"],
  ["missions", "trove/missions"],
  // La página del mapa: nació en /red, se mudó a /network y desde el 21 de
  // diciembre de 2026 se llama The Galaxy.
  ["red", "galaxy"],
  ["network", "galaxy"],
  ["teatro", "theater"],
  ["voto/:galaxy/:topic/:candidate/imagen", "vote/:topic/:candidate/image"],
  ["voto/:galaxy/:topic/:candidate", "vote/:topic/:candidate"],
  ["vote/:galaxy/:topic/:candidate/image", "vote/:topic/:candidate/image"],
  [`vote/:galaxy/:topic/:candidate${NO_ES_LA_IMAGEN}`, "vote/:topic/:candidate"],
  ["topic/:topic/comentario/:id/imagen", "topic/:topic/comment/:id/image"],
  ["topic/:topic/comentario/:id", "topic/:topic/comment/:id"],
  ["topic/:topic/imagen", "topic/:topic/image"],
];

// Las carpetas de archivos sueltos (dibujos, logotipos, íconos) también se
// mudaron al inglés; sus direcciones viejas redirigen igual.
export const CARPETAS_MUDADAS = [
  ["postulados", "candidates"],
  ["marcas/redes", "brands/social"],
  ["marcas", "brands"],
  ["iconos/icono-32.png", "icons/icon-32.png"],
  ["iconos/icono-192.png", "icons/icon-192.png"],
  ["iconos/icono-512.png", "icons/icon-512.png"],
  ["iconos", "icons"],
  ["escenas", "scenes"],
];

// The catalog's short names moved to English before the first vote (17 Dec 2026).
// Each topic's old address, which carried its galaxy, leads to its new one with
// every page under it. The galaxy on the right is only for the reader.
export const RANKINGS_MUDADOS = [
  ["lenguajes/mejor-lenguaje", "languages/best-programming-language"],
  ["lenguajes/mas-elegante", "languages/most-elegant-language"],
  ["lenguajes/mas-veloz", "languages/fastest-language"],
  ["lenguajes/mas-legible", "languages/most-readable-language"],
  ["lenguajes/mas-temido", "languages/most-dreaded-language"],
  // El nombre corto de un tema es único en todo el sitio desde el 24 de diciembre
  // de 2026: el de estos cinco era demasiado general.
  ["languages/best", "languages/best-programming-language"],
  ["languages/most-elegant", "languages/most-elegant-language"],
  ["languages/fastest", "languages/fastest-language"],
  ["languages/most-readable", "languages/most-readable-language"],
  ["languages/most-dreaded", "languages/most-dreaded-language"],
  ["oficio-dev/mejor-editor", "dev-craft/best-editor"],
  ["oficio-dev/mejor-sistema-operativo", "dev-craft/best-os"],
  ["oficio-dev/mejor-control-de-versiones", "dev-craft/best-version-control"],
  ["oficio-dev/tabuladores-o-espacios", "dev-craft/tabs-or-spaces"],
  ["oficio-dev/bug-mas-temible", "dev-craft/most-fearsome-bug"],
  ["oficio-dev/mejor-metodo-de-depuracion", "dev-craft/best-debugging-method"],
  ["oficio-dev/bebida-del-programador", "dev-craft/programmers-drink"],
  ["oficio-dev/frase-mas-temida", "dev-craft/most-dreaded-phrase"],
  ["ideas-de-cadena/idea-criptografica-mas-elegante", "blockchain-ideas/most-elegant-crypto-idea"],
  ["ideas-de-cadena/mejor-mecanismo-de-consenso", "blockchain-ideas/best-consensus"],
  ["ideas-de-cadena/expresion-cripto-mas-iconica", "blockchain-ideas/most-iconic-crypto-phrase"],
  ["ideas-de-cadena/peor-pesadilla-cripto", "blockchain-ideas/worst-crypto-nightmare"],
  ["historia-de-la-computacion/maquina-mas-legendaria", "computing-history/most-legendary-machine"],
  ["historia-de-la-computacion/algoritmo-mas-bello", "computing-history/most-beautiful-algorithm"],
  ["historia-de-la-computacion/estructura-de-datos-favorita", "computing-history/best-data-structure"],
  ["ciencia/elemento-mas-fascinante", "science/most-fascinating-element"],
  ["ciencia/planeta-mas-fascinante", "science/most-fascinating-planet"],
  ["ciencia/figura-del-cielo-mas-bella", "science/loveliest-night-sky-sight"],
  ["naturaleza/animal-mas-asombroso", "nature/most-amazing-animal"],
  ["naturaleza/animal-mas-inteligente", "nature/most-intelligent-animal"],
  ["naturaleza/animal-mas-bello", "nature/most-beautiful-animal"],
  ["naturaleza/arbol-mas-majestuoso", "nature/most-majestic-tree"],
  ["naturaleza/flor-mas-bella", "nature/most-beautiful-flower"],
  ["sabores/platillo-mas-emblematico", "flavors/most-iconic-dish"],
  ["sabores/mejor-postre", "flavors/best-dessert"],
  ["sabores/fruta-favorita", "flavors/best-fruit"],
  ["formas-y-colores/color-mas-bello", "shapes-and-colors/most-beautiful-color"],
  ["formas-y-colores/figura-mas-perfecta", "shapes-and-colors/most-perfect-shape"],
  ["formas-y-colores/numero-mas-fascinante", "shapes-and-colors/most-fascinating-number"],
  ["cultura-clasica/criatura-mitologica-mas-poderosa", "classical-culture/most-powerful-mythical-being"],
  ["cultura-clasica/maravilla-del-mundo-antiguo", "classical-culture/greatest-ancient-wonder"],
  ["cultura-clasica/sitio-arqueologico-mas-impresionante", "classical-culture/most-impressive-archaeological-site"],
  ["cultura-clasica/obra-literaria-clasica", "classical-culture/greatest-literary-classic"],
  ["cultura-clasica/obra-musical-clasica", "classical-culture/greatest-classical-music"],
  ["vida-cotidiana/sonido-mas-bonito", "everyday-life/loveliest-sound"],
  ["vida-cotidiana/mejor-estacion-del-ano", "everyday-life/best-season"],
  ["vida-cotidiana/mejor-dia-de-la-semana", "everyday-life/best-day-of-the-week"],
  ["voteranking/gran-ranking", "voteranking/grand-ranking"],
];
export const rutasMudadas = [
  ...RANKINGS_MUDADOS.flatMap(([vieja, nueva]) => {
    const tema = nueva.split("/")[1];
    return [
      { source: `/r/${vieja}/:rest*`, destination: `/topic/${tema}/:rest*`, permanent: true },
      { source: `/:lang(en|es|ja|ko|pt|de)/r/${vieja}/:rest*`, destination: `/:lang/topic/${tema}/:rest*`, permanent: true },
    ];
  }),
  ...PAGINAS_MUDADAS.flatMap(([vieja, nueva]) => [
    { source: `/${vieja}`, destination: `/${nueva}`, permanent: true },
    { source: `/:lang(en|es|ja|ko|pt|de)/${vieja}`, destination: `/:lang/${nueva}`, permanent: true },
  ]),
  // Lo demás que vivía en /r/<galaxia>/<tema>: el mismo tema, sin la galaxia.
  { source: "/r/:galaxy/:topic/:rest*", destination: "/topic/:topic/:rest*", permanent: true },
  { source: "/:lang(en|es|ja|ko|pt|de)/r/:galaxy/:topic/:rest*", destination: "/:lang/topic/:topic/:rest*", permanent: true },
  ...CARPETAS_MUDADAS.map(([vieja, nueva]) => (vieja.includes(".")
    ? { source: `/${vieja}`, destination: `/${nueva}`, permanent: true }
    : { source: `/${vieja}/:file*`, destination: `/${nueva}/:file*`, permanent: true })),
];

/** @type {import('next').NextConfig} */
/** Si el sitio guarda en disco las páginas que refresca. Solo las pruebas lo apagan (pruebas.env). */
export const paginasEnDisco = (entorno) => entorno.VR_PAGINAS_EN_MEMORIA !== "1";

export default {
  reactStrictMode: true,
  experimental: { isrFlushToDisk: paginasEnDisco(process.env) },
  // No anunciar con qué está hecho el sitio ("X-Powered-By: Next.js").
  poweredByHeader: false,
  async redirects() {
    return rutasMudadas;
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};
