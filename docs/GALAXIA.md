# The Galaxy (La Galaxia)

El mapa para explorar todo lo que se vota. Puntos 48, 49 y 50 de la revisión de la alpha. Juan eligió el nombre el 21 de diciembre de 2026; antes se llamaba "The network" (La red). Vive en `/galaxy`; `/network` y `/red` llevan ahí.

**La metáfora:** cada galaxia junta categorías que van juntas, cada tema es un sistema y cada candidato, una estrella que brilla más cuando recibe votos. En japonés, coreano, portugués y alemán el nombre (銀河, 은하, A Galáxia, Die Galaxie) es un borrador sin revisión nativa.

> **Provisional.** El mapa por niveles es la opción A del documento de propuestas. Juan todavía no elige entre ella, un dibujo con tarjeta gráfica (B) o las dos (C).

## Por niveles

La red puede tener miles de cosas; dibujarlas todas a la vez no se entiende y congela el navegador. La página muestra un pedazo cada vez (`lib/mapa.ts`):

- **De entrada:** hasta 24 galaxias, cada una con hasta 12 temas, los más movidos primero.
- **Al tocar algo:** viaja al centro con lo que está unido a él (hasta 36 por página) y, si son pocos, un nivel más.

La dirección dice qué se mira: `/galaxy?at=node:12&show=topic,candidate&active=1&page=2`. Por eso cada vista se comparte, el botón Atrás funciona y al navegador solo viaja ese pedazo.

**Para moverse:** tocar, buscar dentro del mapa, subir por el camino (La Galaxia › Naturaleza › …), acercar, alejar, ver todo, "Sorpréndeme", y filtros por tipo y por votos de la semana. El dedo y la rueda bajan la página mientras se ve todo el dibujo; ya de cerca, el dedo mueve el mapa. Ctrl + rueda acerca.

**Votar desde el mapa:** la ficha de arriba del dibujo lleva a la boleta. En un tema que se vota, con "Votar en este tema"; en un candidato, con un botón por cada tema donde compite (`dondeSeVota`, en `frontend/lib/mapa.ts`). No depende de los filtros: con los temas ocultos, votar sigue ahí. Un tema que todavía es propuesta no lo ofrece.

## Qué dice el dibujo

| Se ve | Quiere decir |
|---|---|
| La forma | Qué es: galaxia, rombo con órbita (tema), estrella o su dibujo (candidato), cuadro (categoría), hexágono (clase), triángulo (dimensión), alfiler (región) |
| El color | De qué galaxia es |
| Anillo que late y luz dorada | Un tema con votos en los últimos 7 días |
| Resplandor dorado | Un candidato con votos en esos días (cuenta los mil votos más nuevos) |
| Las demás luces y el polvo | Nada: son adorno |

Nada depende del dibujo: debajo está **lo mismo en lista**, con los mismos enlaces y con cada relación escrita. Sirve con teclado, con lector de pantalla y sin JavaScript.

Con "reducir movimiento", con las animaciones en pausa o con el mapa fuera de la pantalla no se mueve nada.

## Cuánto aguanta

Medido el 21 de diciembre de 2026 en una computadora en la nube, con datos inventados:

| Cosas en la red | Antes: acomodar los puntos | Ahora: página desde cero | Ahora: tocar algo |
|---|---|---|---|
| 400 | 0.6 s | 0.2 s | 0.04 s |
| 2,000 | 16 s | 0.2 s | 0.04 s |
| 10,000 | más de 89 s (con 5,000) | 0.3 s | 0.04 s |
| 40,000 | sin medir | 0.5 s | 0.04 s |

Son los tiempos del servidor de la web; el navegador tarda alrededor de un segundo en cargar y dibujar, igual con 400 que con 40,000, y se mantiene en 60 cuadros por segundo. No se midió en un teléfono real.

Lo que falta para crecer más: el lector todavía manda la red entera al servidor de la web cada minuto (7.6 MB con 40,000 cosas). Llegado ese punto conviene que mande solo el pedazo pedido.

## Dónde está

| Archivo | Qué hace |
|---|---|
| `frontend/lib/mapa.ts` | Qué pedazo se ve, la dirección y dónde va cada cosa. Lógica pura; pruebas en `mapa.test.ts`. |
| `frontend/lib/marcas.ts` | La forma y el color de cada tipo. |
| `frontend/lib/buscador.ts` | `mapaDe(idioma)`: la red preparada, un minuto en memoria. |
| `frontend/components/NetworkGraph.tsx` | El dibujo, con ECharts. |
| `frontend/app/[lang]/galaxy/page.tsx` | La página y su lista. |
