# Sonido y animación: la base de la fiesta

Juan eligió el 14 de diciembre de 2026 esta base: **ECharts** para las gráficas, **Motion** para animar la interfaz y **sonido propio**, sintetizado en el navegador. Así las gráficas que ya existen se enriquecen sin rehacerlas y no hay archivos de audio que licenciar.

## Qué hace cada pieza

| Pieza | Para qué | Dónde |
|---|---|---|
| ECharts | Barras, posiciones, radar, red y pulso de votos, con sus animaciones de entrada y de cambio | `frontend/components/*Chart*.tsx`, `RankingBars.tsx` |
| Motion | Resortes al tocar botones, el podio que se reacomoda al cambiar de vista, números que cuentan | `MotionRoot.tsx`, `Podium.tsx`, `AnimatedNumber.tsx` |
| CSS | Entradas de tarjetas y podios, que se ven aunque no cargue JavaScript | `frontend/app/globals.css` |
| Sonido | Fanfarria al votar y sonidos cortos de la interfaz, hechos con Web Audio | `frontend/lib/sound.ts` |
| Papel picado | La celebración del voto, en canvas | `frontend/lib/celebrate.ts` |

## Reglas

- **El sonido se apaga con un botón visible** en la cabecera. La fanfarria del voto suena por omisión; los sonidos de la interfaz están apagados hasta que la persona los enciende.
- **Reducir movimiento se respeta en todo:** ECharts apaga sus animaciones, Motion deja solo cambios de opacidad, el CSS acorta las transiciones y no hay papel picado.
- **Solo se anima transform y opacity**, para que se vea fluido también en celulares sencillos.
- Cada gráfica trae su resumen en texto y su tabla, para quien no la ve.

## Subhito pendiente, para "Voto y fiesta"

- Identidad visual propia (paleta, tipografía, ilustraciones).
- Sonidos más trabajados con archivos, encargados o con licencia clara. Se suman en `sound.ts` sin cambiar a quien los usa.
- La celebración completa del voto en dos tiempos.
