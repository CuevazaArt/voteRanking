// El ícono del sitio (pestaña del navegador, favoritos, pantalla de inicio del
// teléfono): el podio con gemas que también usa la app de Xaman. Sale de
// un solo dibujo de 1024 px; los recortes viven en public/ (favicon.ico y
// public/icons/) y se rehacen con herramientas/iconos.py.
//   - favicon.ico (16, 32 y 48 px) e icon-32.png: el podio más cerrado,
//     para que se lea en una pestaña.
//   - icon-192.png, icon-512.png y apple-touch-icon.png (180 px): el dibujo
//     completo, con su margen, porque el teléfono le recorta las esquinas.
//   - icon-maskable-192.png e icon-maskable-512.png: el mismo dibujo más chico,
//     para la pantalla de inicio de Android, que lo recorta con la forma de cada
//     teléfono (docs/EN_EL_CELULAR.md). Solo los nombra app/manifest.ts.
// public/icons/ también está en el matcher de middleware.ts y en
// lib/i18n/idiomas.ts: sin eso, la dirección se mandaría a una página con
// idioma y el ícono no cargaría.

/** Cada archivo con su tamaño en píxeles (cuadrado). La prueba revisa que exista y mida eso. */
export const ARCHIVOS_DE_ICONO = {
  "favicon.ico": 48,
  "icons/icon-32.png": 32,
  "icons/icon-192.png": 192,
  "icons/icon-512.png": 512,
  "icons/icon-maskable-192.png": 192,
  "icons/icon-maskable-512.png": 512,
  "icons/apple-touch-icon.png": 180,
} as const;

export const ICONOS = {
  icon: [
    { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
    { url: "/icons/icon-32.png", type: "image/png", sizes: "32x32" },
    { url: "/icons/icon-192.png", type: "image/png", sizes: "192x192" },
    { url: "/icons/icon-512.png", type: "image/png", sizes: "512x512" },
  ],
  apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
};
