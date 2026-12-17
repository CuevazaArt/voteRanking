# Accesibilidad

La accesibilidad y la experiencia de votar van primero (docs/DISENO.md, sección 1). Este documento dice qué se revisa solo, qué se revisa a mano y qué falta.

## La prueba automática

`frontend/compilado/accesibilidad.test.ts` corre en GitHub en cada push y en cada pull request, en el paso "Revisar la página compilada", después de compilar el sitio. Levanta el sitio sin lector (con los datos de ejemplo de `lib/demo.ts`), pide las páginas principales y les pasa **axe-core**, el revisor abierto de Deque, con las reglas de WCAG 2.2 niveles A y AA y sus buenas prácticas. Si axe encuentra algo, la prueba falla y dice qué regla, en qué elemento y cómo se arregla.

Páginas que revisa: la portada en los seis idiomas, un ranking normal (en español e inglés), el ranking que agrupa regiones y uno de sus hermanos, la página "Voté por…", Buscar (vacía y con resultados), La red, Foro, Mis votos, Contacto, la guía de wallet, Apoyar e Identidad. También comprueba que cada página diga su idioma en `<html lang>` y que una dirección que no existe responda 404.

Para agregar una página, súmala a la lista `PAGINAS` de la prueba.

### Lo que la prueba no ve

axe corre sobre jsdom, sin navegador, así que revisa el HTML que manda el servidor:

- **Contraste:** axe no puede medir colores pintados. Lo cubre `lib/verbena.test.ts`, que revisa que cada color de la identidad cumpla AA sobre los tres fondos.
- **Lo que aparece después de cargar:** la hoja de voto abierta, el menú de idioma desplegado, las gráficas dibujadas, la sesión del foro. Eso se revisa a mano.
- **La página que no existe:** Next 15 la manda vacía y la pinta el navegador (docs/DEFECTOS.md, M6).

## Lo que ya está hecho a mano

- Enlace "Saltar al contenido", regiones con nombre (cabecera, navegación, principal, pie) y un solo `h1` por página.
- Foco visible en todo lo que se puede pulsar (contorno cempasúchil de 3 px) y en modo de alto contraste de Windows.
- Cada gráfica trae un resumen en palabras y sus datos en una tabla (`components/ChartFigure.tsx`).
- La hoja de voto es un `<dialog>` nativo: atrapa el foco, se cierra con Escape, lleva el foco al título en cada paso y anuncia el estado con `role="status"`.
- Sonido apagado al llegar, botón para pausar animaciones y respeto a "reducir movimiento".
- Carrusel de tendencias con pausa, botones con nombre y flechas del teclado.

## Lo que falta revisar a mano

- Lector de pantalla real (NVDA en Windows, VoiceOver en iPhone y Mac, TalkBack en Android) en el flujo completo de voto.
- Teléfono real: tamaño de los toques y zoom al 200 %.
- El plugin Axe de Deque (revisión con navegador y teclado guiado) cuando esté configurado.
