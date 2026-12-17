// El ícono del sitio (pestaña del navegador, favoritos, pantalla de inicio del
// teléfono): el podio con gemas que también usa la app de Xaman. Sale de
// un solo dibujo de 1024 px; los recortes viven en public/ (favicon.ico y
// public/iconos/) y se rehacen con herramientas/iconos.py.
//   - favicon.ico (16, 32 y 48 px) e icono-32.png: el podio más cerrado,
//     para que se lea en una pestaña.
//   - icono-192.png, icono-512.png y apple-touch-icon.png (180 px): el dibujo
//     completo, con su margen, porque el teléfono le recorta las esquinas.
// public/iconos/ también está en el matcher de middleware.ts y en
// lib/i18n/idiomas.ts: sin eso, la dirección se mandaría a una página con
// idioma y el ícono no cargaría.

/** Cada archivo con su tamaño en píxeles (cuadrado). La prueba revisa que exista y mida eso. */
export const ARCHIVOS_DE_ICONO = {
  "favicon.ico": 48,
  "iconos/icono-32.png": 32,
  "iconos/icono-192.png": 192,
  "iconos/icono-512.png": 512,
  "iconos/apple-touch-icon.png": 180,
} as const;

export const ICONOS = {
  icon: [
    { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
    { url: "/iconos/icono-32.png", type: "image/png", sizes: "32x32" },
    { url: "/iconos/icono-192.png", type: "image/png", sizes: "192x192" },
    { url: "/iconos/icono-512.png", type: "image/png", sizes: "512x512" },
  ],
  apple: [{ url: "/iconos/apple-touch-icon.png", sizes: "180x180" }],
};
