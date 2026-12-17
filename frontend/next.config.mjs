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
export const PAGINAS_MUDADAS = [
  ["soporte", "support"],
  ["terminos", "terms"],
  ["privacidad", "privacy"],
  ["animaciones", "animations"],
  ["apoyar", "contribute"],
  ["buscar", "search"],
  ["contacto/bandeja", "contact/inbox"],
  ["contacto", "contact"],
  ["foro/hilo/:id", "forum/thread/:id"],
  ["foro/moderacion", "forum/moderation"],
  ["foro/traducciones", "forum/translations"],
  ["foro", "forum"],
  ["guia/wallet", "guide/wallet"],
  ["guia", "guide"],
  ["identidad", "identity"],
  ["imagen", "image"],
  ["mis-votos", "my-votes"],
  ["red", "network"],
  ["teatro", "theater"],
  ["voto/:community/:ranking/:candidate/imagen", "vote/:community/:ranking/:candidate/image"],
  ["voto/:community/:ranking/:candidate", "vote/:community/:ranking/:candidate"],
  ["r/:community/:ranking/comentario/:id/imagen", "r/:community/:ranking/comment/:id/image"],
  ["r/:community/:ranking/comentario/:id", "r/:community/:ranking/comment/:id"],
  ["r/:community/:ranking/imagen", "r/:community/:ranking/image"],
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

export const rutasMudadas = [
  ...PAGINAS_MUDADAS.flatMap(([vieja, nueva]) => [
    { source: `/${vieja}`, destination: `/${nueva}`, permanent: true },
    { source: `/:lang(en|es|ja|ko|pt|de)/${vieja}`, destination: `/:lang/${nueva}`, permanent: true },
  ]),
  ...CARPETAS_MUDADAS.map(([vieja, nueva]) => (vieja.includes(".")
    ? { source: `/${vieja}`, destination: `/${nueva}`, permanent: true }
    : { source: `/${vieja}/:file*`, destination: `/${nueva}/:file*`, permanent: true })),
];

/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  // No anunciar con qué está hecho el sitio ("X-Powered-By: Next.js").
  poweredByHeader: false,
  async redirects() {
    return rutasMudadas;
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};
