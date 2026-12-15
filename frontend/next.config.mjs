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

/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  // No anunciar con qué está hecho el sitio ("X-Powered-By: Next.js").
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};
