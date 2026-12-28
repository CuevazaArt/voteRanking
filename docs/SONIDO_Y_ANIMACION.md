# Sonido y animación: la base de la fiesta

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

Juan eligió el 14 de diciembre de 2026 esta base: **ECharts** para las gráficas, **Motion** para animar la interfaz y **sonido propio**, sintetizado en el navegador. Así las gráficas que ya existen se enriquecen sin rehacerlas y no hay archivos de audio que licenciar.

**Un solo archivo de audio.** La pieza del veredicto del teatro (`frontend/public/music/teatro-veredicto.ogg` y `.mp3`, desde el 17 de diciembre de 2026) es la única música grabada del sitio. Es propia: se compuso para voteRanking y se sintetizó desde cero con código, sin muestras ni melodías ajenas. Todo lo demás suena en el navegador.

## Qué hace cada pieza

| Pieza | Para qué | Dónde |
|---|---|---|
| ECharts | Barras, posiciones, radar, red y pulso de votos, con sus animaciones de entrada y de cambio | `frontend/components/*Chart*.tsx`, `RankingBars.tsx` |
| Motion | Resortes al tocar botones, el podio que se reacomoda al cambiar de vista, números que cuentan | `MotionRoot.tsx`, `Podium.tsx`, `AnimatedNumber.tsx` |
| CSS | Entradas de tarjetas y podios, que se ven aunque no cargue JavaScript | `frontend/app/globals.css` |
| Sonido | Dos notas al firmar, fanfarria al confirmarse el voto y sonidos cortos de la interfaz, hechos con Web Audio. Desde el 15 de diciembre de 2026 suenan con la marimba, las palmas y la sonaja de la identidad (`IDENTIDAD.md`) | `frontend/lib/sound.ts` |
| Papel picado | La celebración del voto en dos tiempos, en canvas: destello al firmar; guirnalda, papel, listones y cohetes al confirmarse ([sección 8](VOTO_Y_FIESTA.md#8-las-fiestas-grandes)) | `frontend/lib/celebrate.ts` |
| Sello | "Voto confirmado", en la hoja del voto; con las animaciones en pausa aparece fijo | `VoteSheet.tsx`, `globals.css` |
| Los dos botones | Sonido y animaciones, juntos en la cabecera de todas las páginas | `frontend/components/Ambiente.tsx`, `frontend/lib/animaciones.ts` |
| Los dos interruptores | Lo mismo, dentro de Ajustes, la hoja del engranaje ([EN_EL_CELULAR.md](EN_EL_CELULAR.md)). Dicen y cambian lo mismo que los botones | `frontend/components/HojaDeAjustes.tsx` |

## Reglas

- **La música y los sonidos empiezan encendidos, por ahora.** Juan lo pidió el 24 de diciembre de 2026 ("deja on la musica y sonidos por defecto por ahora"). Antes el sitio empezaba en silencio (decisión 8 de la revisión general, 15 de diciembre de 2026). Para volver a eso basta con poner en `false` los dos valores de `SOUND_DEFAULTS` (`frontend/lib/sound.ts`) y las dos líneas de su prueba.
- **Quien ya eligió, encender o apagar, conserva su elección** en ese navegador. Se apaga con un toque en el botón de la cabecera, en todas las páginas y también con el teclado; lo que esté sonando se calla en ese momento. Al encenderlo suena un saludo corto de marimba. Los sonidos cortos de la interfaz son un segundo ajuste (la casilla de "Prueba la fiesta", en la portada) y solo suenan si el sonido del sitio está encendido.
- **Nada suena antes del primer toque.** Ningún navegador lo permite. Hasta entonces el sitio no pide audio, el botón sale encendido pero con las ondas tenues, y su letrero dice que el sonido empieza con el primer toque o tecla. Lo que quiso sonar antes se pierde: no se acumula. Si el toque llega a media función del teatro, la música entra ahí mismo, a tiempo con lo que se ve. Si lo primero que se toca es el botón de sonido, se apaga sin que suene nada.
- **Qué suena solo:** la música del teatro (en la portada, en cada visita con función), la fiesta del ranking general cuando llegan votos, la cuenta atrás de los últimos 10 segundos y las fiestas de cierre y despedida. Con las animaciones en pausa el teatro no tiene función ni música. En otra pestaña, la música del teatro se calla.
- **Si la fiesta se queda callada, el botón avisa.** Solo cuando el sitio empieza en silencio, así que por ahora no se ve. La primera vez que una fanfarria no suena porque el sonido sigue apagado de origen, un aro dorado rodea el botón de sonido. Pasa una vez por visita y nunca a quien ya eligió, encender o apagar.
- **Las animaciones se pausan con un botón visible** en la cabecera, junto al de sonido. Pausa todo el sitio: ECharts apaga sus animaciones, Motion deja solo cambios de opacidad, el CSS acorta las animaciones y transiciones, el carrusel no avanza solo y no hay papel picado ni vibración. Si la fiesta está cayendo cuando se pausa, el papel se va en ese momento.
- **Reducir movimiento se respeta en todo:** quien lo pidió en su sistema encuentra el sitio ya en pausa. El botón manda después en los dos sentidos, solo en este sitio y en ese navegador: puede reanudar aquí aunque su sistema pida menos movimiento. Si elige lo mismo que su sistema, el sitio vuelve a seguir al sistema.
- **Un solo lugar decide si se anima:** `lib/animaciones.ts`. Ningún componente pregunta por su cuenta por "reducir movimiento"; una prueba lo vigila. En el CSS, cada regla de `prefers-reduced-motion` tiene su gemela para `html[data-animaciones="pausadas"]`; otra prueba vigila que digan lo mismo.
- **Cada toque contesta:** un letrero corto ("Sonido encendido", "Animaciones en pausa") aparece bajo los botones y lo oye quien usa lector de pantalla. En pantallas angostas los botones muestran solo su dibujo; el nombre sigue ahí para el lector de pantalla.
- **Solo se anima transform y opacity**, para que se vea fluido también en celulares sencillos.
- Cada gráfica trae su resumen en texto y su tabla, para quien no la ve.

## Subhito pendiente, para "Voto y fiesta"

- Identidad visual propia (paleta, tipografía, ilustraciones).
- Sonidos más trabajados con archivos, encargados o con licencia clara. Ya hay dónde ponerlos: `loadSample("signed" | "confirmed" | "tap" | …, dirección)` en `sound.ts` hace que el archivo suene en lugar del sintetizado, sin cambiar a quien lo usa.

La celebración del voto en dos tiempos ya está construida (ver [VOTO_Y_FIESTA.md](VOTO_Y_FIESTA.md)). Usa los colores actuales; cuando exista la identidad propia, se cambian en `celebrate.ts` (`COLORS`) y en `globals.css`.
