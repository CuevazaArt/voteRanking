# Pasar el sitio a voteranking.app

El sitio nació en `voteranking.vercel.app`. El dominio propio se compró el 23 de diciembre de 2026 en Cloudflare. Esta guía dice qué está atado a la dirección, en qué orden se cambia para que nadie se quede sin entrar o sin firmar, y qué pasa con la dirección vieja.

**La regla:** durante la mudanza las dos direcciones funcionan completas. La vieja se redirige solo cuando la nueva ya se probó con Xaman de verdad.

## Qué está atado a la dirección

| Qué | Dónde | Qué pasa si no se cambia |
|---|---|---|
| Permiso para abrir Xaman | Consola de Xaman, **Origin/Redirect URIs** | Desde la dirección nueva no se puede conectar ni firmar. **Va antes que todo lo demás** |
| Texto que firma la wallet (método de dos firmas) | Lector, `VR_SITE_DOMAIN` | Nombraría un sitio donde la persona no está |
| Tarjetas para compartir y dirección escrita al pie | Vercel, `NEXT_PUBLIC_SITE_URL` (se graba al compilar) | Las tarjetas seguirían diciendo y apuntando a la vieja |
| Ayuda, términos y privacidad de la app | Consola de Xaman, los tres campos de [LEGALES.md](LEGALES.md) | Siguen abriendo por la redirección |
| Enlace del repositorio | GitHub, **About**, **Website** | Igual |
| Enlaces ya compartidos, comentarios e invitación de la alpha | Fuera de nuestras manos | Siguen abriendo por la redirección |
| Anuncios, podios y memes grabados con la dirección en pantalla | Banco de contenido | Hay que volver a grabarlos antes de publicarlos |

No dependen de la dirección: la entrada con una sola firma (comprueba la app de Xaman, no el dominio), el puente del foro (compara el origen con el dominio que se está visitando), los enlaces que se copian desde el sitio (usan el dominio abierto), las lecturas del lector, la base y los votos.

**Lo que guarda el navegador no pasa de un dominio a otro.** En la dirección nueva cada persona vuelve a conectar su wallet y a entrar. Su cuenta, su apodo y sus votos siguen, porque están en la base y en la cadena. Se pierden los votos de práctica, la elección hecha sin wallet, la cinta acomodada sin cuenta y los ajustes de sonido, animaciones, estilo e idioma de quien no tiene cuenta.

## Los dos dominios a la vez

- El lector acepta una **lista** de dominios. Por omisión son `voteranking.app` y `voteranking.vercel.app`; `VR_SITE_DOMAIN` la cambia, separada por comas, y el primero es el principal.
- El puente le dice al lector en qué dominio está la persona (`X-VR-Sitio`), y el reto nombra ese.
- Una firma hecha en un dominio **no** abre sesión en el otro, aunque los dos estén en la lista. Un dominio fuera de la lista nunca se nombra: el reto lleva el principal.
- Si la lista trae algo que no es un dominio, el lector no arranca y Render deja el anterior en marcha.

## El orden

1. **Publicar este cambio** y esperar a que Render termine.
2. **Xaman**, consola de la app, **Origin/Redirect URIs**: agregar `https://voteranking.app` en una línea nueva, **sin quitar** la de antes.
3. **Vercel**, proyecto, **Settings > Domains > Add Existing**: agregar `voteranking.app` como principal y `www.voteranking.app` redirigido a él.
4. **Cloudflare**, dominio, **DNS > Records**: los registros que muestra Vercel, en **DNS only** (nube gris).
5. Esperar a que Vercel marque los dos dominios como válidos. Los `.app` solo abren con https: antes de que Vercel emita el certificado, el navegador da error.
6. **Vercel, Settings > Environment Variables**: `NEXT_PUBLIC_SITE_URL` = `https://voteranking.app`, sin barra al final, y **Redeploy** de la última publicación.
7. **Probar en el teléfono**, en `https://voteranking.app`: conectar Xaman, entrar, votar y compartir una tarjeta. Después, conectar también en la dirección vieja.
8. **Redirigir la vieja:** Vercel, **Settings > Domains**, `voteranking.vercel.app`, **Edit**, **Redirect to** `voteranking.app`, temporal (307).
9. **Xaman**: cambiar las tres direcciones de [LEGALES.md](LEGALES.md). **GitHub**: cambiar **Website**.

Si algo falla antes del paso 8, la dirección vieja sigue funcionando igual. Si falla después, basta quitar la redirección.

## La dirección vieja

- La redirección conserva la ruta y lo que lleve detrás: `/en/topic/...` abre la misma página en el dominio nuevo. Hay que comprobarlo con un enlace largo al encenderla. Si el panel no deja redirigir la dirección de Vercel, se hace en `next.config.mjs` con una regla para ese dominio.
- Las vistas previas de los PR tienen otras direcciones y no se redirigen.
- Quien esté a media firma cuando se encienda tendrá que empezar de nuevo.
- Una semana después, sin problemas: pasarla a permanente (308), quitar la dirección vieja de Xaman y dejar solo `voteranking.app` en la lista del lector.
- El proyecto conserva `voteranking.vercel.app`: la redirección no se quita nunca, para que los enlaces viejos sigan abriendo.

## Después, sin decidir

- El correo del proyecto en el dominio.
- Un subdominio para las imágenes de los fans ([IMAGENES.md](IMAGENES.md)).
